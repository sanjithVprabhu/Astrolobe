//! The control plane: provision and resolve isolated tenants.
//!
//! Holds the tenant registry (id → tenant) and a key index (api key → tenant id) for O(1) auth
//! resolution. Lifecycle operations (create/delete/add-key/suspend) mutate the in-memory maps
//! and write the registry through to `tenants.json` atomically. Each tenant is a fully separate
//! [`Database`] in its own directory, so isolation is structural, not a filter.

use std::collections::HashMap;
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

use ll_query::Database;
use ll_server::embed::Embedder;
use ll_server::error::AppError;
use ll_server::nl::LlmClient;
use sha2::{Digest, Sha256};
use tokio::sync::RwLock;

use crate::audit::{Audit, AuditEntry};
use crate::backup::{self, BackupInfo};

use crate::tenant::{
    KeyEntry, KeyInfo, Provisioned, Quota, Role, Tenant, TenantMeta, TenantRecord, TenantView, TokenBucket,
};

/// SHA-256 (hex) of an API key. Keys are 192-bit random, so a fast cryptographic hash is the
/// right primitive (unlike low-entropy passwords, no slow KDF is needed).
pub fn hash_key(key: &str) -> String {
    let digest = Sha256::digest(key.as_bytes());
    let mut s = String::with_capacity(64);
    for b in digest {
        s.push_str(&format!("{b:02x}"));
    }
    s
}

const REGISTRY: &str = "tenants.json";

pub struct ControlPlane {
    root: PathBuf,
    /// `None` means open admin mode (no admin key) — dev only.
    admin_key: Option<String>,
    tenants: RwLock<HashMap<String, Arc<Tenant>>>,
    key_index: RwLock<HashMap<String, (String, Role)>>, // api key hash -> (tenant id, role)
    /// Provider-level NL/embedding backends, shared across all tenants (the operator's
    /// credentials, not the tenant's). `None` disables `/nl` / `semantic` / `embed`.
    llm: Option<Arc<dyn LlmClient>>,
    embedder: Option<Arc<dyn Embedder>>,
    audit: Audit,
    /// Emit a structured JSON access-log line per request to stderr.
    access_log: bool,
    /// Customer-managed key for sealing backups (BYOK). `None` = plaintext backups.
    backup_key: Option<[u8; 32]>,
}

impl ControlPlane {
    /// Open the control plane rooted at `root`: load the registry, reopen each tenant's
    /// database, recompute live-row counts, and rebuild the key index.
    pub fn open(root: impl AsRef<Path>, admin_key: Option<String>) -> io::Result<Self> {
        let root = root.as_ref().to_path_buf();
        std::fs::create_dir_all(root.join("tenants"))?;
        let records: Vec<TenantRecord> = match std::fs::read(root.join(REGISTRY)) {
            Ok(bytes) => serde_json::from_slice(&bytes).unwrap_or_default(),
            Err(_) => Vec::new(),
        };

        let mut tenants = HashMap::new();
        let mut key_index = HashMap::new();
        for rec in records {
            let dir = root.join("tenants").join(&rec.id);
            let db = Database::open(&dir)?;
            let rows = db.live_row_count() as u64;
            for k in &rec.keys {
                key_index.insert(k.hash.clone(), (rec.id.clone(), k.role));
            }
            let bucket = std::sync::Mutex::new(TokenBucket::from_quota(&rec.quota));
            tenants.insert(
                rec.id.clone(),
                Arc::new(Tenant {
                    id: rec.id,
                    dir,
                    db: Arc::new(RwLock::new(db)),
                    meta: RwLock::new(TenantMeta { keys: rec.keys, quota: rec.quota, suspended: rec.suspended }),
                    rows: AtomicU64::new(rows),
                    requests: AtomicU64::new(0),
                    bucket,
                }),
            );
        }

        let audit = Audit::open(root.join("audit.log"))?;
        Ok(ControlPlane {
            root,
            admin_key,
            tenants: RwLock::new(tenants),
            key_index: RwLock::new(key_index),
            llm: None,
            embedder: None,
            audit,
            access_log: false,
            backup_key: None,
        })
    }

    /// Enable structured per-request access logging to stderr.
    pub fn with_access_log(mut self, on: bool) -> Self {
        self.access_log = on;
        self
    }

    /// Set the customer-managed backup encryption key (BYOK). Backups created afterward are
    /// sealed with AES-256-GCM.
    pub fn with_backup_key(mut self, key: [u8; 32]) -> Self {
        self.backup_key = Some(key);
        self
    }

    pub fn access_log_enabled(&self) -> bool {
        self.access_log
    }

    /// Render the current metrics in Prometheus text exposition format. Tenant ids are a safe
    /// slug (`[a-z0-9-]`), so they need no label escaping.
    pub async fn metrics(&self) -> String {
        let tenants = self.tenants.read().await;
        let mut out = String::new();
        out.push_str("# HELP llcloud_tenants_total Number of tenants.\n# TYPE llcloud_tenants_total gauge\n");
        out.push_str(&format!("llcloud_tenants_total {}\n", tenants.len()));
        out.push_str("# HELP llcloud_tenant_requests_total Data-plane requests served per tenant.\n# TYPE llcloud_tenant_requests_total counter\n");
        for t in tenants.values() {
            out.push_str(&format!("llcloud_tenant_requests_total{{tenant=\"{}\"}} {}\n", t.id, t.requests.load(Ordering::Relaxed)));
        }
        out.push_str("# HELP llcloud_tenant_rows Live (non-deleted) rows per tenant.\n# TYPE llcloud_tenant_rows gauge\n");
        for t in tenants.values() {
            out.push_str(&format!("llcloud_tenant_rows{{tenant=\"{}\"}} {}\n", t.id, t.rows.load(Ordering::Relaxed)));
        }
        out.push_str("# HELP llcloud_tenant_tables Tables per tenant.\n# TYPE llcloud_tenant_tables gauge\n");
        for t in tenants.values() {
            let n = t.db.read().await.table_count();
            out.push_str(&format!("llcloud_tenant_tables{{tenant=\"{}\"}} {n}\n", t.id));
        }
        out.push_str("# HELP llcloud_tenant_suspended Whether a tenant is suspended (1) or active (0).\n# TYPE llcloud_tenant_suspended gauge\n");
        for t in tenants.values() {
            let s = if t.meta.read().await.suspended { 1 } else { 0 };
            out.push_str(&format!("llcloud_tenant_suspended{{tenant=\"{}\"}} {s}\n", t.id));
        }
        out
    }

    /// Record one mutation in the audit log.
    pub fn audit(&self, plane: &str, tenant: Option<&str>, actor: &str, method: &str, path: &str, status: u16) {
        self.audit.log(&AuditEntry {
            ts_ms: crate::audit::now_ms(),
            plane: plane.to_string(),
            tenant: tenant.map(|s| s.to_string()),
            actor: actor.to_string(),
            method: method.to_string(),
            path: path.to_string(),
            status,
        });
    }

    /// The most recent `limit` audit entries (newest last).
    pub fn audit_recent(&self, limit: usize) -> Vec<AuditEntry> {
        crate::audit::read_recent(self.root.join("audit.log"), limit)
    }

    /// Snapshot a tenant's database into a gzipped tarball under `<root>/backups/<id>/`. The DB
    /// is flushed and write-locked for the duration so the archive is a consistent state.
    pub async fn backup_tenant(&self, id: &str) -> Result<BackupInfo, AppError> {
        let tenant = self.require(id).await?;
        let dir = self.root.join("backups").join(id);
        std::fs::create_dir_all(&dir).map_err(AppError::from)?;
        let ts = crate::audit::now_ms();
        // Encrypted backups carry a `.enc` suffix so restore knows to decrypt.
        let name = if self.backup_key.is_some() { format!("{ts}.tar.gz.enc") } else { format!("{ts}.tar.gz") };
        let out = dir.join(&name);
        {
            let mut db = tenant.db.write().await;
            db.flush().map_err(AppError::from)?;
            backup::snapshot(&tenant.dir, &out, self.backup_key.as_ref()).map_err(AppError::from)?;
        }
        let size_bytes = std::fs::metadata(&out).map(|m| m.len()).unwrap_or(0);
        Ok(BackupInfo { name, size_bytes, ts_ms: ts })
    }

    /// List a tenant's backups (newest first).
    pub async fn list_backups(&self, id: &str) -> Result<Vec<BackupInfo>, AppError> {
        self.require(id).await?;
        Ok(backup::list(&self.root.join("backups").join(id)))
    }

    /// Restore a tenant's database from a named backup, replacing its current data. The DB is
    /// write-locked, the directory is re-extracted from the archive, and the database reopened.
    pub async fn restore_tenant(&self, id: &str, name: &str) -> Result<(), AppError> {
        if name.contains('/') || name.contains("..") {
            return Err(AppError::BadRequest("invalid backup name".into()));
        }
        let tenant = self.require(id).await?;
        let archive = self.root.join("backups").join(id).join(name);
        if !archive.exists() {
            return Err(AppError::NotFound(format!("no such backup: {name}")));
        }
        // An `.enc` backup needs the configured key; a plaintext one needs none.
        let key = if name.ends_with(".enc") {
            Some(self.backup_key.ok_or_else(|| {
                AppError::BadRequest("backup is encrypted but no LL_BACKUP_KEY is configured".into())
            })?)
        } else {
            None
        };
        let mut g = tenant.db.write().await;
        backup::restore(&archive, &tenant.dir, key.as_ref()).map_err(AppError::from)?;
        let reopened = Database::open(&tenant.dir).map_err(AppError::from)?;
        let rows = reopened.live_row_count() as u64;
        *g = reopened;
        tenant.rows.store(rows, Ordering::Relaxed);
        Ok(())
    }

    /// Attach a provider-level LLM backend (enables `/nl` for all tenants).
    pub fn with_llm(mut self, llm: Arc<dyn LlmClient>) -> Self {
        self.llm = Some(llm);
        self
    }

    /// Attach a provider-level embedding backend (enables `semantic` + `embed` for all tenants).
    pub fn with_embedder(mut self, embedder: Arc<dyn Embedder>) -> Self {
        self.embedder = Some(embedder);
        self
    }

    pub fn llm(&self) -> Option<Arc<dyn LlmClient>> {
        self.llm.clone()
    }
    pub fn embedder(&self) -> Option<Arc<dyn Embedder>> {
        self.embedder.clone()
    }
    pub fn semantic_enabled(&self) -> bool {
        self.embedder.is_some()
    }

    /// Whether the presented bearer token is the admin key (always true in open admin mode).
    pub fn admin_ok(&self, presented: Option<&str>) -> bool {
        match &self.admin_key {
            None => true,
            Some(k) => presented == Some(k.as_str()),
        }
    }

    pub fn admin_open(&self) -> bool {
        self.admin_key.is_none()
    }

    /// Resolve an API key to its `(tenant, role)` by hashing it and looking up the hash.
    pub async fn resolve(&self, key: &str) -> Option<(Arc<Tenant>, Role)> {
        let hash = hash_key(key);
        let (id, role) = self.key_index.read().await.get(&hash)?.clone();
        let tenant = self.tenants.read().await.get(&id).cloned()?;
        Some((tenant, role))
    }

    /// Create a fresh tenant with one generated **admin** API key. Returns the plaintext key
    /// **once** — only its hash is stored.
    pub async fn create_tenant(&self, id: String, quota: Quota) -> Result<Provisioned, AppError> {
        if !valid_id(&id) {
            return Err(AppError::BadRequest(
                "invalid tenant id: use 1–64 chars of [a-z0-9-], not starting with '-'".into(),
            ));
        }
        let mut tenants = self.tenants.write().await;
        if tenants.contains_key(&id) {
            return Err(AppError::Conflict(format!("tenant already exists: {id}")));
        }
        let dir = self.root.join("tenants").join(&id);
        std::fs::create_dir_all(&dir).map_err(AppError::from)?;
        let db = Database::create(&dir).map_err(AppError::from)?;
        let key = gen_key().map_err(AppError::from)?;
        let hash = hash_key(&key);
        let role = Role::Admin; // the tenant's bootstrap key is a tenant-admin key
        let tenant = Arc::new(Tenant {
            id: id.clone(),
            dir,
            db: Arc::new(RwLock::new(db)),
            meta: RwLock::new(TenantMeta { keys: vec![KeyEntry { hash: hash.clone(), role }], quota, suspended: false }),
            rows: AtomicU64::new(0),
            requests: AtomicU64::new(0),
            bucket: std::sync::Mutex::new(TokenBucket::from_quota(&quota)),
        });
        tenants.insert(id.clone(), tenant.clone());
        drop(tenants);
        self.key_index.write().await.insert(hash, (id.clone(), role));
        self.persist().await?;
        Ok(Provisioned { id, key, role, quota })
    }

    /// Issue an additional API key for a tenant with the given role. Returns the plaintext once.
    pub async fn add_key(&self, id: &str, role: Role) -> Result<Provisioned, AppError> {
        let tenant = self.require(id).await?;
        let key = gen_key().map_err(AppError::from)?;
        let hash = hash_key(&key);
        tenant.meta.write().await.keys.push(KeyEntry { hash: hash.clone(), role });
        self.key_index.write().await.insert(hash, (id.to_string(), role));
        let quota = tenant.meta.read().await.quota;
        self.persist().await?;
        Ok(Provisioned { id: id.to_string(), key, role, quota })
    }

    pub async fn set_suspended(&self, id: &str, suspended: bool) -> Result<(), AppError> {
        let tenant = self.require(id).await?;
        tenant.meta.write().await.suspended = suspended;
        self.persist().await
    }

    /// Delete a tenant: deregister it and its keys, then remove its data directory.
    pub async fn delete_tenant(&self, id: &str) -> Result<(), AppError> {
        let removed = self.tenants.write().await.remove(id);
        let Some(tenant) = removed else {
            return Err(AppError::NotFound(format!("no such tenant: {id}")));
        };
        {
            let mut idx = self.key_index.write().await;
            for k in &tenant.meta.read().await.keys {
                idx.remove(&k.hash);
            }
        }
        self.persist().await?;
        // Best-effort: in-flight requests may still hold an Arc to this tenant; the directory
        // is reclaimed once they finish. The tenant is already unreachable via the API.
        let _ = std::fs::remove_dir_all(&tenant.dir);
        Ok(())
    }

    /// A public view of every tenant (admin-only at the route layer).
    pub async fn list(&self) -> Vec<TenantView> {
        let tenants = self.tenants.read().await;
        let mut out = Vec::with_capacity(tenants.len());
        for t in tenants.values() {
            out.push(self.view(t).await);
        }
        out.sort_by(|a, b| a.id.cmp(&b.id));
        out
    }

    pub async fn get_view(&self, id: &str) -> Result<TenantView, AppError> {
        let t = self.require(id).await?;
        Ok(self.view(&t).await)
    }

    async fn view(&self, t: &Arc<Tenant>) -> TenantView {
        let m = t.meta.read().await;
        let tables = t.db.read().await.table_count();
        TenantView {
            id: t.id.clone(),
            key_count: m.keys.len(),
            // Fingerprint (first 12 hex of the hash) + role — identify a key without revealing
            // it (keys are never recoverable once issued).
            keys: m
                .keys
                .iter()
                .map(|k| KeyInfo { fingerprint: k.hash[..12.min(k.hash.len())].to_string(), role: k.role })
                .collect(),
            quota: m.quota,
            suspended: m.suspended,
            rows: t.rows.load(Ordering::Relaxed),
            tables,
            requests: t.requests.load(Ordering::Relaxed),
        }
    }

    async fn require(&self, id: &str) -> Result<Arc<Tenant>, AppError> {
        self.tenants
            .read()
            .await
            .get(id)
            .cloned()
            .ok_or_else(|| AppError::NotFound(format!("no such tenant: {id}")))
    }

    /// Write the registry to disk atomically (temp file + rename + dir fsync).
    async fn persist(&self) -> Result<(), AppError> {
        let mut records = Vec::new();
        for t in self.tenants.read().await.values() {
            records.push(t.record().await);
        }
        records.sort_by(|a: &TenantRecord, b| a.id.cmp(&b.id));
        let bytes = serde_json::to_vec_pretty(&records).map_err(|e| AppError::Internal(e.to_string()))?;
        atomic_write(&self.root.join(REGISTRY), &bytes).map_err(AppError::from)
    }
}

/// Tenant ids double as directory names, so they must be a safe slug (no path separators,
/// dots, or traversal).
fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 64
        && !id.starts_with('-')
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

/// A random API key, `llk_` + 48 hex chars (24 bytes from the OS CSPRNG).
fn gen_key() -> io::Result<String> {
    let mut buf = [0u8; 24];
    std::fs::File::open("/dev/urandom")?.read_exact(&mut buf)?;
    let mut s = String::with_capacity(4 + 48);
    s.push_str("llk_");
    for b in buf {
        s.push_str(&format!("{b:02x}"));
    }
    Ok(s)
}

fn atomic_write(path: &Path, bytes: &[u8]) -> io::Result<()> {
    let tmp = path.with_extension("tmp");
    {
        let mut f = std::fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
    }
    std::fs::rename(&tmp, path)?;
    if let Some(dir) = path.parent().filter(|d| !d.as_os_str().is_empty()) {
        if let Ok(d) = std::fs::File::open(dir) {
            let _ = d.sync_all();
        }
    }
    Ok(())
}

//! Tenant types and registry persistence.
//!
//! A tenant is a fully isolated [`Database`] in its own directory under the cloud root. The
//! registry — the list of tenants, their API keys, quotas, and suspension state — is persisted
//! as a single JSON file (`tenants.json`) written atomically. Each tenant's data lives in
//! `<root>/tenants/<id>/`, so a tenant is deleted by dropping its handle and removing that dir.

use std::path::PathBuf;
use std::sync::atomic::AtomicU64;
use std::sync::Arc;

use ll_query::Database;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

/// Per-tenant limits. `0` means unlimited.
#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct Quota {
    #[serde(default)]
    pub max_tables: u32,
    #[serde(default)]
    pub max_rows: u64,
}

impl Quota {
    pub fn tables_ok(&self, current: usize) -> bool {
        self.max_tables == 0 || (current as u64) < self.max_tables as u64
    }
    /// Whether `additional` more rows can be admitted given `current` live rows.
    pub fn rows_ok(&self, current: u64, additional: u64) -> bool {
        self.max_rows == 0 || current + additional <= self.max_rows
    }
}

/// The persisted form of a tenant. Only key **hashes** are stored — the plaintext key is shown
/// once at creation and never persisted. (The live row counter is recomputed at boot.)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TenantRecord {
    pub id: String,
    pub key_hashes: Vec<String>,
    #[serde(default)]
    pub quota: Quota,
    #[serde(default)]
    pub suspended: bool,
}

/// The mutable, in-memory part of a tenant's metadata. Holds key hashes, not plaintext.
#[derive(Debug, Clone)]
pub struct TenantMeta {
    pub key_hashes: Vec<String>,
    pub quota: Quota,
    pub suspended: bool,
}

/// Returned once when a tenant is created — the only time the plaintext API key is revealed.
#[derive(Debug, Serialize)]
pub struct Provisioned {
    pub id: String,
    pub key: String,
    pub quota: Quota,
}

/// A live tenant: its isolated database plus mutable metadata and a live-row counter.
pub struct Tenant {
    pub id: String,
    pub dir: PathBuf,
    pub db: Arc<RwLock<Database>>,
    pub meta: RwLock<TenantMeta>,
    /// Live (non-deleted) row count across all tables, for the `max_rows` quota. Recomputed
    /// from the database at boot, then maintained incrementally on insert/delete.
    pub rows: AtomicU64,
}

impl Tenant {
    /// Snapshot the persisted record (for writing the registry).
    pub async fn record(&self) -> TenantRecord {
        let m = self.meta.read().await;
        TenantRecord {
            id: self.id.clone(),
            key_hashes: m.key_hashes.clone(),
            quota: m.quota,
            suspended: m.suspended,
        }
    }
}

/// A public, JSON-serializable view of a tenant for the control-plane API. Keys are never
/// recoverable — only a count and short hash fingerprints (for identifying/revoking keys).
#[derive(Debug, Serialize)]
pub struct TenantView {
    pub id: String,
    pub key_count: usize,
    pub key_fingerprints: Vec<String>,
    pub quota: Quota,
    pub suspended: bool,
    pub rows: u64,
    pub tables: usize,
}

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

/// What a given API key is allowed to do within its tenant. Ordered: `Read < Write < Admin`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    /// Query / explain / schema / nl only.
    Read,
    /// Read plus insert / update / delete / create table.
    #[default]
    Write,
    /// Write plus maintenance (flush / compact).
    Admin,
}

impl Role {
    fn rank(self) -> u8 {
        match self {
            Role::Read => 0,
            Role::Write => 1,
            Role::Admin => 2,
        }
    }
    /// Whether this role satisfies a `required` minimum.
    pub fn allows(self, required: Role) -> bool {
        self.rank() >= required.rank()
    }
}

/// A persisted API key: its hash and the role it grants.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyEntry {
    pub hash: String,
    #[serde(default)]
    pub role: Role,
}

/// Per-tenant limits. `0` means unlimited.
#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct Quota {
    #[serde(default)]
    pub max_tables: u32,
    #[serde(default)]
    pub max_rows: u64,
    /// Sustained data-plane requests/second (token-bucket refill rate). `0` = unlimited.
    #[serde(default)]
    pub rate_per_sec: u32,
    /// Burst capacity (max tokens). Defaults to `rate_per_sec` when `0` and a rate is set.
    #[serde(default)]
    pub burst: u32,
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

/// A simple token bucket for per-tenant rate limiting. `None` capacity = unlimited.
#[derive(Debug)]
pub struct TokenBucket {
    capacity: f64,
    refill_per_sec: f64,
    tokens: f64,
    last: std::time::Instant,
    enabled: bool,
}

impl TokenBucket {
    pub fn from_quota(q: &Quota) -> Self {
        let enabled = q.rate_per_sec > 0;
        let capacity = if q.burst > 0 { q.burst as f64 } else { q.rate_per_sec.max(1) as f64 };
        TokenBucket {
            capacity,
            refill_per_sec: q.rate_per_sec as f64,
            tokens: capacity,
            last: std::time::Instant::now(),
            enabled,
        }
    }

    /// Try to consume one token at `now`; `true` if allowed.
    pub fn try_take(&mut self, now: std::time::Instant) -> bool {
        if !self.enabled {
            return true;
        }
        let elapsed = now.saturating_duration_since(self.last).as_secs_f64();
        self.last = now;
        self.tokens = (self.tokens + elapsed * self.refill_per_sec).min(self.capacity);
        if self.tokens >= 1.0 {
            self.tokens -= 1.0;
            true
        } else {
            false
        }
    }
}

/// The persisted form of a tenant. Only key **hashes** are stored — the plaintext key is shown
/// once at creation and never persisted. (The live row counter is recomputed at boot.)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TenantRecord {
    pub id: String,
    pub keys: Vec<KeyEntry>,
    #[serde(default)]
    pub quota: Quota,
    #[serde(default)]
    pub suspended: bool,
}

/// The mutable, in-memory part of a tenant's metadata. Holds key hashes + roles, not plaintext.
#[derive(Debug, Clone)]
pub struct TenantMeta {
    pub keys: Vec<KeyEntry>,
    pub quota: Quota,
    pub suspended: bool,
}

/// Returned once when a key is issued — the only time the plaintext key is revealed.
#[derive(Debug, Serialize)]
pub struct Provisioned {
    pub id: String,
    pub key: String,
    pub role: Role,
    pub quota: Quota,
}

/// A live tenant: its isolated database plus mutable metadata, counters, and a rate limiter.
pub struct Tenant {
    pub id: String,
    pub dir: PathBuf,
    pub db: Arc<RwLock<Database>>,
    pub meta: RwLock<TenantMeta>,
    /// Live (non-deleted) row count across all tables, for the `max_rows` quota. Recomputed
    /// from the database at boot, then maintained incrementally on insert/delete.
    pub rows: AtomicU64,
    /// Total data-plane requests served (usage metering; in-memory, scraped via metrics).
    pub requests: AtomicU64,
    /// Per-tenant token-bucket rate limiter.
    pub bucket: std::sync::Mutex<TokenBucket>,
}

impl Tenant {
    /// Consume one rate-limit token; `true` if the request is allowed.
    pub fn allow_request(&self) -> bool {
        let now = std::time::Instant::now();
        self.bucket.lock().map(|mut b| b.try_take(now)).unwrap_or(true)
    }

    /// Snapshot the persisted record (for writing the registry).
    pub async fn record(&self) -> TenantRecord {
        let m = self.meta.read().await;
        TenantRecord {
            id: self.id.clone(),
            keys: m.keys.clone(),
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
    /// `(fingerprint, role)` per key — identify/audit keys without revealing them.
    pub keys: Vec<KeyInfo>,
    pub quota: Quota,
    pub suspended: bool,
    pub rows: u64,
    pub tables: usize,
    pub requests: u64,
}

#[derive(Debug, Serialize)]
pub struct KeyInfo {
    pub fingerprint: String,
    pub role: Role,
}

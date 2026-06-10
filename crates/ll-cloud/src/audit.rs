//! Append-only audit log.
//!
//! Every control-plane and data-plane **mutation** is recorded as one JSON line in a single
//! file at the cloud root (`audit.log`). It is global and outlives individual tenants (so
//! "who deleted tenant X" survives the deletion), which is what compliance reviews need. Reads
//! are not audited (use the metrics counters for traffic); only state-changing operations are.

use std::io::{self, Write};
use std::path::Path;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};

/// One audit record.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditEntry {
    /// Unix milliseconds (wall clock at the time of the event).
    pub ts_ms: u64,
    /// `"control"` or `"data"`.
    pub plane: String,
    /// Tenant id, if the event is tenant-scoped.
    pub tenant: Option<String>,
    /// Who acted: `"admin"` for the control plane, or a tenant key fingerprint for the data plane.
    pub actor: String,
    pub method: String,
    pub path: String,
    pub status: u16,
}

/// A process-wide append-only audit sink.
pub struct Audit {
    file: Mutex<std::fs::File>,
}

impl Audit {
    /// Open (or create) the audit log in append mode.
    pub fn open(path: impl AsRef<Path>) -> io::Result<Self> {
        let file = std::fs::OpenOptions::new().create(true).append(true).open(path)?;
        Ok(Audit { file: Mutex::new(file) })
    }

    /// Append one entry (one JSON line, flushed). Failures are swallowed — an audit-write error
    /// must never break the request it is recording, but it is best-effort durable.
    pub fn log(&self, entry: &AuditEntry) {
        if let Ok(mut line) = serde_json::to_string(entry) {
            line.push('\n');
            if let Ok(mut f) = self.file.lock() {
                let _ = f.write_all(line.as_bytes());
                let _ = f.flush();
            }
        }
    }
}

/// Wall-clock milliseconds since the Unix epoch.
pub fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Read the last `limit` audit entries from `path` (newest last). Tolerates a missing file and
/// skips any unparseable lines.
pub fn read_recent(path: impl AsRef<Path>, limit: usize) -> Vec<AuditEntry> {
    let raw = match std::fs::read_to_string(path) {
        Ok(s) => s,
        Err(_) => return Vec::new(),
    };
    let mut entries: Vec<AuditEntry> = raw.lines().filter_map(|l| serde_json::from_str(l).ok()).collect();
    if entries.len() > limit {
        entries.drain(0..entries.len() - limit);
    }
    entries
}

//! Per-tenant snapshot backup & restore.
//!
//! A backup is a single gzipped tarball of the tenant's database directory — one object,
//! which is exactly what object storage (S3/GCS) wants: `aws s3 cp <backup>.tar.gz s3://…` (or
//! a sidecar that watches the backups dir) ships it off-box. The database stays
//! dependency-free; the control plane just produces and consumes the archive.
//!
//! Consistency: the caller flushes the tenant DB and holds its write lock across `snapshot`, so
//! the archived directory is a quiescent, consistent on-disk state (WAL checkpointed into
//! segments). `restore` clears the directory and unpacks the archive; the caller then reopens
//! the database.

use std::io::{self};
use std::path::Path;

use flate2::read::GzDecoder;
use flate2::write::GzEncoder;
use flate2::Compression;
use serde::Serialize;

/// Metadata about a stored backup.
#[derive(Debug, Clone, Serialize)]
pub struct BackupInfo {
    pub name: String,
    pub size_bytes: u64,
    pub ts_ms: u64,
}

/// Archive `src_dir`'s contents into a gzipped tarball at `out_file`.
pub fn snapshot(src_dir: &Path, out_file: &Path) -> io::Result<()> {
    let f = std::fs::File::create(out_file)?;
    let enc = GzEncoder::new(f, Compression::default());
    let mut builder = tar::Builder::new(enc);
    builder.append_dir_all(".", src_dir)?; // archive the directory's contents at the root
    let enc = builder.into_inner()?; // finalize the tar stream
    let f = enc.finish()?; // finalize gzip
    f.sync_all()?;
    Ok(())
}

/// Clear `dest_dir` and unpack `archive` into it.
pub fn restore(archive: &Path, dest_dir: &Path) -> io::Result<()> {
    // Replace the directory wholesale. Any file handles the old database holds become orphaned
    // inodes (Linux); the caller drops that database immediately after.
    if dest_dir.exists() {
        std::fs::remove_dir_all(dest_dir)?;
    }
    std::fs::create_dir_all(dest_dir)?;
    let f = std::fs::File::open(archive)?;
    let dec = GzDecoder::new(f);
    let mut ar = tar::Archive::new(dec);
    ar.unpack(dest_dir)?;
    Ok(())
}

/// List the backups stored under `dir` (newest first), tolerating a missing directory.
pub fn list(dir: &Path) -> Vec<BackupInfo> {
    let mut out = Vec::new();
    let Ok(entries) = std::fs::read_dir(dir) else {
        return out;
    };
    for e in entries.flatten() {
        let name = e.file_name().to_string_lossy().to_string();
        let Some(stem) = name.strip_suffix(".tar.gz") else { continue };
        let ts_ms = stem.parse::<u64>().unwrap_or(0);
        let size_bytes = e.metadata().map(|m| m.len()).unwrap_or(0);
        out.push(BackupInfo { name, size_bytes, ts_ms });
    }
    out.sort_by(|a, b| b.ts_ms.cmp(&a.ts_ms));
    out
}

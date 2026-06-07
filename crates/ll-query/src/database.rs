//! `Database` — the single-node facade tying the catalog, the engine (WAL + memtable), and
//! the flushed `.vss` segments into one `query()` over named tables and columns.
//!
//! v0: one engine/WAL for the whole database; rows are tagged with a `table_id` system
//! column and queries add an implicit `table_id = T` filter, so multiple tables share the
//! segments. Flush persists the memtable to a new segment and resets it.
//!
//! Durability: [`Database::open`] reconstructs the database from disk — it loads the schema
//! (catalog), the segment list and checkpoint LSN (manifest), and replays the WAL tail past
//! the checkpoint into the memtable. Flush is crash-safe: the segment is fsynced, then the
//! manifest is written atomically (carrying the new checkpoint LSN), then the WAL is
//! truncated. Because recovery filters the WAL by the manifest's checkpoint LSN, a crash at
//! any point never double-applies or loses committed data.

use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::Arc;

use ll_catalog::{Catalog, ColumnKind};
use ll_engine::{Engine, Row, Value};
use ll_format::read_file;

use crate::exec::{execute, explain_plan, PredOp, Query};
use crate::file_source::FileSource;
use crate::source::Source;

/// System column holding a row's `table_id` (distinct from `ll_engine::SYS_XMIN_COL`).
const SYS_TABLE_COL: u32 = u32::MAX - 1;
/// Snapshot that sees all committed data (one below the `xmax = ∞` sentinel).
const SNAPSHOT_LATEST: u64 = u64::MAX - 1;

const WAL_NAME: &str = "wal.log";
const CATALOG_NAME: &str = "catalog.bin";
const MANIFEST_NAME: &str = "manifest.bin";
const MANIFEST_MAGIC: u32 = u32::from_le_bytes(*b"LMAN");

/// On-disk database state outside the WAL and segments: id/sequence counters, the LSN up to
/// which data is durable in segments, and the ordered list of segment file names.
#[derive(Debug, Default, Clone)]
struct Manifest {
    next_row_id: u64,
    seg_seq: u64,
    checkpoint_lsn: u64,
    segments: Vec<String>,
}

impl Manifest {
    fn encode(&self) -> Vec<u8> {
        let mut b = Vec::new();
        b.extend_from_slice(&MANIFEST_MAGIC.to_le_bytes());
        b.extend_from_slice(&1u16.to_le_bytes()); // version
        b.extend_from_slice(&self.next_row_id.to_le_bytes());
        b.extend_from_slice(&self.seg_seq.to_le_bytes());
        b.extend_from_slice(&self.checkpoint_lsn.to_le_bytes());
        b.extend_from_slice(&(self.segments.len() as u32).to_le_bytes());
        for name in &self.segments {
            b.extend_from_slice(&(name.len() as u16).to_le_bytes());
            b.extend_from_slice(name.as_bytes());
        }
        b
    }

    fn decode(b: &[u8]) -> Option<Manifest> {
        let mut p = 0usize;
        let take = |p: &mut usize, n: usize| -> Option<&[u8]> {
            let s = b.get(*p..*p + n)?;
            *p += n;
            Some(s)
        };
        if u32::from_le_bytes(take(&mut p, 4)?.try_into().ok()?) != MANIFEST_MAGIC {
            return None;
        }
        let _version = u16::from_le_bytes(take(&mut p, 2)?.try_into().ok()?);
        let next_row_id = u64::from_le_bytes(take(&mut p, 8)?.try_into().ok()?);
        let seg_seq = u64::from_le_bytes(take(&mut p, 8)?.try_into().ok()?);
        let checkpoint_lsn = u64::from_le_bytes(take(&mut p, 8)?.try_into().ok()?);
        let count = u32::from_le_bytes(take(&mut p, 4)?.try_into().ok()?) as usize;
        let mut segments = Vec::with_capacity(count);
        for _ in 0..count {
            let len = u16::from_le_bytes(take(&mut p, 2)?.try_into().ok()?) as usize;
            segments.push(String::from_utf8(take(&mut p, len)?.to_vec()).ok()?);
        }
        Some(Manifest {
            next_row_id,
            seg_seq,
            checkpoint_lsn,
            segments,
        })
    }
}

/// Write `bytes` to `path` atomically: write a temp file, fsync it, rename over the target.
fn atomic_write(path: &Path, bytes: &[u8]) -> io::Result<()> {
    let tmp = path.with_extension("tmp");
    {
        let mut f = std::fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
    }
    std::fs::rename(&tmp, path)?;
    // fsync the parent directory so the rename itself survives a crash.
    if let Some(dir) = path.parent().filter(|d| !d.as_os_str().is_empty()) {
        if let Ok(d) = std::fs::File::open(dir) {
            let _ = d.sync_all();
        }
    }
    Ok(())
}

/// A hybrid query expressed over column **names**.
#[derive(Debug, Clone, Default)]
pub struct HybridQuery {
    pub k: usize,
    pub vector: Option<(String, Vec<f32>)>,
    pub text: Option<(String, String)>,
    pub filters: Vec<(String, PredOp, Value)>,
    pub graph: Option<(String, Vec<u64>, usize)>,
}

impl HybridQuery {
    pub fn new(k: usize) -> Self {
        HybridQuery {
            k,
            ..Default::default()
        }
    }
    pub fn vector(mut self, col: &str, q: Vec<f32>) -> Self {
        self.vector = Some((col.to_string(), q));
        self
    }
    pub fn text(mut self, col: &str, q: &str) -> Self {
        self.text = Some((col.to_string(), q.to_string()));
        self
    }
    pub fn filter(mut self, col: &str, op: PredOp, v: Value) -> Self {
        self.filters.push((col.to_string(), op, v));
        self
    }
    pub fn graph(mut self, col: &str, seeds: Vec<u64>, depth: usize) -> Self {
        self.graph = Some((col.to_string(), seeds, depth));
        self
    }
}

/// A single-node database.
pub struct Database {
    dir: PathBuf,
    catalog: Catalog,
    engine: Engine,
    /// Flushed segments as resident `FileSource`s, built once at load/flush time (avoids
    /// re-reading the file and rebuilding its lookup maps on every query).
    segments: Vec<FileSource>,
    /// Segment file names, parallel to `segments`, for the manifest.
    seg_names: Vec<String>,
    next_row_id: u64,
    seg_seq: u64,
}

impl Database {
    /// Create a fresh database rooted at `dir` (which must exist). Overwrites any existing
    /// WAL; use [`Database::open`] to reopen a persisted database.
    pub fn create<P: AsRef<Path>>(dir: P) -> io::Result<Self> {
        let dir = dir.as_ref().to_path_buf();
        let engine = Engine::create(dir.join(WAL_NAME), 1)?;
        Ok(Database {
            dir,
            catalog: Catalog::new(),
            engine,
            segments: Vec::new(),
            seg_names: Vec::new(),
            next_row_id: 1,
            seg_seq: 0,
        })
    }

    /// Reopen a database persisted at `dir`: load the schema and manifest, reload the
    /// flushed segments, and replay the WAL tail (records past the checkpoint) into the
    /// memtable. If there is no WAL yet, behaves like [`Database::create`].
    pub fn open<P: AsRef<Path>>(dir: P) -> io::Result<Self> {
        let dir = dir.as_ref().to_path_buf();
        let wal_path = dir.join(WAL_NAME);
        if !wal_path.exists() {
            return Self::create(&dir);
        }
        let manifest = std::fs::read(dir.join(MANIFEST_NAME))
            .ok()
            .and_then(|b| Manifest::decode(&b))
            .unwrap_or_default();
        let catalog = Catalog::load(dir.join(CATALOG_NAME)).unwrap_or_else(|_| Catalog::new());
        let engine = Engine::recover_after(&wal_path, manifest.checkpoint_lsn)?;

        // Derive next_row_id defensively from every id we know about, so a missing/stale
        // manifest can never hand out an id that already exists.
        let mut max_id = manifest.next_row_id.saturating_sub(1);
        let mut segments = Vec::new();
        for name in &manifest.segments {
            let f = read_file(dir.join(name)).map_err(io::Error::other)?;
            if let Some(m) = f.translation_table.iter().copied().max() {
                max_id = max_id.max(m);
            }
            segments.push(FileSource::new(Arc::new(f)));
        }
        let seg_names = manifest.segments.clone();
        for (id, _) in engine.memtable().live_rows() {
            max_id = max_id.max(id);
        }

        Ok(Database {
            dir,
            catalog,
            engine,
            segments,
            seg_names,
            next_row_id: max_id + 1,
            seg_seq: manifest.seg_seq,
        })
    }

    /// Define a table and persist the updated schema so a reopened database can resolve its
    /// columns.
    pub fn create_table(
        &mut self,
        name: &str,
        columns: &[(&str, ColumnKind)],
    ) -> io::Result<u32> {
        let id = self
            .catalog
            .create_table(name, columns)
            .map_err(|e| io::Error::other(format!("{e:?}")))?;
        self.catalog.save(self.dir.join(CATALOG_NAME))?;
        Ok(id)
    }

    /// Insert a row into `table` (values by column name). Returns the assigned row id.
    pub fn insert(&mut self, table: &str, values: &[(&str, Value)]) -> io::Result<u64> {
        let t = self
            .catalog
            .table(table)
            .ok_or_else(|| io::Error::other(format!("no such table: {table}")))?;
        let table_id = t.table_id;
        let mut row = Row::new();
        for (name, val) in values {
            let c = t
                .column(name)
                .ok_or_else(|| io::Error::other(format!("no such column: {table}.{name}")))?;
            row.insert(c.column_id, val.clone());
        }
        row.insert(SYS_TABLE_COL, Value::I64(table_id as i64));
        let row_id = self.next_row_id;
        self.next_row_id += 1;
        self.engine.insert(row_id, row)?;
        Ok(row_id)
    }

    /// Flush the memtable to a new `.vss` segment and reset it, crash-safely: write+fsync the
    /// segment, record it (with the new checkpoint LSN) in the manifest atomically, then
    /// truncate the WAL. A crash between any of these steps is safe — recovery filters the
    /// WAL by the manifest's checkpoint LSN, so nothing is double-applied or lost.
    pub fn flush(&mut self) -> io::Result<()> {
        if self.engine.memtable().is_empty() {
            return Ok(()); // nothing to persist
        }
        let name = format!("seg-{:05}.vss", self.seg_seq);
        let path = self.dir.join(&name);
        let n = self.engine.flush_to(&path)?;
        if n == 0 {
            return Ok(());
        }
        self.seg_seq += 1;
        let f = read_file(&path).map_err(io::Error::other)?;
        self.segments.push(FileSource::new(Arc::new(f)));
        self.seg_names.push(name);

        // Everything written so far is now durable in the segment.
        let new_base = self.engine.next_lsn();
        let manifest = Manifest {
            next_row_id: self.next_row_id,
            seg_seq: self.seg_seq,
            checkpoint_lsn: new_base.saturating_sub(1),
            segments: self.seg_names.clone(),
        };
        atomic_write(&self.dir.join(MANIFEST_NAME), &manifest.encode())?;
        self.engine.checkpoint_wal(new_base)?;
        self.engine.reset_memtable();
        Ok(())
    }

    /// Translate a name-based query into the column-id plan, adding the implicit table filter.
    fn plan(&self, table: &str, q: &HybridQuery) -> io::Result<Query> {
        let t = self
            .catalog
            .table(table)
            .ok_or_else(|| io::Error::other(format!("no such table: {table}")))?;
        let col = |name: &str| -> io::Result<u32> {
            t.column(name)
                .map(|c| c.column_id)
                .ok_or_else(|| io::Error::other(format!("no such column: {table}.{name}")))
        };
        let mut eq = Query::new(q.k);
        if let Some((name, vec)) = &q.vector {
            eq = eq.with_vector(col(name)?, vec.clone());
        }
        if let Some((name, txt)) = &q.text {
            eq = eq.with_text(col(name)?, txt.clone());
        }
        for (name, op, val) in &q.filters {
            eq = eq.filter(col(name)?, *op, val.clone());
        }
        if let Some((name, seeds, depth)) = &q.graph {
            eq = eq.with_graph(col(name)?, seeds.clone(), *depth);
        }
        // Implicit table isolation.
        eq = eq.filter(SYS_TABLE_COL, PredOp::Eq, Value::I64(t.table_id as i64));
        Ok(eq)
    }

    /// All queryable sources: the memtable plus every resident segment.
    fn sources(&self) -> Vec<&dyn Source> {
        let mut sources: Vec<&dyn Source> = vec![self.engine.memtable()];
        for fs in &self.segments {
            sources.push(fs);
        }
        sources
    }

    /// Run a hybrid query over `table`, fusing recent (memtable) and persisted (segments)
    /// data across all modalities. Returns top-k `(row_id, score)`.
    pub fn query(&self, table: &str, q: &HybridQuery) -> io::Result<Vec<(u64, f32)>> {
        let plan = self.plan(table, q)?;
        Ok(execute(&self.sources(), &plan, SNAPSHOT_LATEST))
    }

    /// A human-readable plan description, including the cost-model-chosen vector strategy.
    pub fn explain(&self, table: &str, q: &HybridQuery) -> io::Result<String> {
        let plan = self.plan(table, q)?;
        Ok(explain_plan(&self.sources(), &plan, SNAPSHOT_LATEST))
    }
}

//! `Database` — the single-node facade tying the catalog, the engine (WAL + memtable), and
//! the flushed `.vss` segments into one `query()` over named tables and columns.
//!
//! v0: one engine/WAL for the whole database; rows are tagged with a `table_id` system
//! column and queries add an implicit `table_id = T` filter, so multiple tables share the
//! segments. Flush persists the memtable to a new segment and resets it.

use std::io;
use std::path::{Path, PathBuf};

use ll_catalog::{Catalog, CatalogError, ColumnKind};
use ll_engine::{Engine, Row, Value};
use ll_format::read_file;

use crate::exec::{execute, explain_plan, PredOp, Query};
use crate::file_source::FileSource;
use crate::source::Source;

/// System column holding a row's `table_id` (distinct from `ll_engine::SYS_XMIN_COL`).
const SYS_TABLE_COL: u32 = u32::MAX - 1;
/// Snapshot that sees all committed data (one below the `xmax = ∞` sentinel).
const SNAPSHOT_LATEST: u64 = u64::MAX - 1;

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
    segments: Vec<PathBuf>,
    next_row_id: u64,
    seg_seq: u64,
}

impl Database {
    /// Create a database rooted at `dir` (which must exist).
    pub fn create<P: AsRef<Path>>(dir: P) -> io::Result<Self> {
        let dir = dir.as_ref().to_path_buf();
        let engine = Engine::create(dir.join("wal.log"), 1)?;
        Ok(Database {
            dir,
            catalog: Catalog::new(),
            engine,
            segments: Vec::new(),
            next_row_id: 1,
            seg_seq: 0,
        })
    }

    pub fn create_table(
        &mut self,
        name: &str,
        columns: &[(&str, ColumnKind)],
    ) -> Result<u32, CatalogError> {
        self.catalog.create_table(name, columns)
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

    /// Flush the memtable to a new `.vss` segment and reset it.
    pub fn flush(&mut self) -> io::Result<()> {
        let path = self.dir.join(format!("seg-{:05}.vss", self.seg_seq));
        self.seg_seq += 1;
        let n = self.engine.flush_to(&path)?;
        if n > 0 {
            self.segments.push(path);
        }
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

    /// Run a hybrid query over `table`, fusing recent (memtable) and persisted (segments)
    /// data across all modalities. Returns top-k `(row_id, score)`.
    pub fn query(&self, table: &str, q: &HybridQuery) -> io::Result<Vec<(u64, f32)>> {
        let plan = self.plan(table, q)?;

        let files = self
            .segments
            .iter()
            .map(|p| read_file(p).map_err(io::Error::other))
            .collect::<io::Result<Vec<_>>>()?;
        let file_sources: Vec<FileSource> = files.iter().map(FileSource::new).collect();

        let mut sources: Vec<&dyn Source> = vec![self.engine.memtable()];
        for fs in &file_sources {
            sources.push(fs);
        }
        Ok(execute(&sources, &plan, SNAPSHOT_LATEST))
    }

    /// A human-readable plan description, including the cost-model-chosen vector strategy.
    pub fn explain(&self, table: &str, q: &HybridQuery) -> io::Result<String> {
        let plan = self.plan(table, q)?;
        let files = self
            .segments
            .iter()
            .map(|p| read_file(p).map_err(io::Error::other))
            .collect::<io::Result<Vec<_>>>()?;
        let file_sources: Vec<FileSource> = files.iter().map(FileSource::new).collect();
        let mut sources: Vec<&dyn Source> = vec![self.engine.memtable()];
        for fs in &file_sources {
            sources.push(fs);
        }
        Ok(explain_plan(&sources, &plan, SNAPSHOT_LATEST))
    }
}

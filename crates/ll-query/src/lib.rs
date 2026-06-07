//! `ll-query` — LL's query layer.
//!
//! Today: the [`Source`] abstraction (per-modality search returning `(row_id, score)`
//! candidates at a snapshot), implemented for the memtable so recent un-flushed rows are
//! queryable through every access pattern — closing read-your-writes across modalities.
//! Next: a `Source` impl over `.vss` files, a logical plan + cost-based planner (driven by
//! `ll-cost`), cross-source merge, and RRF score fusion = "one query plan".

mod source;

pub use source::Source;

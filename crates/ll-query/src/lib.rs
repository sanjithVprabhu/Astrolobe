//! `ll-query` — LL's query layer.
//!
//! The [`Source`] abstraction (per-modality search returning `(row_id, score)` candidates
//! at a snapshot) is implemented for both the in-memory [`ll_engine::Memtable`] and a
//! flushed `.vss` file ([`FileSource`]) — so recent and persisted data are queryable
//! through the same interface, across all four modalities, with MVCC. The global row id is
//! the universal join key.
//!
//! Next: a logical plan + cost-based planner (driven by `ll-cost`), cross-source merge, and
//! RRF score fusion = "one query plan".

mod file_source;
mod source;
mod util;

pub use file_source::FileSource;
pub use source::Source;

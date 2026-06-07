//! `ll-format` — the LL on-disk file format.
//!
//! This crate owns the bytes of an immutable LL data file: the preamble, column-chunk
//! and embedded-index regions, the section directory, the footer, and the three-layer
//! CRC32C checksums. It is the foundation every other layer (WAL, memtable, query
//! engine) reads and writes through.
//!
//! See `TechSpec/LL_FileFormat_ByteLayout.md` for the byte-level specification and
//! `TechSpec/LL_Decisions_Delta.md` for decisions that supersede the architecture spec.
//!
//! ## Current scope (v0 spine)
//! Implemented: preamble, [`SectionType::TranslationTable`] section, footer, trailer,
//! and end-to-end [`write_file`]/[`read_file`] with checksum validation. Column chunks
//! and the HNSW/text/edge index sections are upcoming milestones.

mod codec;

pub mod checksum;
pub mod error;

mod file;
mod footer;
mod preamble;

pub use checksum::crc32c;
pub use error::{FormatError, Result};
pub use file::{read_file, write_file, FileMeta, LlFile, TRAILER_LEN};
pub use footer::{Footer, MvccSummary, SectionEncoding, SectionEntry, SectionType};
pub use preamble::{Preamble, FORMAT_VERSION, MAGIC, PREAMBLE_LEN};

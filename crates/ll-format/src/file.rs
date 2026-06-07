//! The file spine: write/read a complete LL file consisting of the preamble, the
//! TranslationTable section, the footer, and the 16-byte trailer.
//!
//! Column-chunk and embedded-index regions are not yet implemented (next milestones);
//! the spine is structured so they slot in between the preamble and the footer without
//! changing this code's shape.

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

use crate::checksum::crc32c;
use crate::error::{FormatError, Result};
use crate::footer::{Footer, MvccSummary, SectionEncoding, SectionEntry, SectionType};
use crate::preamble::{Preamble, MAGIC, PREAMBLE_LEN};

/// Size of the fixed trailer at the end of the file.
pub const TRAILER_LEN: usize = 16;

/// Everything the caller supplies to write a file (besides the row data itself).
#[derive(Debug, Clone)]
pub struct FileMeta {
    pub file_uuid: [u8; 16],
    pub min_lsn: u64,
    pub max_lsn: u64,
    pub row_count: u64,
    pub schema_fingerprint: u64,
    pub creation_unix_nanos: u64,
    pub schema_blob: Vec<u8>,
    pub mvcc: MvccSummary,
    pub writer_version: String,
}

/// A fully-read LL file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LlFile {
    pub preamble: Preamble,
    pub footer: Footer,
    /// `translation_table[local_offset] == global_row_id`.
    pub translation_table: Vec<u64>,
}

/// Write a complete file at `path` (atomically via temp-then-rename).
///
/// `translation_table` maps each `local_offset` to its stable `global_row_id`; its
/// length must equal `meta.row_count`.
pub fn write_file<P: AsRef<Path>>(
    path: P,
    meta: &FileMeta,
    translation_table: &[u64],
) -> Result<()> {
    if translation_table.len() as u64 != meta.row_count {
        return Err(FormatError::Decode(format!(
            "translation_table length {} != row_count {}",
            translation_table.len(),
            meta.row_count
        )));
    }

    let mut buf: Vec<u8> = Vec::new();

    // [0] Preamble.
    let preamble = Preamble {
        file_uuid: meta.file_uuid,
        min_lsn: meta.min_lsn,
        max_lsn: meta.max_lsn,
        row_count: meta.row_count,
        schema_fingerprint: meta.schema_fingerprint,
        creation_unix_nanos: meta.creation_unix_nanos,
    };
    buf.extend_from_slice(&preamble.encode());
    debug_assert_eq!(buf.len(), PREAMBLE_LEN);

    // [4] TranslationTable section (Plain u64 encoding in v0).
    let tt_offset = buf.len() as u64;
    let mut tt_body = Vec::with_capacity(translation_table.len() * 8);
    for &gid in translation_table {
        tt_body.extend_from_slice(&gid.to_le_bytes());
    }
    let tt_crc = crc32c(&tt_body);
    buf.extend_from_slice(&tt_body);

    let sections = vec![SectionEntry {
        kind: SectionType::TranslationTable,
        encoding: SectionEncoding::Plain,
        column_id: 0,
        offset: tt_offset,
        length: tt_body.len() as u64,
        crc32: tt_crc,
    }];

    // [5] Footer.
    let footer = Footer {
        file_uuid: meta.file_uuid,
        format_version: crate::preamble::FORMAT_VERSION,
        min_lsn: meta.min_lsn,
        max_lsn: meta.max_lsn,
        row_count: meta.row_count,
        schema_fingerprint: meta.schema_fingerprint,
        schema_blob: meta.schema_blob.clone(),
        sections,
        mvcc: meta.mvcc,
        writer_version: meta.writer_version.clone(),
    };
    let footer_bytes = footer.encode();
    let footer_crc = crc32c(&footer_bytes);
    buf.extend_from_slice(&footer_bytes);

    // [6] Trailer: footer_crc32 | footer_len(u64) | end_magic.
    buf.extend_from_slice(&footer_crc.to_le_bytes());
    buf.extend_from_slice(&(footer_bytes.len() as u64).to_le_bytes());
    buf.extend_from_slice(&MAGIC.to_le_bytes());

    write_atomic(path.as_ref(), &buf)
}

/// Read and validate a complete file.
pub fn read_file<P: AsRef<Path>>(path: P) -> Result<LlFile> {
    let bytes = fs::read(path.as_ref())?;
    let len = bytes.len();
    if len < PREAMBLE_LEN + TRAILER_LEN {
        return Err(FormatError::Truncated("file shorter than preamble+trailer"));
    }

    // [6] Trailer.
    let trailer = &bytes[len - TRAILER_LEN..];
    let footer_crc_expected = u32::from_le_bytes(trailer[0..4].try_into().unwrap());
    let footer_len = u64::from_le_bytes(trailer[4..12].try_into().unwrap()) as usize;
    let end_magic = u32::from_le_bytes(trailer[12..16].try_into().unwrap());
    if end_magic != MAGIC {
        return Err(FormatError::BadMagic {
            expected: MAGIC,
            found: end_magic,
        });
    }

    // [5] Footer.
    let footer_end = len - TRAILER_LEN;
    let footer_start = footer_end
        .checked_sub(footer_len)
        .ok_or(FormatError::Truncated("footer length exceeds file"))?;
    if footer_start < PREAMBLE_LEN {
        return Err(FormatError::Truncated("footer overlaps preamble"));
    }
    let footer_bytes = &bytes[footer_start..footer_end];
    let footer_crc_found = crc32c(footer_bytes);
    if footer_crc_found != footer_crc_expected {
        return Err(FormatError::FooterCrcMismatch {
            expected: footer_crc_expected,
            found: footer_crc_found,
        });
    }
    let footer = Footer::decode(footer_bytes)?;

    // [0] Preamble.
    let preamble = Preamble::decode(&bytes[0..PREAMBLE_LEN])?;

    // Cross-check the duplicated invariants.
    if preamble.row_count != footer.row_count {
        return Err(FormatError::Decode(format!(
            "row_count mismatch: preamble {} vs footer {}",
            preamble.row_count, footer.row_count
        )));
    }
    if preamble.file_uuid != footer.file_uuid {
        return Err(FormatError::Decode("file_uuid mismatch preamble vs footer".into()));
    }

    // [4] TranslationTable section.
    let tt_entry = footer
        .section(SectionType::TranslationTable)
        .ok_or_else(|| FormatError::Decode("missing TranslationTable section".into()))?;
    let tt = read_translation_table(&bytes, tt_entry, footer.row_count)?;

    Ok(LlFile {
        preamble,
        footer,
        translation_table: tt,
    })
}

fn read_translation_table(
    bytes: &[u8],
    entry: &SectionEntry,
    row_count: u64,
) -> Result<Vec<u64>> {
    let start = entry.offset as usize;
    let end = start
        .checked_add(entry.length as usize)
        .ok_or(FormatError::Truncated("translation section length overflow"))?;
    if end > bytes.len() {
        return Err(FormatError::Truncated("translation section beyond file"));
    }
    let body = &bytes[start..end];

    let crc_found = crc32c(body);
    if crc_found != entry.crc32 {
        return Err(FormatError::SectionCrcMismatch {
            section: "TranslationTable".into(),
            expected: entry.crc32,
            found: crc_found,
        });
    }

    if !body.len().is_multiple_of(8) {
        return Err(FormatError::Decode(
            "translation section not a multiple of 8 bytes".into(),
        ));
    }
    let count = body.len() / 8;
    if count as u64 != row_count {
        return Err(FormatError::Decode(format!(
            "translation table has {count} entries but row_count is {row_count}"
        )));
    }
    let mut out = Vec::with_capacity(count);
    for chunk in body.chunks_exact(8) {
        out.push(u64::from_le_bytes(chunk.try_into().unwrap()));
    }
    Ok(out)
}

/// Write `data` to `path` atomically: write to `<path>.tmp`, fsync, then rename.
fn write_atomic(path: &Path, data: &[u8]) -> Result<()> {
    let tmp: PathBuf = {
        let mut name = path
            .file_name()
            .ok_or_else(|| FormatError::Decode("path has no file name".into()))?
            .to_os_string();
        name.push(".tmp");
        path.with_file_name(name)
    };

    {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(data)?;
        f.sync_all()?;
    }
    fs::rename(&tmp, path)?;
    Ok(())
}

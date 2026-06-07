# LL — an AI-native database (working codename)

LL integrates relational, vector, full-text, and graph storage into **one** storage
substrate, one WAL, one MVCC model, one cost-based optimizer, and one file format.
Single-node first; distribution is an additive later layer.

This repository is the **OSS Community Edition** (Apache-2.0): the complete single-node
engine. See [`TechSpec/`](TechSpec/) for the canonical design:

- `LL_Architectural_Specification.md` — full architecture.
- `LL_Decisions_Delta.md` — corrections that supersede the spec (authoritative).
- `LL_FileFormat_ByteLayout.md` — implementation-grade on-disk format.

## Status

Pre-alpha. Building bottom-up per the v0 plan (D-004). Current milestone:

- **`crates/ll-format`** — the on-disk file format.
  - ✅ Step 1: file spine (preamble + TranslationTable section + footer + trailer +
    CRC32C; round-trip & corruption-tested).
  - ✅ Step 2: scalar column chunks (plain encoding, null validity bitmaps, multi-page
    layout with per-page CRC, page index, per-page zone maps in the footer) for Bool /
    I32 / I64 / F32 / F64 / Utf8 / TimestampNanos.
  - ✅ Step 3: f32 vector column chunks (fixed dimension, nulls for pending embeddings,
    per-page centroid + max-radius zone maps for vector pruning).

- **`crates/ll-index`** — index algorithms.
  - ✅ In-memory HNSW (build + search), deterministic (seeded), with recall@k tested
    against brute-force ground truth (recall@10 = 1.0 on 1500×24-d random vectors).
  - ✅ 8-bit scalar quantization (per-dimension) for traversal + full-precision rerank:
    recall@10 = 1.0 (0% loss vs full precision; target was <2%).
  - ✅ On-disk HNSW section (byte-layout §3.1) with BFS reordering: serialize the graph
    to bytes and search over them via `HnswView` — recall@10 = 1.0 preserved across the
    graph → bytes → graph round-trip.
  - Next: the filtered-vector benchmark (pre/post/integrated-filter), then wiring HNSW
    sections into the `.lldb` file via `ll-format`.

## Build

```sh
cargo test
```

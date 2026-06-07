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

- **`crates/ll-format`** — the on-disk file format. ✅ Step 1: file spine
  (preamble + TranslationTable section + footer + trailer + CRC32C, round-trip &
  corruption-tested). Next: scalar/vector column chunks.

## Build

```sh
cargo test
```

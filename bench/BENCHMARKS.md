# Benchmarks — filtered vector search, head to head

This harness measures **filtered vector search** — `ORDER BY embedding <-> q WHERE attr < t
LIMIT k` — across LL and other vector databases, on **one shared dataset** with **one
results schema**, so the comparison is apples to apples.

We benchmark filtered search specifically because it is (a) extremely common in real apps
(RAG with metadata filters, multi-tenant, e-commerce) and (b) where the integrated design
differentiates: a system that picks the retrieval strategy by selectivity stays accurate,
while the naive "ANN then filter" approach collapses when the filter is selective.

## Metric

For each selectivity, each system runs the same queries and we report, vs **exact filtered
ground truth** (brute force over the matching rows):

- **recall@10** — the headline. Did you return the true nearest matching rows?
- **latency** — ms/query (informative; LL v0 is single-threaded / unoptimized — see caveats).

## Shared dataset format (little-endian)

A dataset directory contains:

- `base.fvecs` — N base vectors. fvecs = repeated `[dim: int32][dim × float32]`.
- `query.fvecs` — the query vectors, same format.
- `attr.u32` — N × `uint32`, one filter attribute per base row (values in `0..1000`).

Row id = position in `base.fvecs` (0-based). The predicate at selectivity `s` is
`attr < round(s * 1000)`, so ~`s·N` rows match. Every runner computes its own exact ground
truth from these files (deterministic — identical across systems).

Generate a synthetic dataset (and run LL) with:

```sh
cargo run --release -p ll-bench -- ./benchdata 100000 32 100
#                                    dir         N      dim Q
```

Real ANN datasets (SIFT1M, GloVe) are already in fvecs and drop in directly — supply your
own `attr.u32` (e.g. random categories) to define the filter.

## Results schema (`<dir>/results/<system>.json`)

```json
{ "system": "ll", "dataset": "100000x32", "k": 10,
  "results": [ { "selectivity": 0.01, "matched": 1000,
                 "strategy": "PreFilter", "recall": 1.0, "latency_ms": 0.4 }, ... ] }
```

## Running each system

All read the same `<dir>` and write `<dir>/results/<system>.json`.

```sh
# LL (this repo)
cargo run --release -p ll-bench -- ./benchdata

# pgvector  (needs Docker + Postgres with pgvector)
docker run -d --name pgv -e POSTGRES_PASSWORD=pw -p 5432:5432 pgvector/pgvector:pg16
pip install psycopg2-binary numpy
python bench/pgvector_bench.py ./benchdata "host=localhost user=postgres password=pw"

# Qdrant  (needs Docker)
docker run -d --name qdrant -p 6333:6333 qdrant/qdrant
pip install qdrant-client numpy
python bench/qdrant_bench.py ./benchdata http://localhost:6333
```

Then compare:

```sh
python bench/compare.py ./benchdata
```

## Fairness notes

- Same dataset, same queries, same predicate, same k, same exact ground truth for everyone.
- Each system uses its **native** filtered-search path (pgvector: `WHERE … ORDER BY <->`;
  Qdrant: filtered search; LL: the cost-model executor). We are comparing *what each system
  actually does* for a filtered query, not a hand-tuned workaround.
- Build each index with its recommended defaults; note any index params in the results.

## Honest caveats for LL (v0)

- Distance kernels are SIMD-accelerated (AVX2+FMA, with a scalar fallback) for both the f32
  rerank and the 8-bit-quantized HNSW traversal; CRC is still software. Within-query work is
  single-threaded — concurrent *throughput* scales across cores (the `Source: Sync` design),
  but a single query's latency is not yet as tuned as mature systems.
- LL estimates selectivity by **sampling** up to 2048 rows per source (not a full scan); a
  stored `ll-cost` histogram (built & tested) would remove even the sample in production.
- The point of this harness is **recall under filtering** (correctness), where LL's design
  wins; treat single-query latency as directional until further optimization lands.

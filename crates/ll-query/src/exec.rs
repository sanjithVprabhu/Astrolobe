//! The unified hybrid query executor — "one query plan".
//!
//! A [`Query`] combines first-class operators (vector search, text match, graph path,
//! scalar filters). [`execute`] fans each anchor out to **every** [`Source`] (memtable +
//! files), merges candidates by global `row_id`, applies graph + scalar filters, and fuses
//! the per-modality rankings with **Reciprocal Rank Fusion** — so recent and persisted
//! data across all four modalities are planned and ranked as a single query.

use std::cmp::Ordering;
use std::collections::{BTreeSet, HashMap, HashSet};

use ll_cost::{choose, Strategy, VecCostParams};
use ll_engine::Value;

use crate::source::Source;
use crate::util::l2_sq;

/// Scalar comparison operators.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PredOp {
    Eq,
    Ne,
    Gt,
    Ge,
    Lt,
    Le,
}

/// A scalar predicate on a column.
#[derive(Debug, Clone)]
pub struct Predicate {
    pub col: u32,
    pub op: PredOp,
    pub value: Value,
}

/// A graph reachability constraint: candidates must be reachable from `seeds` along edge
/// column `col` within `max_depth` hops.
#[derive(Debug, Clone)]
pub struct GraphConstraint {
    pub col: u32,
    pub seeds: Vec<u64>,
    pub max_depth: usize,
}

/// A hybrid query (columns identified by id). At least one ranking anchor (vector or text)
/// or a graph constraint should be present.
#[derive(Debug, Clone)]
pub struct Query {
    pub k: usize,
    pub vector: Option<(u32, Vec<f32>)>,
    pub text: Option<(u32, String)>,
    pub filters: Vec<Predicate>,
    pub graph: Option<GraphConstraint>,
    pub rrf_k: f32,
}

impl Query {
    pub fn new(k: usize) -> Self {
        Query {
            k,
            vector: None,
            text: None,
            filters: Vec::new(),
            graph: None,
            rrf_k: 60.0,
        }
    }
    pub fn with_vector(mut self, col: u32, q: Vec<f32>) -> Self {
        self.vector = Some((col, q));
        self
    }
    pub fn with_text(mut self, col: u32, q: impl Into<String>) -> Self {
        self.text = Some((col, q.into()));
        self
    }
    pub fn filter(mut self, col: u32, op: PredOp, value: Value) -> Self {
        self.filters.push(Predicate { col, op, value });
        self
    }
    pub fn with_graph(mut self, col: u32, seeds: Vec<u64>, max_depth: usize) -> Self {
        self.graph = Some(GraphConstraint { col, seeds, max_depth });
        self
    }

    /// A human-readable description of the plan (the first-class operators it runs).
    pub fn explain(&self, num_sources: usize) -> String {
        let mut anchors = Vec::new();
        if let Some((c, _)) = &self.vector {
            anchors.push(format!("VectorSearch(col {c})"));
        }
        if let Some((c, _)) = &self.text {
            anchors.push(format!("TextMatch(col {c})"));
        }
        let mut s = format!("HybridRank[RRF k={}] over [{}]", self.rrf_k, anchors.join(", "));
        if !self.filters.is_empty() {
            s.push_str(&format!(" filter[{}]", self.filters.len()));
        }
        if let Some(g) = &self.graph {
            s.push_str(&format!(" PathReachable(col {}, depth {})", g.col, g.max_depth));
        }
        s.push_str(&format!(" across {num_sources} sources"));
        s
    }
}

/// Execute the query across all `sources` at `snapshot`, returning top-k `(row_id, score)`.
pub fn execute(sources: &[&dyn Source], q: &Query, snapshot: u64) -> Vec<(u64, f32)> {
    let fetch = q.k.max(1) * 4;

    // Per-modality ranked candidate lists (best first), merged across sources by row_id.
    let mut ranked_lists: Vec<Vec<u64>> = Vec::new();

    if let Some((col, query)) = &q.vector {
        // Cost-model decides pre/post-filter when there are scalar predicates.
        let (strategy, matching, sel, total) =
            choose_vector_strategy(sources, *col, &q.filters, q.k, fetch, snapshot);
        let ranked = match strategy {
            Strategy::PostFilter => {
                // Over-fetch ~k/selectivity so enough matches survive the filter (a fixed
                // k*4 under-fetches at moderate selectivity → recall loss).
                let pf = if q.filters.is_empty() {
                    fetch
                } else {
                    post_fetch(q.k, sel, total)
                };
                postfilter_vector(sources, *col, query, pf, snapshot)
            }
            // PreFilter → exact distance over the matching rows. (`choose` only ever returns
            // pre/post-filter; any other variant falls through to this exact, recall-safe path.)
            _ => prefilter_vector(sources, *col, query, matching.as_deref().unwrap_or(&[]), snapshot),
        };
        ranked_lists.push(ranked);
    }

    if let Some((col, query)) = &q.text {
        let mut best: HashMap<u64, f32> = HashMap::new();
        for (i, s) in sources.iter().enumerate() {
            for (id, score) in s.text_search(*col, query, fetch, snapshot) {
                // Only count a hit from the source that holds the row's newest version, so a
                // stale document in an older segment can't contribute after an update/delete.
                if resolve(sources, id, snapshot) != Some((i, false)) {
                    continue;
                }
                best.entry(id).and_modify(|x| {
                    if score > *x {
                        *x = score;
                    }
                }).or_insert(score);
            }
        }
        let mut v: Vec<(u64, f32)> = best.into_iter().collect();
        v.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0))); // descending relevance
        ranked_lists.push(v.into_iter().map(|(id, _)| id).collect());
    }

    // Graph reachability set (if constrained).
    let reach = q.graph.as_ref().map(|g| reachable(sources, g, snapshot));

    // Candidate universe: union of ranked lists; or the reachable set for a graph-only query.
    let mut universe: BTreeSet<u64> = BTreeSet::new();
    for l in &ranked_lists {
        universe.extend(l.iter().copied());
    }
    if ranked_lists.is_empty() {
        if let Some(r) = &reach {
            universe.extend(r.iter().copied());
        }
    }

    // RRF fusion across the ranked lists. `rrf_k` is clamped non-negative so the denominator
    // stays ≥ 1 (a negative override can never produce a NaN/∞ score that corrupts the sort).
    let rrf_k = q.rrf_k.max(0.0);
    let mut fused: HashMap<u64, f32> = HashMap::new();
    for l in &ranked_lists {
        for (rank, id) in l.iter().enumerate() {
            *fused.entry(*id).or_insert(0.0) += 1.0 / (rrf_k + (rank as f32 + 1.0));
        }
    }

    // Resolve each candidate to its newest version across sources, then filter (version +
    // graph + scalar) and collect. A row whose newest visible version is a tombstone — or
    // which is superseded by a newer version in another source — is dropped here, and its
    // scalar filters are evaluated against the authoritative source only.
    let mut out: Vec<(u64, f32)> = Vec::new();
    for id in universe {
        let Some((src, deleted)) = resolve(sources, id, snapshot) else {
            continue;
        };
        if deleted {
            continue;
        }
        if let Some(r) = &reach {
            if !r.contains(&id) {
                continue;
            }
        }
        if !q.filters.iter().all(|p| {
            sources[src]
                .scalar(id, p.col, snapshot)
                .map(|v| passes(&v, p.op, &p.value))
                .unwrap_or(false)
        }) {
            continue;
        }
        out.push((id, *fused.get(&id).unwrap_or(&0.0)));
    }
    out.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0)));
    out.truncate(q.k);
    out
}

/// Choose the filtered-vector strategy via the cost model. With no scalar predicates,
/// plain post-filter (ANN). Otherwise estimate selectivity (exact scan in v0; a stored
/// histogram avoids the scan in production) and let `ll-cost` pick. Returns the strategy
/// and, when pre-filtering, the matching row set (computed once, reused).
#[allow(clippy::type_complexity)]
fn choose_vector_strategy(
    sources: &[&dyn Source],
    col: u32,
    filters: &[Predicate],
    k: usize,
    fetch: usize,
    snapshot: u64,
) -> (Strategy, Option<Vec<u64>>, f64, usize) {
    if filters.is_empty() {
        return (Strategy::PostFilter, None, 1.0, 0);
    }
    // Estimate selectivity from a bounded sample (not a full scan) — wrong estimates only
    // affect which strategy is chosen, never recall (pre-filter is exact, post over-fetches).
    let (sel, total) = estimate_selectivity(sources, filters, snapshot);
    let base = (fetch as f64) * (total.max(2) as f64).log2();
    // Post-filter recall is capped by the weakest ANN index serving this column (exact
    // sources contribute no cap). If that cap can't meet the target, the model picks the
    // exact pre-filter instead — so recall holds even as ANN degrades with dimensionality.
    let base_ann_recall = sources
        .iter()
        .filter_map(|s| s.base_ann_recall(col))
        .fold(1.0f64, f64::min);
    let strat = choose(
        sel,
        &VecCostParams {
            n: total,
            k,
            ef: fetch,
            hnsw_base_evals: base,
            base_ann_recall,
        },
        0.9,
    );
    match strat {
        // Post-filter doesn't need the match set, so skip the full scan entirely.
        Strategy::PostFilter => (strat, None, sel, total),
        // Pre-filter needs the actual matching rows; scan now.
        _ => (strat, Some(matching_rows(sources, filters, snapshot)), sel, total),
    }
}

/// Estimate predicate selectivity by sampling up to `SAMPLE` rows per source. Returns
/// `(selectivity, total_rows)`.
fn estimate_selectivity(sources: &[&dyn Source], filters: &[Predicate], snapshot: u64) -> (f64, usize) {
    const SAMPLE: usize = 2048;
    let mut seen = 0usize;
    let mut hits = 0usize;
    let mut total = 0usize;
    for s in sources {
        let rows = s.all_rows(snapshot);
        total += rows.len();
        let step = (rows.len() / SAMPLE).max(1);
        let mut i = 0;
        while i < rows.len() {
            let id = rows[i];
            if filters.iter().all(|p| {
                s.scalar(id, p.col, snapshot)
                    .map(|v| passes(&v, p.op, &p.value))
                    .unwrap_or(false)
            }) {
                hits += 1;
            }
            seen += 1;
            i += step;
        }
    }
    let sel = if seen > 0 { hits as f64 / seen as f64 } else { 1.0 };
    (sel, total)
}

/// Candidate count for post-filter: over-fetch ~`k / selectivity` (×3 safety) so enough
/// matches survive the filter, clamped to `[k*4, total]`.
fn post_fetch(k: usize, sel: f64, total: usize) -> usize {
    let floor = (k * 8).min(total.max(1));
    if sel <= 0.0 {
        return floor;
    }
    (((k as f64 / sel) * 4.0).ceil() as usize).clamp(floor, total.max(floor))
}

/// Rows satisfying all scalar predicates, across sources (sorted, unique).
fn matching_rows(sources: &[&dyn Source], filters: &[Predicate], snapshot: u64) -> Vec<u64> {
    let mut set: BTreeSet<u64> = BTreeSet::new();
    for s in sources {
        // Fast path: a scalar index answers the predicates directly.
        if let Some(rows) = s.rows_for_predicates(filters, snapshot) {
            set.extend(rows);
            continue;
        }
        // Fallback: scan this source's rows.
        for id in s.all_rows(snapshot) {
            if filters.iter().all(|p| {
                s.scalar(id, p.col, snapshot)
                    .map(|v| passes(&v, p.op, &p.value))
                    .unwrap_or(false)
            }) {
                set.insert(id);
            }
        }
    }
    set.into_iter().collect()
}

/// Post-filter: ANN candidates from every source, merged by row_id (keep-min distance).
fn postfilter_vector(
    sources: &[&dyn Source],
    col: u32,
    query: &[f32],
    fetch: usize,
    snapshot: u64,
) -> Vec<u64> {
    let mut best: HashMap<u64, f32> = HashMap::new();
    for (i, s) in sources.iter().enumerate() {
        for (id, dist) in s.vector_search(col, query, fetch, snapshot) {
            // Keep a hit only from the source holding the row's newest version, so a stale
            // vector in an older segment can't outrank the row's current version.
            if resolve(sources, id, snapshot) != Some((i, false)) {
                continue;
            }
            best.entry(id)
                .and_modify(|x| {
                    if dist < *x {
                        *x = dist;
                    }
                })
                .or_insert(dist);
        }
    }
    let mut v: Vec<(u64, f32)> = best.into_iter().collect();
    v.sort_by(|a, b| a.1.total_cmp(&b.1).then(a.0.cmp(&b.0)));
    v.into_iter().map(|(id, _)| id).collect()
}

/// Pre-filter: exact distance over the (already-filtered) matching rows. Recall is exact.
/// Kept single-threaded: pre-filter is chosen at low selectivity (small match sets), so
/// thread-spawn overhead would exceed the gain. Cross-query parallelism (a thread pool of
/// concurrent queries — `Source: Sync` enables it) is the right axis for throughput.
fn prefilter_vector(
    sources: &[&dyn Source],
    col: u32,
    query: &[f32],
    matching: &[u64],
    snapshot: u64,
) -> Vec<u64> {
    let mut scored: Vec<(u64, f32)> = Vec::with_capacity(matching.len());
    for &id in matching {
        // Read the vector from the row's authoritative source; skip superseded/deleted rows.
        let Some((src, deleted)) = resolve(sources, id, snapshot) else {
            continue;
        };
        if deleted {
            continue;
        }
        if let Some(v) = sources[src].vector(col, id, snapshot) {
            if v.len() == query.len() {
                scored.push((id, l2_sq(query, &v)));
            }
        }
    }
    scored.sort_by(|a, b| a.1.total_cmp(&b.1).then(a.0.cmp(&b.0)));
    scored.into_iter().map(|(id, _)| id).collect()
}

/// A plan description including the cost-model-chosen vector strategy (for EXPLAIN).
pub fn explain_plan(sources: &[&dyn Source], q: &Query, snapshot: u64) -> String {
    let mut s = q.explain(sources.len());
    if let Some((col, _)) = &q.vector {
        if !q.filters.is_empty() {
            let fetch = q.k.max(1) * 4;
            let (strat, _, _, _) =
                choose_vector_strategy(sources, *col, &q.filters, q.k, fetch, snapshot);
            s.push_str(&format!(" [vector strategy: {strat:?}]"));
        }
    }
    s
}

/// Multi-source forward reachability from the seeds.
fn reachable(sources: &[&dyn Source], g: &GraphConstraint, snapshot: u64) -> HashSet<u64> {
    let mut visited: HashSet<u64> = g.seeds.iter().copied().collect();
    let mut reached: HashSet<u64> = HashSet::new();
    let mut frontier: Vec<u64> = g.seeds.clone();
    for _ in 0..g.max_depth {
        let mut next = Vec::new();
        for &node in &frontier {
            let mut nbrs: HashSet<u64> = HashSet::new();
            for s in sources {
                nbrs.extend(s.out_neighbors(g.col, node, snapshot));
            }
            for t in nbrs {
                reached.insert(t);
                if visited.insert(t) {
                    next.push(t);
                }
            }
        }
        if next.is_empty() {
            break;
        }
        frontier = next;
    }
    reached
}

/// Resolve `id` to the source holding its newest version visible at `snapshot`, plus whether
/// that version is a tombstone. `None` if no source has a visible version. "Newest" = highest
/// version stamp (creation LSN, globally monotonic) — the global newest-version-wins rule that
/// makes an updated or deleted row suppress its stale copy in any older segment.
fn resolve(sources: &[&dyn Source], id: u64, snapshot: u64) -> Option<(usize, bool)> {
    let mut best: Option<(usize, u64, bool)> = None;
    for (i, s) in sources.iter().enumerate() {
        if let Some((stamp, deleted)) = s.version_at(id, snapshot) {
            if best.is_none_or(|(_, bstamp, _)| stamp > bstamp) {
                best = Some((i, stamp, deleted));
            }
        }
    }
    best.map(|(i, _, deleted)| (i, deleted))
}

fn passes(v: &Value, op: PredOp, target: &Value) -> bool {
    match op {
        PredOp::Eq => v == target,
        PredOp::Ne => v != target,
        _ => match value_cmp(v, target) {
            Some(ord) => match op {
                PredOp::Gt => ord == Ordering::Greater,
                PredOp::Ge => ord != Ordering::Less,
                PredOp::Lt => ord == Ordering::Less,
                PredOp::Le => ord != Ordering::Greater,
                _ => false,
            },
            None => false,
        },
    }
}

fn value_cmp(a: &Value, b: &Value) -> Option<Ordering> {
    match (a, b) {
        (Value::I64(x), Value::I64(y)) => x.partial_cmp(y),
        (Value::F64(x), Value::F64(y)) => x.partial_cmp(y),
        (Value::Utf8(x), Value::Utf8(y)) => x.partial_cmp(y),
        (Value::Bool(x), Value::Bool(y)) => x.partial_cmp(y),
        _ => None,
    }
}

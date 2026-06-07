//! In-memory HNSW (Malkov & Yashunin, 2016): hierarchical navigable small-world graph
//! for approximate nearest-neighbor search.
//!
//! This is milestone step 1 — the graph algorithm with measurable recall. Quantization,
//! full-precision rerank, and the on-disk page layout are later steps. Node ids here are
//! insertion order; they become `hnsw_node_id` (BFS-reordered) when serialized.

use std::collections::BinaryHeap;
use std::collections::HashSet;
use std::cmp::Ordering;

use crate::rng::SplitMix64;

/// Distance metric. L2 returns *squared* Euclidean distance (monotonic with true L2, so
/// ordering and recall are unaffected); cosine returns `1 - cosine_similarity`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Metric {
    L2,
    Cosine,
}

/// Distance between two equal-length vectors under `metric`.
pub fn distance(metric: Metric, a: &[f32], b: &[f32]) -> f32 {
    match metric {
        Metric::L2 => a
            .iter()
            .zip(b)
            .map(|(x, y)| {
                let d = x - y;
                d * d
            })
            .sum(),
        Metric::Cosine => {
            let mut dot = 0f32;
            let mut na = 0f32;
            let mut nb = 0f32;
            for (x, y) in a.iter().zip(b) {
                dot += x * y;
                na += x * x;
                nb += y * y;
            }
            1.0 - dot / (na.sqrt() * nb.sqrt() + 1e-12)
        }
    }
}

/// A candidate (node id + distance to the query), totally ordered by `(dist, id)` so it
/// can drive `BinaryHeap`s deterministically even with NaN-free floats.
#[derive(Debug, Clone, Copy)]
struct Cand {
    dist: f32,
    id: u32,
}

impl PartialEq for Cand {
    fn eq(&self, other: &Self) -> bool {
        self.id == other.id && self.dist.to_bits() == other.dist.to_bits()
    }
}
impl Eq for Cand {}
impl Ord for Cand {
    fn cmp(&self, other: &Self) -> Ordering {
        self.dist.total_cmp(&other.dist).then(self.id.cmp(&other.id))
    }
}
impl PartialOrd for Cand {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

/// Build/search parameters.
#[derive(Debug, Clone, Copy)]
pub struct HnswParams {
    /// Max neighbors per node per upper layer (layer 0 uses `2*m`).
    pub m: usize,
    /// Beam width during construction.
    pub ef_construction: usize,
    /// PRNG seed for level assignment (determinism).
    pub seed: u64,
    pub metric: Metric,
}

impl Default for HnswParams {
    fn default() -> Self {
        HnswParams {
            m: 16,
            ef_construction: 200,
            seed: 0x5EED,
            metric: Metric::L2,
        }
    }
}

/// An in-memory HNSW index over `dim`-dimensional vectors.
#[derive(Debug)]
pub struct Hnsw {
    dim: usize,
    m: usize,
    m0: usize,
    ef_construction: usize,
    metric: Metric,
    level_mult: f64,
    rng: SplitMix64,
    /// Stored vectors, indexed by node id.
    vectors: Vec<Vec<f32>>,
    /// Top level of each node.
    levels: Vec<usize>,
    /// `links[node][layer]` = neighbor node ids at that layer.
    links: Vec<Vec<Vec<u32>>>,
    entry: Option<u32>,
    max_level: usize,
}

const MAX_LEVEL_CAP: usize = 16;

impl Hnsw {
    pub fn new(dim: usize, params: HnswParams) -> Self {
        Hnsw {
            dim,
            m: params.m,
            m0: params.m * 2,
            ef_construction: params.ef_construction,
            metric: params.metric,
            level_mult: 1.0 / (params.m as f64).ln(),
            rng: SplitMix64::new(params.seed),
            vectors: Vec::new(),
            levels: Vec::new(),
            links: Vec::new(),
            entry: None,
            max_level: 0,
        }
    }

    pub fn len(&self) -> usize {
        self.vectors.len()
    }
    pub fn is_empty(&self) -> bool {
        self.vectors.is_empty()
    }
    pub fn dim(&self) -> usize {
        self.dim
    }

    fn random_level(&mut self) -> usize {
        let u = 1.0 - self.rng.next_f64(); // (0, 1]
        let level = (-u.ln() * self.level_mult).floor() as usize;
        level.min(MAX_LEVEL_CAP)
    }

    /// Insert a vector, returning its node id (insertion order).
    ///
    /// # Panics
    /// If `vector.len() != dim`.
    pub fn insert(&mut self, vector: Vec<f32>) -> u32 {
        assert_eq!(vector.len(), self.dim, "vector dimension mismatch");
        let level = self.random_level();

        // First node bootstraps the graph.
        if self.entry.is_none() {
            let id = 0;
            self.vectors.push(vector);
            self.levels.push(level);
            self.links.push(vec![Vec::new(); level + 1]);
            self.entry = Some(id);
            self.max_level = level;
            return id;
        }

        // --- Phase 1: search (immutable) ---
        let mut ep = self.entry.unwrap();
        let ep_level = self.max_level;

        // Greedy descent from the top down to the layer just above `level`.
        for lc in (level + 1..=ep_level).rev() {
            let w = self.search_layer(&vector, &[ep], 1, lc);
            if let Some(best) = w.first() {
                ep = best.id;
            }
        }

        // From `min(level, ep_level)` down to 0, collect this node's neighbors per layer.
        let start = level.min(ep_level);
        let mut per_level: Vec<(usize, Vec<u32>)> = Vec::new();
        for lc in (0..=start).rev() {
            let w = self.search_layer(&vector, &[ep], self.ef_construction, lc);
            let m = if lc == 0 { self.m0 } else { self.m };
            let neighbors = select_neighbors_heuristic(self.metric, &self.vectors, &vector, &w, m);
            if let Some(best) = w.first() {
                ep = best.id;
            }
            per_level.push((lc, neighbors));
        }

        // --- Phase 2: mutate ---
        let id = self.vectors.len() as u32;
        self.vectors.push(vector);
        self.levels.push(level);
        self.links.push(vec![Vec::new(); level + 1]);

        let metric = self.metric;
        let m0 = self.m0;
        let m = self.m;
        let Hnsw {
            ref vectors,
            ref mut links,
            ..
        } = *self;
        for (lc, neighbors) in &per_level {
            links[id as usize][*lc] = neighbors.clone();
            for &nb in neighbors {
                links[nb as usize][*lc].push(id);
                let maxconn = if *lc == 0 { m0 } else { m };
                if links[nb as usize][*lc].len() > maxconn {
                    let base = &vectors[nb as usize];
                    let mut cands: Vec<Cand> = links[nb as usize][*lc]
                        .iter()
                        .map(|&x| Cand {
                            dist: distance(metric, base, &vectors[x as usize]),
                            id: x,
                        })
                        .collect();
                    cands.sort();
                    links[nb as usize][*lc] =
                        select_neighbors_heuristic(metric, vectors, base, &cands, maxconn);
                }
            }
        }

        if level > self.max_level {
            self.max_level = level;
            self.entry = Some(id);
        }
        id
    }

    /// Approximate `k` nearest neighbors of `query`, ascending by distance.
    /// `ef_search` is the layer-0 beam width (clamped up to at least `k`).
    pub fn search(&self, query: &[f32], k: usize, ef_search: usize) -> Vec<(u32, f32)> {
        assert_eq!(query.len(), self.dim, "query dimension mismatch");
        let Some(mut ep) = self.entry else {
            return Vec::new();
        };
        for lc in (1..=self.max_level).rev() {
            let w = self.search_layer(query, &[ep], 1, lc);
            if let Some(best) = w.first() {
                ep = best.id;
            }
        }
        let mut w = self.search_layer(query, &[ep], ef_search.max(k), 0);
        w.truncate(k);
        w.into_iter().map(|c| (c.id, c.dist)).collect()
    }

    /// Beam search at one layer; returns up to `ef` candidates ascending by distance.
    fn search_layer(&self, query: &[f32], entry_points: &[u32], ef: usize, lc: usize) -> Vec<Cand> {
        let mut visited: HashSet<u32> = HashSet::new();
        // min-heap (nearest first) of frontier; max-heap (farthest first) of results.
        let mut frontier: BinaryHeap<std::cmp::Reverse<Cand>> = BinaryHeap::new();
        let mut results: BinaryHeap<Cand> = BinaryHeap::new();

        for &e in entry_points {
            let d = distance(self.metric, query, &self.vectors[e as usize]);
            let c = Cand { dist: d, id: e };
            visited.insert(e);
            frontier.push(std::cmp::Reverse(c));
            results.push(c);
        }

        while let Some(std::cmp::Reverse(current)) = frontier.pop() {
            let farthest = results.peek().map(|c| c.dist).unwrap_or(f32::INFINITY);
            if current.dist > farthest && results.len() >= ef {
                break;
            }
            for &nb in &self.links[current.id as usize][lc] {
                if visited.insert(nb) {
                    let d = distance(self.metric, query, &self.vectors[nb as usize]);
                    let farthest = results.peek().map(|c| c.dist).unwrap_or(f32::INFINITY);
                    if d < farthest || results.len() < ef {
                        let c = Cand { dist: d, id: nb };
                        frontier.push(std::cmp::Reverse(c));
                        results.push(c);
                        if results.len() > ef {
                            results.pop();
                        }
                    }
                }
            }
        }

        results.into_sorted_vec()
    }
}

/// Neighbor selection heuristic (Malkov Algorithm 4): keep a candidate only if it is
/// closer to the base than to any already-selected neighbor, which spreads connections
/// across directions. Falls back to nearest-remaining to reach `m` for connectivity.
/// `candidates` must be sorted ascending by distance to `base`.
fn select_neighbors_heuristic(
    metric: Metric,
    vectors: &[Vec<f32>],
    base: &[f32],
    candidates: &[Cand],
    m: usize,
) -> Vec<u32> {
    let mut selected: Vec<u32> = Vec::with_capacity(m);
    for c in candidates {
        if selected.len() >= m {
            break;
        }
        let mut keep = true;
        for &r in &selected {
            if distance(metric, &vectors[c.id as usize], &vectors[r as usize]) < c.dist {
                keep = false;
                break;
            }
        }
        if keep {
            selected.push(c.id);
        }
    }
    if selected.len() < m {
        for c in candidates {
            if selected.len() >= m {
                break;
            }
            if !selected.contains(&c.id) {
                selected.push(c.id);
            }
        }
    }
    let _ = base; // base is implicit in candidate distances; kept for signature clarity
    selected
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_index_search_returns_nothing() {
        let h = Hnsw::new(4, HnswParams::default());
        assert!(h.is_empty());
        assert!(h.search(&[0.0, 0.0, 0.0, 0.0], 5, 10).is_empty());
    }

    #[test]
    fn single_node_search_returns_it() {
        let mut h = Hnsw::new(3, HnswParams::default());
        let id = h.insert(vec![1.0, 2.0, 3.0]);
        let res = h.search(&[1.0, 2.0, 3.0], 1, 10);
        assert_eq!(res.len(), 1);
        assert_eq!(res[0].0, id);
        assert!(res[0].1.abs() < 1e-6);
    }

    #[test]
    fn finds_exact_match_among_many() {
        let mut h = Hnsw::new(2, HnswParams::default());
        for i in 0..50 {
            h.insert(vec![i as f32, 0.0]);
        }
        let res = h.search(&[17.0, 0.0], 1, 32);
        assert_eq!(res[0].0, 17);
    }
}

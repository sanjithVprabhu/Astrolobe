//! Text embedding: turn words into query/row vectors so clients never compute embeddings
//! themselves. This closes the last seam — semantic search (and semantic NL) becomes possible
//! over HTTP, and rows can be inserted with text to embed instead of a raw vector.
//!
//! [`Embedder`] is a trait so the backend is pluggable; [`HttpEmbedder`] targets any
//! OpenAI/Voyage-style `/embeddings` endpoint (`POST {input, model}` → `{data:[{embedding}]}`,
//! bearer auth). Tests inject a deterministic mock.
//!
//! Dimensionality is the operator's responsibility: the embedding model must produce vectors
//! matching the target column's dimension (a mismatch is silently ignored by the vector index,
//! same as any wrong-length vector).

use std::collections::HashMap;

use ll_query::ColumnKind;
use serde_json::json;

use crate::dto::{ApiValue, QueryRequest, VectorClause};
use crate::error::AppError;
use crate::BoxFuture;

/// A backend that maps texts to embedding vectors (batched).
pub trait Embedder: Send + Sync {
    /// Embed each input text, returning one vector per input in the same order.
    fn embed<'a>(&'a self, texts: Vec<String>) -> BoxFuture<'a, Result<Vec<Vec<f32>>, String>>;
}

// --- Shared resolution helpers (used by both ll-server and ll-cloud) -----------------------

/// The declared dimension of vector column `name`, or `None` if it isn't a vector column.
pub fn vector_dim(cols: &[(String, ColumnKind)], name: &str) -> Option<u16> {
    cols.iter().find(|(n, _)| n == name).and_then(|(_, k)| match k {
        ColumnKind::Vector(d) => Some(*d),
        _ => None,
    })
}

/// Pre-embed check: the target must be a vector column (so a paid embed call isn't spent on an
/// `embed`/`semantic` request aimed at a non-vector column). Returns its declared dimension.
pub fn require_vector_col(cols: &[(String, ColumnKind)], col: &str) -> Result<u16, AppError> {
    vector_dim(cols, col).ok_or_else(|| {
        AppError::BadRequest(format!(
            "`{col}` is not a vector column; `embed`/`semantic` only apply to vector columns"
        ))
    })
}

/// Post-embed dimension guard: an embedded vector's length must equal its target column's
/// declared dimension, or the index silently drops it (wrong-length vectors are ignored).
pub fn check_dim(col: &str, want: u16, got: usize) -> Result<(), AppError> {
    if want as usize != got {
        return Err(AppError::BadRequest(format!(
            "embedder produced {got}-dimensional vectors but column `{col}` is {want}-dimensional — \
             use an embedding model whose output dimension is {want}"
        )));
    }
    Ok(())
}

/// Replace any `{"type":"embed","value":"text"}` row values with the embedded vector (one
/// batched call), dimension-checked. No-op if the row has no embed values.
pub async fn embed_row_values(
    embedder: &dyn Embedder,
    cols: &[(String, ColumnKind)],
    values: &mut HashMap<String, ApiValue>,
) -> Result<(), AppError> {
    let mut names = Vec::new();
    let mut texts = Vec::new();
    for (name, v) in values.iter() {
        if let ApiValue::Embed(text) = v {
            names.push(name.clone());
            texts.push(text.clone());
        }
    }
    if texts.is_empty() {
        return Ok(());
    }
    let wants: Vec<u16> = names.iter().map(|c| require_vector_col(cols, c)).collect::<Result<_, _>>()?;
    let vectors = embedder.embed(texts).await.map_err(AppError::Internal)?;
    for ((name, want), vec) in names.into_iter().zip(wants).zip(vectors) {
        check_dim(&name, want, vec.len())?;
        values.insert(name, ApiValue::Vector(vec));
    }
    Ok(())
}

/// Resolve a query's `semantic` clause into its `vector` clause (dimension-checked). Errors if
/// both `vector` and `semantic` are set.
pub async fn resolve_semantic_clause(
    embedder: &dyn Embedder,
    cols: &[(String, ColumnKind)],
    req: &mut QueryRequest,
) -> Result<(), AppError> {
    let Some(sem) = req.semantic.take() else {
        return Ok(());
    };
    if req.vector.is_some() {
        return Err(AppError::BadRequest("provide either `vector` or `semantic`, not both".into()));
    }
    let want = require_vector_col(cols, &sem.col)?;
    let mut vecs = embedder.embed(vec![sem.text]).await.map_err(AppError::Internal)?;
    let query = vecs.pop().ok_or_else(|| AppError::Internal("embedder returned no vector".into()))?;
    check_dim(&sem.col, want, query.len())?;
    req.vector = Some(VectorClause { col: sem.col, query });
    Ok(())
}

/// An embedder backed by an OpenAI/Voyage-compatible HTTP `/embeddings` endpoint.
pub struct HttpEmbedder {
    http: reqwest::Client,
    url: String,
    api_key: String,
    model: String,
}

impl HttpEmbedder {
    /// `url` defaults (at the call site) to Voyage AI; `model` must produce vectors matching
    /// the target column's dimension.
    pub fn new(url: String, api_key: String, model: String) -> Self {
        HttpEmbedder {
            http: reqwest::Client::new(),
            url,
            api_key,
            model,
        }
    }
}

impl Embedder for HttpEmbedder {
    fn embed<'a>(&'a self, texts: Vec<String>) -> BoxFuture<'a, Result<Vec<Vec<f32>>, String>> {
        Box::pin(async move {
            if texts.is_empty() {
                return Ok(Vec::new());
            }
            let body = json!({ "input": texts, "model": self.model });
            let resp = self
                .http
                .post(&self.url)
                .header("authorization", format!("Bearer {}", self.api_key))
                .header("content-type", "application/json")
                .json(&body)
                .send()
                .await
                .map_err(|e| format!("embedding request failed: {e}"))?;
            let status = resp.status();
            let v: serde_json::Value = resp
                .json()
                .await
                .map_err(|e| format!("embedding response not JSON: {e}"))?;
            if !status.is_success() {
                return Err(format!("embedding API error {status}: {v}"));
            }
            // `data` is an array of `{ embedding: [...], index: n }`; order by index to be safe.
            let data = v
                .get("data")
                .and_then(|d| d.as_array())
                .ok_or_else(|| format!("embedding response missing data: {v}"))?;
            let mut indexed: Vec<(usize, Vec<f32>)> = Vec::with_capacity(data.len());
            for (fallback, item) in data.iter().enumerate() {
                let idx = item.get("index").and_then(|i| i.as_u64()).map(|i| i as usize).unwrap_or(fallback);
                let emb = item
                    .get("embedding")
                    .and_then(|e| e.as_array())
                    .ok_or_else(|| "embedding item missing 'embedding'".to_string())?
                    .iter()
                    .map(|x| x.as_f64().unwrap_or(0.0) as f32)
                    .collect();
                indexed.push((idx, emb));
            }
            indexed.sort_by_key(|(i, _)| *i);
            Ok(indexed.into_iter().map(|(_, e)| e).collect())
        })
    }
}

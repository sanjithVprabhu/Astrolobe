//! `ll-server` — an HTTP/JSON network boundary for a single-node [`Database`].
//!
//! Wraps the in-process engine in an `axum` router so it can be reached over the wire: create
//! tables, insert/update/delete rows, run hybrid queries, and trigger flush/compaction — all
//! as JSON. A single writer is serialized behind an `RwLock` (concurrent reads, exclusive
//! writes), matching the single-node engine's model. Authentication is a bearer API key.
//!
//! This is the managed-cloud entry point: the same `Database` that embeds in a Rust process,
//! exposed as a service. (gRPC, per-tenant isolation, and TLS termination are later additions;
//! for TLS today, run behind a reverse proxy.)

pub mod dto;
pub mod embed;
pub mod error;
pub mod nl;

use std::collections::HashSet;
use std::sync::Arc;

use axum::extract::{Path, Request, State};
use axum::http::header::AUTHORIZATION;
use axum::middleware::{self, Next};
use axum::response::Response;
use axum::routing::{get, post};
use axum::{Json, Router};
use tokio::sync::RwLock;

use ll_query::{ColumnKind, Database, Value};

use crate::dto::*;
use crate::embed::Embedder;
use crate::error::AppError;
use crate::nl::LlmClient;

/// A boxed, `Send` future — lets the [`LlmClient`](nl::LlmClient) and [`Embedder`](embed::Embedder)
/// traits stay object-safe (`Arc<dyn _>`) without an async-trait macro.
pub type BoxFuture<'a, T> = std::pin::Pin<Box<dyn std::future::Future<Output = T> + Send + 'a>>;

/// The set of accepted API keys, or "open" (no auth) when none are configured.
enum KeySet {
    Open,
    Keys(HashSet<String>),
}

impl KeySet {
    fn accepts(&self, token: &str) -> bool {
        match self {
            KeySet::Open => true,
            KeySet::Keys(s) => s.contains(token),
        }
    }
    fn is_open(&self) -> bool {
        matches!(self, KeySet::Open)
    }
}

/// Shared server state: the database behind a read/write lock, the accepted keys, and an
/// optional LLM backend for natural-language queries.
#[derive(Clone)]
pub struct AppState {
    db: Arc<RwLock<Database>>,
    keys: Arc<KeySet>,
    llm: Option<Arc<dyn LlmClient>>,
    embedder: Option<Arc<dyn Embedder>>,
}

impl AppState {
    /// Build state from a database and a list of API keys. An empty list means **open mode**
    /// (no authentication) — convenient for local development, never for production. Natural
    /// language and embedding are disabled until [`with_llm`](Self::with_llm) /
    /// [`with_embedder`](Self::with_embedder) supply backends.
    pub fn new(db: Database, api_keys: Vec<String>) -> Self {
        let keys = if api_keys.is_empty() {
            KeySet::Open
        } else {
            KeySet::Keys(api_keys.into_iter().collect())
        };
        AppState {
            db: Arc::new(RwLock::new(db)),
            keys: Arc::new(keys),
            llm: None,
            embedder: None,
        }
    }

    /// Attach an LLM backend, enabling the `/nl` endpoint.
    pub fn with_llm(mut self, client: Arc<dyn LlmClient>) -> Self {
        self.llm = Some(client);
        self
    }

    /// Attach an embedding backend, enabling the `semantic` query clause and the
    /// `{"type":"embed",...}` row value.
    pub fn with_embedder(mut self, embedder: Arc<dyn Embedder>) -> Self {
        self.embedder = Some(embedder);
        self
    }

    /// Whether the server is running without authentication.
    pub fn is_open(&self) -> bool {
        self.keys.is_open()
    }
}

/// Build the full router: an unauthenticated `/v1/health` plus the API surface behind the
/// bearer-key middleware.
pub fn router(state: AppState) -> Router {
    let api = Router::new()
        .route("/v1/tables", post(create_table))
        .route("/v1/tables/{table}/rows", post(insert_row))
        .route(
            "/v1/tables/{table}/rows/{id}",
            axum::routing::patch(update_row).delete(delete_row),
        )
        .route("/v1/tables/{table}/query", post(query))
        .route("/v1/tables/{table}/explain", post(explain))
        .route("/v1/tables/{table}/nl", post(nl_query))
        .route("/v1/tables/{table}/schema", get(schema))
        .route("/v1/admin/flush", post(flush))
        .route("/v1/admin/compact", post(compact))
        .layer(middleware::from_fn_with_state(state.clone(), auth))
        .with_state(state);

    Router::new().route("/v1/health", get(health)).merge(api)
}

/// Bearer-token gate. In open mode every request passes; otherwise the `Authorization: Bearer
/// <key>` header must carry an accepted key.
async fn auth(State(state): State<AppState>, req: Request, next: Next) -> Result<Response, AppError> {
    if state.keys.is_open() {
        return Ok(next.run(req).await);
    }
    let presented = req
        .headers()
        .get(AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer "));
    match presented {
        Some(token) if state.keys.accepts(token) => Ok(next.run(req).await),
        _ => Err(AppError::Unauthorized),
    }
}

async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "status": "ok", "service": "ll-server", "version": env!("CARGO_PKG_VERSION") }))
}

async fn create_table(
    State(state): State<AppState>,
    Json(body): Json<CreateTableRequest>,
) -> Result<Json<CreateTableResponse>, AppError> {
    // Resolve kinds first (owned names + kinds), then borrow for the catalog call.
    let mut named: Vec<(String, ColumnKind)> = Vec::with_capacity(body.columns.len());
    for c in &body.columns {
        named.push((c.name.clone(), c.to_kind().map_err(AppError::BadRequest)?));
    }
    let cols: Vec<(&str, ColumnKind)> = named.iter().map(|(n, k)| (n.as_str(), *k)).collect();
    let mut db = state.db.write().await;
    let table_id = db.create_table(&body.name, &cols)?;
    Ok(Json(CreateTableResponse { table_id }))
}

async fn insert_row(
    State(state): State<AppState>,
    Path(table): Path<String>,
    Json(mut body): Json<RowRequest>,
) -> Result<Json<InsertResponse>, AppError> {
    resolve_row_embeds(&state, &table, &mut body.values).await?;
    let pairs = to_value_pairs(body);
    let vals: Vec<(&str, Value)> = pairs.iter().map(|(n, v)| (n.as_str(), v.clone())).collect();
    let mut db = state.db.write().await;
    let row_id = db.insert(&table, &vals)?;
    Ok(Json(InsertResponse { row_id }))
}

async fn update_row(
    State(state): State<AppState>,
    Path((table, id)): Path<(String, u64)>,
    Json(mut body): Json<RowRequest>,
) -> Result<Json<MutateResponse>, AppError> {
    resolve_row_embeds(&state, &table, &mut body.values).await?;
    let pairs = to_value_pairs(body);
    let vals: Vec<(&str, Value)> = pairs.iter().map(|(n, v)| (n.as_str(), v.clone())).collect();
    let mut db = state.db.write().await;
    let applied = db.update(&table, id, &vals)?;
    Ok(Json(MutateResponse { applied }))
}

/// Snapshot a table's columns (drops the read lock before any network/embed await).
async fn table_columns(state: &AppState, table: &str) -> Result<Vec<(String, ColumnKind)>, AppError> {
    let db = state.db.read().await;
    db.columns(table).ok_or_else(|| AppError::NotFound(format!("no such table: {table}")))
}

/// Replace `{"type":"embed",...}` row values with embedded vectors (delegates to the shared
/// `embed` helper). 503 if any embed value is present but no embedder is configured.
async fn resolve_row_embeds(
    state: &AppState,
    table: &str,
    values: &mut std::collections::HashMap<String, ApiValue>,
) -> Result<(), AppError> {
    if !values.values().any(|v| matches!(v, ApiValue::Embed(_))) {
        return Ok(());
    }
    let embedder = state
        .embedder
        .clone()
        .ok_or_else(|| AppError::Unavailable("embedding is not configured (no embedder backend)".into()))?;
    let cols = table_columns(state, table).await?;
    embed::embed_row_values(embedder.as_ref(), &cols, values).await
}

/// Resolve a query's `semantic` clause into its `vector` clause (delegates to the shared
/// `embed` helper). 503 if `semantic` is present but no embedder is configured.
async fn resolve_semantic(state: &AppState, table: &str, req: &mut QueryRequest) -> Result<(), AppError> {
    if req.semantic.is_none() {
        return Ok(());
    }
    let embedder = state
        .embedder
        .clone()
        .ok_or_else(|| AppError::Unavailable("semantic search is not configured (no embedder backend)".into()))?;
    let cols = table_columns(state, table).await?;
    embed::resolve_semantic_clause(embedder.as_ref(), &cols, req).await
}

async fn delete_row(
    State(state): State<AppState>,
    Path((table, id)): Path<(String, u64)>,
) -> Result<Json<MutateResponse>, AppError> {
    let mut db = state.db.write().await;
    let applied = db.delete(&table, id)?;
    Ok(Json(MutateResponse { applied }))
}

async fn query(
    State(state): State<AppState>,
    Path(table): Path<String>,
    Json(mut body): Json<QueryRequest>,
) -> Result<Json<QueryResponse>, AppError> {
    resolve_semantic(&state, &table, &mut body).await?;
    let q = body.to_hybrid().map_err(AppError::BadRequest)?;
    let db = state.db.read().await;
    let results = db
        .query(&table, &q)?
        .into_iter()
        .map(|(row_id, score)| Hit { row_id, score })
        .collect();
    Ok(Json(QueryResponse { results }))
}

async fn explain(
    State(state): State<AppState>,
    Path(table): Path<String>,
    Json(mut body): Json<QueryRequest>,
) -> Result<Json<ExplainResponse>, AppError> {
    resolve_semantic(&state, &table, &mut body).await?;
    let q = body.to_hybrid().map_err(AppError::BadRequest)?;
    let db = state.db.read().await;
    let plan = db.explain(&table, &q)?;
    Ok(Json(ExplainResponse { plan }))
}

async fn nl_query(
    State(state): State<AppState>,
    Path(table): Path<String>,
    Json(body): Json<NlRequest>,
) -> Result<Json<NlResponse>, AppError> {
    let llm = state
        .llm
        .clone()
        .ok_or_else(|| AppError::Unavailable("natural-language queries are not configured (no LLM backend)".into()))?;

    // Ground the model in the table's real schema, then compile NL → structured query.
    let cols = table_columns(&state, &table).await?;
    let semantic_enabled = state.embedder.is_some();
    let (compiled, mut req) = nl::compile(llm.as_ref(), &table, &cols, semantic_enabled, body.query).await?;
    resolve_semantic(&state, &table, &mut req).await?; // embeds if the model used `semantic`
    let q = req.to_hybrid().map_err(AppError::BadRequest)?;

    let db = state.db.read().await;
    let results = db
        .query(&table, &q)?
        .into_iter()
        .map(|(row_id, score)| Hit { row_id, score })
        .collect();
    Ok(Json(NlResponse { compiled, results }))
}

async fn schema(
    State(state): State<AppState>,
    Path(table): Path<String>,
) -> Result<Json<SchemaResponse>, AppError> {
    let db = state.db.read().await;
    let cols = db.columns(&table).ok_or_else(|| AppError::NotFound(format!("no such table: {table}")))?;
    let columns = cols
        .into_iter()
        .map(|(name, kind)| {
            let (label, dim) = nl::kind_label(kind);
            ColumnInfo { name, kind: label.to_string(), dim }
        })
        .collect();
    Ok(Json(SchemaResponse { table, columns }))
}

async fn flush(State(state): State<AppState>) -> Result<Json<serde_json::Value>, AppError> {
    state.db.write().await.flush()?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

async fn compact(State(state): State<AppState>) -> Result<Json<serde_json::Value>, AppError> {
    state.db.write().await.compact()?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

/// Owned `(name, Value)` pairs from a row request, so handlers can then borrow names for the
/// engine's `&[(&str, Value)]` signature.
fn to_value_pairs(body: RowRequest) -> Vec<(String, Value)> {
    body.values.into_iter().map(|(name, v)| (name, v.into())).collect()
}

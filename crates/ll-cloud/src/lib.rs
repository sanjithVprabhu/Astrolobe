//! `ll-cloud` — the managed, multi-tenant control plane over LL.
//!
//! Where `ll-server` exposes one database, `ll-cloud` hosts many: each tenant is a fully
//! isolated [`Database`](ll_query::Database) in its own directory, provisioned and managed
//! through an admin control plane and reached through per-tenant API keys. Two planes, two
//! auth models:
//!
//! - **Control plane** (`/v1/tenants…`, admin-key auth): create/list/delete tenants, issue
//!   keys, set quotas, suspend/activate.
//! - **Data plane** (`/v1/tables…`, tenant-key auth): the familiar table/row/query API, scoped
//!   to the tenant the API key resolves to — a request can only ever touch its own tenant's
//!   database.
//!
//! Isolation is structural (separate databases), not a `WHERE tenant_id = …` filter, which is
//! the property enterprise buyers actually need: blast-radius containment, per-tenant backup
//! and delete, and no cross-tenant data path to get wrong.

pub mod audit;
pub mod backup;
pub mod control;
pub mod crypto;
pub mod tenant;

use std::sync::atomic::Ordering;
use std::sync::Arc;

use axum::extract::{Path, Query, Request, State};
use axum::http::header::AUTHORIZATION;
use axum::http::Method;
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, patch, post};
use axum::{Extension, Json, Router};
use serde::Deserialize;

use crate::audit::AuditEntry;

use ll_query::{ColumnKind, Value};
use ll_server::dto::*;
use ll_server::error::AppError;
use ll_server::nl::kind_label;
use ll_server::{embed, nl};

use crate::control::ControlPlane;
use crate::tenant::{Provisioned, Quota, Role, Tenant, TenantView};

/// Axum state: the shared control plane.
pub type AppState = Arc<ControlPlane>;

/// Build the full router: open `/v1/health`, the admin-authed control plane, and the
/// tenant-authed data plane.
pub fn router(state: AppState) -> Router {
    let control = Router::new()
        .route("/v1/tenants", post(create_tenant).get(list_tenants))
        .route("/v1/tenants/{id}", get(get_tenant).delete(delete_tenant))
        .route("/v1/tenants/{id}/keys", post(add_key))
        .route("/v1/tenants/{id}/suspend", post(suspend))
        .route("/v1/tenants/{id}/activate", post(activate))
        .route("/v1/tenants/{id}/backups", post(backup_tenant).get(list_backups))
        .route("/v1/tenants/{id}/restore", post(restore_tenant))
        .route("/v1/audit", get(get_audit))
        .route("/metrics", get(get_metrics))
        .layer(middleware::from_fn_with_state(state.clone(), admin_auth))
        .with_state(state.clone());

    let data = Router::new()
        .route("/v1/tables", post(create_table))
        .route("/v1/tables/{table}/schema", get(schema))
        .route("/v1/tables/{table}/rows", post(insert_row))
        .route("/v1/tables/{table}/rows/{id}", patch(update_row).delete(delete_row))
        .route("/v1/tables/{table}/query", post(query))
        .route("/v1/tables/{table}/explain", post(explain))
        .route("/v1/tables/{table}/nl", post(nl_query))
        .route("/v1/maintenance/flush", post(flush))
        .route("/v1/maintenance/compact", post(compact))
        .layer(middleware::from_fn_with_state(state.clone(), tenant_auth))
        .with_state(state.clone());

    Router::new().route("/v1/health", get(health)).merge(control).merge(data)
}

fn bearer(req: &Request) -> Option<&str> {
    req.headers()
        .get(AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer "))
}

/// Control-plane gate: require the admin key (or open in dev mode). Audits mutations.
async fn admin_auth(State(state): State<AppState>, req: Request, next: Next) -> Result<Response, AppError> {
    if !state.admin_ok(bearer(&req)) {
        return Err(AppError::Unauthorized);
    }
    let method = req.method().clone();
    let path = req.uri().path().to_string();
    let started = std::time::Instant::now();
    let resp = next.run(req).await;
    let status = resp.status().as_u16();
    if is_control_mutation(&method, &path) {
        state.audit("control", tenant_from_path(&path), "admin", method.as_str(), &path, status);
    }
    access_log(&state, "control", tenant_from_path(&path), method.as_str(), &path, status, started);
    Ok(resp)
}

/// Control-plane mutations: POST/DELETE under `/v1/tenants…`.
fn is_control_mutation(method: &Method, path: &str) -> bool {
    path.starts_with("/v1/tenants") && (method == Method::POST || method == Method::DELETE)
}

/// Data-plane mutations: table create, row writes, and maintenance (not query/explain/nl/schema).
fn is_data_mutation(method: &Method, path: &str) -> bool {
    match *method {
        Method::PATCH | Method::DELETE => path.contains("/rows"),
        Method::POST => path == "/v1/tables" || path.ends_with("/rows") || path.starts_with("/v1/maintenance/"),
        _ => false,
    }
}

/// Extract a tenant id from a `/v1/tenants/{id}[/…]` path, if present.
fn tenant_from_path(path: &str) -> Option<&str> {
    path.strip_prefix("/v1/tenants/").map(|rest| rest.split('/').next().unwrap_or(rest))
}

/// Data-plane gate: resolve the API key to its tenant, reject suspended tenants, and stash the
/// tenant in request extensions for the handlers.
async fn tenant_auth(State(state): State<AppState>, mut req: Request, next: Next) -> Result<Response, AppError> {
    let key = bearer(&req).ok_or(AppError::Unauthorized)?;
    let (tenant, role) = state.resolve(key).await.ok_or(AppError::Unauthorized)?;
    if tenant.meta.read().await.suspended {
        return Err(AppError::Forbidden("tenant is suspended".into()));
    }
    if !tenant.allow_request() {
        return Err(AppError::TooManyRequests("rate limit exceeded".into()));
    }
    tenant.requests.fetch_add(1, Ordering::Relaxed); // usage metering
    let method = req.method().clone();
    let path = req.uri().path().to_string();
    let actor = crate::control::hash_key(key)[..12].to_string(); // key fingerprint, never the key
    let tid = tenant.id.clone();
    req.extensions_mut().insert(tenant);
    req.extensions_mut().insert(role);
    let started = std::time::Instant::now();
    let resp = next.run(req).await;
    let status = resp.status().as_u16();
    if is_data_mutation(&method, &path) {
        state.audit("data", Some(&tid), &actor, method.as_str(), &path, status);
    }
    access_log(&state, "data", Some(&tid), method.as_str(), &path, status, started);
    Ok(resp)
}

/// Emit one structured JSON access-log line to stderr (when enabled).
fn access_log(state: &AppState, plane: &str, tenant: Option<&str>, method: &str, path: &str, status: u16, started: std::time::Instant) {
    if !state.access_log_enabled() {
        return;
    }
    let line = serde_json::json!({
        "ts_ms": crate::audit::now_ms(),
        "plane": plane,
        "tenant": tenant,
        "method": method,
        "path": path,
        "status": status,
        "latency_ms": started.elapsed().as_secs_f64() * 1000.0,
    });
    eprintln!("{line}");
}

/// Enforce that the caller's key role meets a minimum.
fn require_role(role: Role, required: Role) -> Result<(), AppError> {
    if role.allows(required) {
        Ok(())
    } else {
        Err(AppError::Forbidden(format!(
            "this API key's role is insufficient for this operation (requires {required:?})"
        )))
    }
}

async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "status": "ok", "service": "ll-cloud", "version": env!("CARGO_PKG_VERSION") }))
}

// --- Control plane -------------------------------------------------------------------------

#[derive(Debug, Deserialize)]
struct CreateTenantRequest {
    id: String,
    #[serde(default)]
    quota: Quota,
}

async fn create_tenant(
    State(state): State<AppState>,
    Json(body): Json<CreateTenantRequest>,
) -> Result<Json<Provisioned>, AppError> {
    let provisioned = state.create_tenant(body.id, body.quota).await?;
    Ok(Json(provisioned))
}

async fn list_tenants(State(state): State<AppState>) -> Json<Vec<TenantView>> {
    Json(state.list().await)
}

#[derive(Debug, Deserialize)]
struct AuditQuery {
    #[serde(default = "default_audit_limit")]
    limit: usize,
}
fn default_audit_limit() -> usize {
    100
}

async fn get_audit(State(state): State<AppState>, Query(q): Query<AuditQuery>) -> Json<Vec<AuditEntry>> {
    Json(state.audit_recent(q.limit))
}

/// Prometheus exposition (`text/plain`). Admin-authed since it carries per-tenant data; point
/// your scraper at it with a bearer token.
async fn get_metrics(State(state): State<AppState>) -> Response {
    let body = state.metrics().await;
    ([(axum::http::header::CONTENT_TYPE, "text/plain; version=0.0.4")], body).into_response()
}

async fn get_tenant(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<TenantView>, AppError> {
    Ok(Json(state.get_view(&id).await?))
}

async fn delete_tenant(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, AppError> {
    state.delete_tenant(&id).await?;
    Ok(Json(serde_json::json!({ "deleted": true })))
}

#[derive(Debug, Deserialize, Default)]
struct AddKeyRequest {
    #[serde(default)]
    role: Role,
}

async fn add_key(
    State(state): State<AppState>,
    Path(id): Path<String>,
    body: Option<Json<AddKeyRequest>>,
) -> Result<Json<Provisioned>, AppError> {
    let role = body.map(|b| b.0.role).unwrap_or_default();
    Ok(Json(state.add_key(&id, role).await?))
}

async fn suspend(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, AppError> {
    state.set_suspended(&id, true).await?;
    Ok(Json(serde_json::json!({ "suspended": true })))
}

async fn activate(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, AppError> {
    state.set_suspended(&id, false).await?;
    Ok(Json(serde_json::json!({ "suspended": false })))
}

async fn backup_tenant(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<backup::BackupInfo>, AppError> {
    Ok(Json(state.backup_tenant(&id).await?))
}

async fn list_backups(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<Vec<backup::BackupInfo>>, AppError> {
    Ok(Json(state.list_backups(&id).await?))
}

#[derive(Debug, Deserialize)]
struct RestoreRequest {
    name: String,
}

async fn restore_tenant(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<RestoreRequest>,
) -> Result<Json<serde_json::Value>, AppError> {
    state.restore_tenant(&id, &body.name).await?;
    Ok(Json(serde_json::json!({ "restored": true, "backup": body.name })))
}

// --- Data plane (tenant-scoped) ------------------------------------------------------------

async fn create_table(
    Extension(tenant): Extension<Arc<Tenant>>,
    Extension(role): Extension<Role>,
    Json(body): Json<CreateTableRequest>,
) -> Result<Json<CreateTableResponse>, AppError> {
    require_role(role, Role::Write)?;
    let mut named: Vec<(String, ColumnKind)> = Vec::with_capacity(body.columns.len());
    for c in &body.columns {
        named.push((c.name.clone(), c.to_kind().map_err(AppError::BadRequest)?));
    }
    let cols: Vec<(&str, ColumnKind)> = named.iter().map(|(n, k)| (n.as_str(), *k)).collect();
    let mut db = tenant.db.write().await;
    let quota = tenant.meta.read().await.quota;
    if !quota.tables_ok(db.table_count()) {
        return Err(AppError::Forbidden(format!("table quota reached ({} tables)", quota.max_tables)));
    }
    let table_id = db.create_table(&body.name, &cols)?;
    Ok(Json(CreateTableResponse { table_id }))
}

async fn insert_row(
    State(state): State<AppState>,
    Extension(tenant): Extension<Arc<Tenant>>,
    Extension(role): Extension<Role>,
    Path(table): Path<String>,
    Json(mut body): Json<RowRequest>,
) -> Result<Json<InsertResponse>, AppError> {
    require_role(role, Role::Write)?;
    resolve_embeds(&state, &tenant, &table, &mut body.values).await?;
    let quota = tenant.meta.read().await.quota;
    if !quota.rows_ok(tenant.rows.load(Ordering::Relaxed), 1) {
        return Err(AppError::Forbidden(format!("row quota reached ({} rows)", quota.max_rows)));
    }
    let vals = value_pairs(body);
    let refs: Vec<(&str, Value)> = vals.iter().map(|(n, v)| (n.as_str(), v.clone())).collect();
    let row_id = {
        let mut db = tenant.db.write().await;
        db.insert(&table, &refs)?
    };
    tenant.rows.fetch_add(1, Ordering::Relaxed);
    Ok(Json(InsertResponse { row_id }))
}

async fn update_row(
    State(state): State<AppState>,
    Extension(tenant): Extension<Arc<Tenant>>,
    Extension(role): Extension<Role>,
    Path((table, id)): Path<(String, u64)>,
    Json(mut body): Json<RowRequest>,
) -> Result<Json<MutateResponse>, AppError> {
    require_role(role, Role::Write)?;
    resolve_embeds(&state, &tenant, &table, &mut body.values).await?;
    let vals = value_pairs(body);
    let refs: Vec<(&str, Value)> = vals.iter().map(|(n, v)| (n.as_str(), v.clone())).collect();
    let mut db = tenant.db.write().await;
    let applied = db.update(&table, id, &refs)?;
    Ok(Json(MutateResponse { applied }))
}

async fn delete_row(
    Extension(tenant): Extension<Arc<Tenant>>,
    Extension(role): Extension<Role>,
    Path((table, id)): Path<(String, u64)>,
) -> Result<Json<MutateResponse>, AppError> {
    require_role(role, Role::Write)?;
    let applied = {
        let mut db = tenant.db.write().await;
        db.delete(&table, id)?
    };
    if applied {
        // Saturating decrement of the live-row counter.
        let _ = tenant.rows.fetch_update(Ordering::Relaxed, Ordering::Relaxed, |n| Some(n.saturating_sub(1)));
    }
    Ok(Json(MutateResponse { applied }))
}

async fn query(
    State(state): State<AppState>,
    Extension(tenant): Extension<Arc<Tenant>>,
    Path(table): Path<String>,
    Json(mut body): Json<QueryRequest>,
) -> Result<Json<QueryResponse>, AppError> {
    resolve_semantic(&state, &tenant, &table, &mut body).await?;
    let q = body.to_hybrid().map_err(AppError::BadRequest)?;
    let db = tenant.db.read().await;
    let results = db
        .query(&table, &q)?
        .into_iter()
        .map(|(row_id, score)| Hit { row_id, score })
        .collect();
    Ok(Json(QueryResponse { results }))
}

async fn explain(
    State(state): State<AppState>,
    Extension(tenant): Extension<Arc<Tenant>>,
    Path(table): Path<String>,
    Json(mut body): Json<QueryRequest>,
) -> Result<Json<ExplainResponse>, AppError> {
    resolve_semantic(&state, &tenant, &table, &mut body).await?;
    let q = body.to_hybrid().map_err(AppError::BadRequest)?;
    let db = tenant.db.read().await;
    Ok(Json(ExplainResponse { plan: db.explain(&table, &q)? }))
}

async fn nl_query(
    State(state): State<AppState>,
    Extension(tenant): Extension<Arc<Tenant>>,
    Path(table): Path<String>,
    Json(body): Json<NlRequest>,
) -> Result<Json<NlResponse>, AppError> {
    let llm = state
        .llm()
        .ok_or_else(|| AppError::Unavailable("natural-language queries are not configured on this deployment".into()))?;
    let cols = tenant_columns(&tenant, &table).await?;
    let semantic_enabled = state.semantic_enabled();
    let (compiled, mut req) = nl::compile(llm.as_ref(), &table, &cols, semantic_enabled, body.query).await?;
    // If the model used a `semantic` clause, embed it (server-side embedder).
    if req.semantic.is_some() {
        let embedder = state
            .embedder()
            .ok_or_else(|| AppError::Unavailable("semantic search is not configured on this deployment".into()))?;
        embed::resolve_semantic_clause(embedder.as_ref(), &cols, &mut req).await?;
    }
    let q = req.to_hybrid().map_err(AppError::BadRequest)?;
    let db = tenant.db.read().await;
    let results = db
        .query(&table, &q)?
        .into_iter()
        .map(|(row_id, score)| Hit { row_id, score })
        .collect();
    Ok(Json(NlResponse { compiled, results }))
}

async fn schema(
    Extension(tenant): Extension<Arc<Tenant>>,
    Path(table): Path<String>,
) -> Result<Json<SchemaResponse>, AppError> {
    let db = tenant.db.read().await;
    let cols = db.columns(&table).ok_or_else(|| AppError::NotFound(format!("no such table: {table}")))?;
    let columns = cols
        .into_iter()
        .map(|(name, kind)| {
            let (label, dim) = kind_label(kind);
            ColumnInfo { name, kind: label.to_string(), dim }
        })
        .collect();
    Ok(Json(SchemaResponse { table, columns }))
}

async fn flush(
    Extension(tenant): Extension<Arc<Tenant>>,
    Extension(role): Extension<Role>,
) -> Result<Json<serde_json::Value>, AppError> {
    require_role(role, Role::Admin)?;
    tenant.db.write().await.flush()?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

async fn compact(
    Extension(tenant): Extension<Arc<Tenant>>,
    Extension(role): Extension<Role>,
) -> Result<Json<serde_json::Value>, AppError> {
    require_role(role, Role::Admin)?;
    tenant.db.write().await.compact()?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

/// Owned `(name, Value)` pairs from a row request.
fn value_pairs(body: RowRequest) -> Vec<(String, Value)> {
    body.values.into_iter().map(|(name, v)| (name, v.into())).collect()
}

/// A tenant table's columns (read lock dropped before any later embed await).
async fn tenant_columns(tenant: &Arc<Tenant>, table: &str) -> Result<Vec<(String, ColumnKind)>, AppError> {
    let db = tenant.db.read().await;
    db.columns(table).ok_or_else(|| AppError::NotFound(format!("no such table: {table}")))
}

/// Embed any `{"type":"embed",...}` row values via the provider embedder (or 503 if none).
async fn resolve_embeds(
    state: &AppState,
    tenant: &Arc<Tenant>,
    table: &str,
    values: &mut std::collections::HashMap<String, ApiValue>,
) -> Result<(), AppError> {
    if !values.values().any(|v| matches!(v, ApiValue::Embed(_))) {
        return Ok(());
    }
    let embedder = state
        .embedder()
        .ok_or_else(|| AppError::Unavailable("server-side embedding is not enabled on this deployment".into()))?;
    let cols = tenant_columns(tenant, table).await?;
    embed::embed_row_values(embedder.as_ref(), &cols, values).await
}

/// Resolve a query's `semantic` clause into a vector clause via the provider embedder (or 503).
async fn resolve_semantic(
    state: &AppState,
    tenant: &Arc<Tenant>,
    table: &str,
    body: &mut QueryRequest,
) -> Result<(), AppError> {
    if body.semantic.is_none() {
        return Ok(());
    }
    let embedder = state
        .embedder()
        .ok_or_else(|| AppError::Unavailable("semantic search is not enabled on this deployment".into()))?;
    let cols = tenant_columns(tenant, table).await?;
    embed::resolve_semantic_clause(embedder.as_ref(), &cols, body).await
}

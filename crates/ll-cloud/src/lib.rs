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

pub mod control;
pub mod tenant;

use std::sync::atomic::Ordering;
use std::sync::Arc;

use axum::extract::{Path, Request, State};
use axum::http::header::AUTHORIZATION;
use axum::middleware::{self, Next};
use axum::response::Response;
use axum::routing::{get, patch, post};
use axum::{Extension, Json, Router};
use serde::Deserialize;

use ll_query::{ColumnKind, Value};
use ll_server::dto::*;
use ll_server::error::AppError;
use ll_server::nl::kind_label;

use crate::control::ControlPlane;
use crate::tenant::{Provisioned, Quota, Tenant, TenantView};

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
        .layer(middleware::from_fn_with_state(state.clone(), admin_auth))
        .with_state(state.clone());

    let data = Router::new()
        .route("/v1/tables", post(create_table))
        .route("/v1/tables/{table}/schema", get(schema))
        .route("/v1/tables/{table}/rows", post(insert_row))
        .route("/v1/tables/{table}/rows/{id}", patch(update_row).delete(delete_row))
        .route("/v1/tables/{table}/query", post(query))
        .route("/v1/tables/{table}/explain", post(explain))
        .route("/v1/maintenance/flush", post(flush))
        .route("/v1/maintenance/compact", post(compact))
        .layer(middleware::from_fn_with_state(state.clone(), tenant_auth));

    Router::new().route("/v1/health", get(health)).merge(control).merge(data)
}

fn bearer(req: &Request) -> Option<&str> {
    req.headers()
        .get(AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
        .and_then(|h| h.strip_prefix("Bearer "))
}

/// Control-plane gate: require the admin key (or open in dev mode).
async fn admin_auth(State(state): State<AppState>, req: Request, next: Next) -> Result<Response, AppError> {
    if state.admin_ok(bearer(&req)) {
        Ok(next.run(req).await)
    } else {
        Err(AppError::Unauthorized)
    }
}

/// Data-plane gate: resolve the API key to its tenant, reject suspended tenants, and stash the
/// tenant in request extensions for the handlers.
async fn tenant_auth(State(state): State<AppState>, mut req: Request, next: Next) -> Result<Response, AppError> {
    let key = bearer(&req).ok_or(AppError::Unauthorized)?;
    let tenant = state.resolve(key).await.ok_or(AppError::Unauthorized)?;
    if tenant.meta.read().await.suspended {
        return Err(AppError::Forbidden("tenant is suspended".into()));
    }
    req.extensions_mut().insert(tenant);
    Ok(next.run(req).await)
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

async fn get_tenant(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<TenantView>, AppError> {
    Ok(Json(state.get_view(&id).await?))
}

async fn delete_tenant(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, AppError> {
    state.delete_tenant(&id).await?;
    Ok(Json(serde_json::json!({ "deleted": true })))
}

async fn add_key(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, AppError> {
    let key = state.add_key(&id).await?;
    Ok(Json(serde_json::json!({ "key": key })))
}

async fn suspend(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, AppError> {
    state.set_suspended(&id, true).await?;
    Ok(Json(serde_json::json!({ "suspended": true })))
}

async fn activate(State(state): State<AppState>, Path(id): Path<String>) -> Result<Json<serde_json::Value>, AppError> {
    state.set_suspended(&id, false).await?;
    Ok(Json(serde_json::json!({ "suspended": false })))
}

// --- Data plane (tenant-scoped) ------------------------------------------------------------

async fn create_table(
    Extension(tenant): Extension<Arc<Tenant>>,
    Json(body): Json<CreateTableRequest>,
) -> Result<Json<CreateTableResponse>, AppError> {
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
    Extension(tenant): Extension<Arc<Tenant>>,
    Path(table): Path<String>,
    Json(body): Json<RowRequest>,
) -> Result<Json<InsertResponse>, AppError> {
    reject_embed(&body)?;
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
    Extension(tenant): Extension<Arc<Tenant>>,
    Path((table, id)): Path<(String, u64)>,
    Json(body): Json<RowRequest>,
) -> Result<Json<MutateResponse>, AppError> {
    reject_embed(&body)?;
    let vals = value_pairs(body);
    let refs: Vec<(&str, Value)> = vals.iter().map(|(n, v)| (n.as_str(), v.clone())).collect();
    let mut db = tenant.db.write().await;
    let applied = db.update(&table, id, &refs)?;
    Ok(Json(MutateResponse { applied }))
}

async fn delete_row(
    Extension(tenant): Extension<Arc<Tenant>>,
    Path((table, id)): Path<(String, u64)>,
) -> Result<Json<MutateResponse>, AppError> {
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
    Extension(tenant): Extension<Arc<Tenant>>,
    Path(table): Path<String>,
    Json(body): Json<QueryRequest>,
) -> Result<Json<QueryResponse>, AppError> {
    reject_semantic(&body)?;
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
    Extension(tenant): Extension<Arc<Tenant>>,
    Path(table): Path<String>,
    Json(body): Json<QueryRequest>,
) -> Result<Json<ExplainResponse>, AppError> {
    reject_semantic(&body)?;
    let q = body.to_hybrid().map_err(AppError::BadRequest)?;
    let db = tenant.db.read().await;
    Ok(Json(ExplainResponse { plan: db.explain(&table, &q)? }))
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

async fn flush(Extension(tenant): Extension<Arc<Tenant>>) -> Result<Json<serde_json::Value>, AppError> {
    tenant.db.write().await.flush()?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

async fn compact(Extension(tenant): Extension<Arc<Tenant>>) -> Result<Json<serde_json::Value>, AppError> {
    tenant.db.write().await.compact()?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

/// Owned `(name, Value)` pairs from a row request.
fn value_pairs(body: RowRequest) -> Vec<(String, Value)> {
    body.values.into_iter().map(|(name, v)| (name, v.into())).collect()
}

/// NL/embedding aren't wired per-tenant in the cloud plane yet — reject `embed`/`semantic`
/// loudly instead of silently no-opping (they'd otherwise become a null value / ignored clause).
fn reject_embed(body: &RowRequest) -> Result<(), AppError> {
    if body.values.values().any(|v| matches!(v, ApiValue::Embed(_))) {
        return Err(AppError::Unavailable(
            "server-side embedding is not enabled on this deployment; send a vector value".into(),
        ));
    }
    Ok(())
}

fn reject_semantic(body: &QueryRequest) -> Result<(), AppError> {
    if body.semantic.is_some() {
        return Err(AppError::Unavailable(
            "semantic (server-side embedding) is not enabled on this deployment; use a vector clause".into(),
        ));
    }
    Ok(())
}

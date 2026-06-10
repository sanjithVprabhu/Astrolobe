//! Multi-tenant control-plane tests: admin auth, tenant isolation, quotas, and restart
//! persistence — driven in-process via `tower::oneshot`.

use axum::body::Body;
use axum::http::{Request, StatusCode};
use axum::Router;
use http_body_util::BodyExt;
use ll_cloud::control::ControlPlane;
use ll_cloud::router;
use ll_server::embed::Embedder;
use ll_server::nl::{BoxFuture, LlmClient};
use serde_json::{json, Value};
use std::sync::Arc;
use tower::ServiceExt;

/// Deterministic embedder: every text → a fixed 2-d vector.
struct MockEmbedder(Vec<f32>);
impl Embedder for MockEmbedder {
    fn embed<'a>(&'a self, texts: Vec<String>) -> BoxFuture<'a, Result<Vec<Vec<f32>>, String>> {
        let v = self.0.clone();
        Box::pin(async move { Ok(texts.iter().map(|_| v.clone()).collect()) })
    }
}

/// Canned LLM: always returns the same compiled structured query.
struct MockLlm(Value);
impl LlmClient for MockLlm {
    fn translate<'a>(&'a self, _s: String, _u: String, _sc: Value) -> BoxFuture<'a, Result<Value, String>> {
        let v = self.0.clone();
        Box::pin(async move { Ok(v) })
    }
}

/// A cloud app with provider-level mock NL + embedding wired in.
fn app_ai(dir: &std::path::Path, admin: Option<&str>) -> Router {
    let cp = ControlPlane::open(dir, admin.map(|s| s.to_string()))
        .unwrap()
        .with_embedder(Arc::new(MockEmbedder(vec![1.0, 0.0])))
        .with_llm(Arc::new(MockLlm(json!({"k": 5, "semantic": {"col": "v", "text": "anything"}}))));
    router(Arc::new(cp))
}

fn root(tag: &str) -> std::path::PathBuf {
    let d = std::env::temp_dir().join(format!("ll_cloud_{tag}_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    d
}

fn app(dir: &std::path::Path, admin: Option<&str>) -> Router {
    let cp = ControlPlane::open(dir, admin.map(|s| s.to_string())).unwrap();
    router(Arc::new(cp))
}

async fn call(app: &Router, method: &str, uri: &str, key: Option<&str>, body: Option<Value>) -> (StatusCode, Value) {
    let mut req = Request::builder().method(method).uri(uri);
    if let Some(k) = key {
        req = req.header("authorization", format!("Bearer {k}"));
    }
    let req = match body {
        Some(b) => req
            .header("content-type", "application/json")
            .body(Body::from(serde_json::to_vec(&b).unwrap()))
            .unwrap(),
        None => req.body(Body::empty()).unwrap(),
    };
    let resp = app.clone().oneshot(req).await.unwrap();
    let status = resp.status();
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    (status, serde_json::from_slice(&bytes).unwrap_or(Value::Null))
}

/// Provision a tenant via the admin plane and return its first API key.
async fn provision(app: &Router, admin: Option<&str>, id: &str, quota: Value) -> String {
    let (s, b) = call(app, "POST", "/v1/tenants", admin, Some(json!({"id": id, "quota": quota}))).await;
    assert_eq!(s, StatusCode::OK, "provision {id}: {b}");
    b["key"].as_str().unwrap().to_string()
}

#[tokio::test]
async fn control_plane_requires_the_admin_key() {
    let dir = root("admin");
    let app = app(&dir, Some("admin-secret"));

    let (s, _) = call(&app, "POST", "/v1/tenants", None, Some(json!({"id":"acme"}))).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED, "no admin key should be rejected");

    let (s, _) = call(&app, "POST", "/v1/tenants", Some("wrong"), Some(json!({"id":"acme"}))).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);

    let (s, _) = call(&app, "POST", "/v1/tenants", Some("admin-secret"), Some(json!({"id":"acme"}))).await;
    assert_eq!(s, StatusCode::OK);
}

#[tokio::test]
async fn tenants_are_isolated_by_key() {
    let dir = root("iso");
    let app = app(&dir, Some("adm"));
    let ka = provision(&app, Some("adm"), "alpha", json!({})).await;
    let kb = provision(&app, Some("adm"), "bravo", json!({})).await;

    // Tenant A creates a table and inserts a row. (A vector anchor is used to probe results —
    // the executor ranks via an anchor, not filter-only scans.)
    call(&app, "POST", "/v1/tables", Some(&ka), Some(json!({"name":"docs","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;
    call(&app, "POST", "/v1/tables/docs/rows", Some(&ka), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await;

    // Tenant B has no such table — its key sees a completely separate database.
    let (s, _) = call(&app, "POST", "/v1/tables/docs/query", Some(&kb), Some(json!({"k":5,"vector":{"col":"v","query":[1.0,0.0]}}))).await;
    assert_eq!(s, StatusCode::NOT_FOUND, "tenant B must not see tenant A's table");

    // Tenant A does see it.
    let (s, b) = call(&app, "POST", "/v1/tables/docs/query", Some(&ka), Some(json!({"k":5,"vector":{"col":"v","query":[1.0,0.0]}}))).await;
    assert_eq!(s, StatusCode::OK, "{b}");
    assert_eq!(b["results"].as_array().unwrap().len(), 1);

    // A bogus key resolves to no tenant.
    let (s, _) = call(&app, "POST", "/v1/tables/docs/query", Some("llk_bogus"), Some(json!({"k":1}))).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn keys_are_hashed_at_rest() {
    let dir = root("hash");
    let app = app(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "acme", json!({})).await;

    // The plaintext key must never touch disk; only its hash is persisted.
    let raw = std::fs::read_to_string(dir.join("tenants.json")).unwrap();
    assert!(!raw.contains(&k), "plaintext key leaked into the registry: {raw}");
    assert!(raw.contains(&ll_cloud::control::hash_key(&k)), "registry should store the key hash: {raw}");

    // The key still authenticates (resolved by hashing the presented key).
    let (s, _) = call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"n","kind":"i64"}]}))).await;
    assert_eq!(s, StatusCode::OK);

    // The admin view exposes a count + fingerprints, never the key itself.
    let (_s, b) = call(&app, "GET", "/v1/tenants/acme", Some("adm"), None).await;
    assert_eq!(b["key_count"], 1);
    assert!(!b.to_string().contains(&k), "view leaked the plaintext key");
}

#[tokio::test]
async fn quotas_are_enforced() {
    let dir = root("quota");
    let app = app(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "small", json!({"max_tables": 1, "max_rows": 2})).await;

    // One table allowed, the second rejected.
    let (s, _) = call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t1","columns":[{"name":"n","kind":"i64"}]}))).await;
    assert_eq!(s, StatusCode::OK);
    let (s, _) = call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t2","columns":[{"name":"n","kind":"i64"}]}))).await;
    assert_eq!(s, StatusCode::FORBIDDEN, "table quota should block the 2nd table");

    // Two rows allowed, the third rejected.
    for _ in 0..2 {
        let (s, _) = call(&app, "POST", "/v1/tables/t1/rows", Some(&k), Some(json!({"values":{"n":{"type":"i64","value":1}}}))).await;
        assert_eq!(s, StatusCode::OK);
    }
    let (s, _) = call(&app, "POST", "/v1/tables/t1/rows", Some(&k), Some(json!({"values":{"n":{"type":"i64","value":1}}}))).await;
    assert_eq!(s, StatusCode::FORBIDDEN, "row quota should block the 3rd row");
}

#[tokio::test]
async fn suspend_blocks_then_activate_restores() {
    let dir = root("suspend");
    let app = app(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "acme", json!({})).await;
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"n","kind":"i64"}]}))).await;

    call(&app, "POST", "/v1/tenants/acme/suspend", Some("adm"), None).await;
    let (s, _) = call(&app, "POST", "/v1/tables/t/rows", Some(&k), Some(json!({"values":{"n":{"type":"i64","value":1}}}))).await;
    assert_eq!(s, StatusCode::FORBIDDEN, "suspended tenant must be blocked");

    call(&app, "POST", "/v1/tenants/acme/activate", Some("adm"), None).await;
    let (s, _) = call(&app, "POST", "/v1/tables/t/rows", Some(&k), Some(json!({"values":{"n":{"type":"i64","value":1}}}))).await;
    assert_eq!(s, StatusCode::OK, "reactivated tenant should work again");
}

#[tokio::test]
async fn registry_and_data_survive_restart() {
    let dir = root("restart");
    let k = {
        let app = app(&dir, Some("adm"));
        let k = provision(&app, Some("adm"), "acme", json!({})).await;
        call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;
        call(&app, "POST", "/v1/tables/t/rows", Some(&k), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await;
        k
    };

    // Reopen the control plane from disk: the key still resolves, and the data is there.
    let app2 = app(&dir, Some("adm"));
    let (s, b) = call(&app2, "POST", "/v1/tables/t/query", Some(&k), Some(json!({"k":5,"vector":{"col":"v","query":[1.0,0.0]}}))).await;
    assert_eq!(s, StatusCode::OK, "{b}");
    assert_eq!(b["results"].as_array().unwrap().len(), 1, "row should survive restart: {b}");

    // And the row count was recomputed at boot (quota baseline).
    let (s, b) = call(&app2, "GET", "/v1/tenants/acme", Some("adm"), None).await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(b["rows"], 1, "boot row-count recompute: {b}");
}

#[tokio::test]
async fn per_tenant_semantic_and_embed_work() {
    let dir = root("ai");
    let app = app_ai(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "acme", json!({})).await;

    // Table with a 2-d vector column (matches the mock embedder's output).
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"docs","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;
    // embed-on-insert: send text, server embeds it to [1,0].
    let (s, b) = call(&app, "POST", "/v1/tables/docs/rows", Some(&k), Some(json!({"values":{"v":{"type":"embed","value":"hello"}}}))).await;
    assert_eq!(s, StatusCode::OK, "embed-insert: {b}");
    let near = b["row_id"].as_u64().unwrap();
    call(&app, "POST", "/v1/tables/docs/rows", Some(&k), Some(json!({"values":{"v":{"type":"vector","value":[10.0,0.0]}}}))).await;

    // semantic query: embedder maps text -> [1,0], so the embedded row ranks first.
    let (s, b) = call(&app, "POST", "/v1/tables/docs/query", Some(&k), Some(json!({"k":1,"semantic":{"col":"v","text":"whatever"}}))).await;
    assert_eq!(s, StatusCode::OK, "semantic: {b}");
    assert_eq!(b["results"][0]["row_id"].as_u64().unwrap(), near);

    // NL query: the mock model emits a semantic clause; the server embeds + runs it.
    let (s, b) = call(&app, "POST", "/v1/tables/docs/nl", Some(&k), Some(json!({"query":"things like hello"}))).await;
    assert_eq!(s, StatusCode::OK, "nl: {b}");
    assert!(b["compiled"]["semantic"].is_object(), "nl compiled: {b}");
    assert_eq!(b["results"][0]["row_id"].as_u64().unwrap(), near);
}

#[tokio::test]
async fn semantic_is_503_without_a_configured_embedder() {
    let dir = root("noai");
    let app = app(&dir, Some("adm")); // no embedder/llm
    let k = provision(&app, Some("adm"), "acme", json!({})).await;
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"d","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;
    let (s, _) = call(&app, "POST", "/v1/tables/d/query", Some(&k), Some(json!({"k":1,"semantic":{"col":"v","text":"x"}}))).await;
    assert_eq!(s, StatusCode::SERVICE_UNAVAILABLE);
    let (s, _) = call(&app, "POST", "/v1/tables/d/nl", Some(&k), Some(json!({"query":"x"}))).await;
    assert_eq!(s, StatusCode::SERVICE_UNAVAILABLE);
}

#[tokio::test]
async fn rbac_roles_are_enforced() {
    let dir = root("rbac");
    let app = app(&dir, Some("adm"));
    let admin_key = provision(&app, Some("adm"), "acme", json!({})).await; // bootstrap key = Admin

    // Issue read-only and write keys via the control plane.
    let (_s, b) = call(&app, "POST", "/v1/tenants/acme/keys", Some("adm"), Some(json!({"role":"read"}))).await;
    let read_key = b["key"].as_str().unwrap().to_string();
    assert_eq!(b["role"], "read");
    let (_s, b) = call(&app, "POST", "/v1/tenants/acme/keys", Some("adm"), Some(json!({"role":"write"}))).await;
    let write_key = b["key"].as_str().unwrap().to_string();

    call(&app, "POST", "/v1/tables", Some(&admin_key), Some(json!({"name":"t","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;

    // Read key: may query, may not insert.
    let (s, _) = call(&app, "POST", "/v1/tables/t/rows", Some(&read_key), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await;
    assert_eq!(s, StatusCode::FORBIDDEN, "read key must not insert");

    // Write key: may insert, may not run maintenance.
    let (s, _) = call(&app, "POST", "/v1/tables/t/rows", Some(&write_key), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await;
    assert_eq!(s, StatusCode::OK, "write key should insert");
    let (s, _) = call(&app, "POST", "/v1/maintenance/flush", Some(&write_key), None).await;
    assert_eq!(s, StatusCode::FORBIDDEN, "write key must not flush");

    // Read key can query; admin can flush.
    let (s, _) = call(&app, "POST", "/v1/tables/t/query", Some(&read_key), Some(json!({"k":1,"vector":{"col":"v","query":[1.0,0.0]}}))).await;
    assert_eq!(s, StatusCode::OK, "read key should query");
    let (s, _) = call(&app, "POST", "/v1/maintenance/flush", Some(&admin_key), None).await;
    assert_eq!(s, StatusCode::OK, "admin key should flush");
}

#[tokio::test]
async fn rate_limit_returns_429_and_meters_requests() {
    let dir = root("rate");
    let app = app(&dir, Some("adm"));
    // burst=2, refill 1/s: the first two requests pass, the third (within microseconds) is
    // throttled before refill matters.
    let k = provision(&app, Some("adm"), "acme", json!({"rate_per_sec": 1, "burst": 2})).await;

    let (s1, _) = call(&app, "GET", "/v1/tables/nope/schema", Some(&k), None).await;
    let (s2, _) = call(&app, "GET", "/v1/tables/nope/schema", Some(&k), None).await;
    let (s3, _) = call(&app, "GET", "/v1/tables/nope/schema", Some(&k), None).await;
    assert_eq!(s1, StatusCode::NOT_FOUND); // allowed; table just doesn't exist
    assert_eq!(s2, StatusCode::NOT_FOUND);
    assert_eq!(s3, StatusCode::TOO_MANY_REQUESTS, "3rd request should be rate-limited");

    // Metering: only the two admitted requests are counted (throttled ones aren't).
    let (_s, b) = call(&app, "GET", "/v1/tenants/acme", Some("adm"), None).await;
    assert_eq!(b["requests"], 2, "request meter: {b}");
}

#[tokio::test]
async fn audit_log_records_mutations_not_reads() {
    let dir = root("audit");
    let app = app(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "acme", json!({})).await; // control: create tenant
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"v","kind":"vector","dim":2}]}))).await; // data: create table
    call(&app, "POST", "/v1/tables/t/rows", Some(&k), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await; // data: insert
    // A read — must NOT be audited.
    call(&app, "POST", "/v1/tables/t/query", Some(&k), Some(json!({"k":1,"vector":{"col":"v","query":[1.0,0.0]}}))).await;

    let (s, b) = call(&app, "GET", "/v1/audit", Some("adm"), None).await;
    assert_eq!(s, StatusCode::OK);
    let entries = b.as_array().unwrap();
    let paths: Vec<&str> = entries.iter().map(|e| e["path"].as_str().unwrap()).collect();
    assert!(paths.contains(&"/v1/tenants"), "tenant creation should be audited: {b}");
    assert!(paths.contains(&"/v1/tables"), "create table should be audited: {b}");
    assert!(paths.iter().any(|p| p.ends_with("/rows")), "insert should be audited: {b}");
    assert!(!paths.iter().any(|p| p.ends_with("/query")), "reads must NOT be audited: {b}");

    // The data-plane entry records the tenant and a key fingerprint (never the key).
    let insert = entries.iter().find(|e| e["path"].as_str().unwrap().ends_with("/rows")).unwrap();
    assert_eq!(insert["tenant"], "acme");
    assert_eq!(insert["plane"], "data");
    assert!(!b.to_string().contains(&k), "audit log must not contain the plaintext key");

    // The log is also persisted to disk (append-only).
    assert!(dir.join("audit.log").exists());
}

#[tokio::test]
async fn metrics_endpoint_exposes_prometheus_text() {
    let dir = root("metrics");
    let app = app(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "acme", json!({})).await;
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;
    call(&app, "POST", "/v1/tables/t/rows", Some(&k), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await;

    // /metrics is admin-authed.
    let (s, _) = call(&app, "GET", "/metrics", None, None).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);

    // Fetch the raw text body (not JSON).
    let req = Request::builder()
        .method("GET")
        .uri("/metrics")
        .header("authorization", "Bearer adm")
        .body(Body::empty())
        .unwrap();
    let resp = app.clone().oneshot(req).await.unwrap();
    assert_eq!(resp.status(), StatusCode::OK);
    let body = String::from_utf8(resp.into_body().collect().await.unwrap().to_bytes().to_vec()).unwrap();

    assert!(body.contains("llcloud_tenants_total 1"), "metrics: {body}");
    assert!(body.contains("llcloud_tenant_requests_total{tenant=\"acme\"}"), "metrics: {body}");
    assert!(body.contains("llcloud_tenant_rows{tenant=\"acme\"} 1"), "metrics: {body}");
    assert!(body.contains("llcloud_tenant_tables{tenant=\"acme\"} 1"), "metrics: {body}");
}

#[tokio::test]
async fn backup_then_restore_recovers_data() {
    let dir = root("backup");
    let app = app(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "acme", json!({})).await;
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;
    let (_s, b) = call(&app, "POST", "/v1/tables/t/rows", Some(&k), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await;
    let id = b["row_id"].as_u64().unwrap();

    // Snapshot the tenant (admin).
    let (s, b) = call(&app, "POST", "/v1/tenants/acme/backups", Some("adm"), None).await;
    assert_eq!(s, StatusCode::OK, "backup: {b}");
    let name = b["name"].as_str().unwrap().to_string();
    assert!(name.ends_with(".tar.gz"));

    // Mutate after the backup: delete the row.
    assert!(call(&app, "DELETE", &format!("/v1/tables/t/rows/{id}"), Some(&k), None).await.1["applied"].as_bool().unwrap());
    let (_s, b) = call(&app, "POST", "/v1/tables/t/query", Some(&k), Some(json!({"k":5,"vector":{"col":"v","query":[1.0,0.0]}}))).await;
    assert_eq!(b["results"].as_array().unwrap().len(), 0, "row should be gone after delete");

    // List shows the backup.
    let (_s, b) = call(&app, "GET", "/v1/tenants/acme/backups", Some("adm"), None).await;
    assert_eq!(b.as_array().unwrap().len(), 1, "backup should be listed: {b}");

    // Restore brings the row back.
    let (s, b) = call(&app, "POST", "/v1/tenants/acme/restore", Some("adm"), Some(json!({"name": name}))).await;
    assert_eq!(s, StatusCode::OK, "restore: {b}");
    let (_s, b) = call(&app, "POST", "/v1/tables/t/query", Some(&k), Some(json!({"k":5,"vector":{"col":"v","query":[1.0,0.0]}}))).await;
    assert_eq!(b["results"].as_array().unwrap().len(), 1, "row should be restored: {b}");
    assert_eq!(b["results"][0]["row_id"].as_u64().unwrap(), id);

    // A restore with a traversal name is rejected.
    let (s, _) = call(&app, "POST", "/v1/tenants/acme/restore", Some("adm"), Some(json!({"name":"../../etc"}))).await;
    assert_eq!(s, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn encrypted_backup_round_trips_and_is_opaque_on_disk() {
    let dir = root("encbk");
    let cp = ControlPlane::open(&dir, Some("adm".to_string())).unwrap().with_backup_key([9u8; 32]);
    let app = router(Arc::new(cp));
    let k = provision(&app, Some("adm"), "acme", json!({})).await;
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"v","kind":"vector","dim":2}]}))).await;
    let (_s, b) = call(&app, "POST", "/v1/tables/t/rows", Some(&k), Some(json!({"values":{"v":{"type":"vector","value":[1.0,0.0]}}}))).await;
    let id = b["row_id"].as_u64().unwrap();

    // Backup: name carries the .enc suffix and the file is NOT a plaintext gzip on disk.
    let (s, b) = call(&app, "POST", "/v1/tenants/acme/backups", Some("adm"), None).await;
    assert_eq!(s, StatusCode::OK, "backup: {b}");
    let name = b["name"].as_str().unwrap().to_string();
    assert!(name.ends_with(".tar.gz.enc"), "encrypted backups carry .enc: {name}");
    let bytes = std::fs::read(dir.join("backups").join("acme").join(&name)).unwrap();
    assert!(!(bytes[0] == 0x1f && bytes[1] == 0x8b), "sealed backup must not be a raw gzip on disk");

    // Round-trip: delete then restore with the configured key.
    call(&app, "DELETE", &format!("/v1/tables/t/rows/{id}"), Some(&k), None).await;
    let (s, b) = call(&app, "POST", "/v1/tenants/acme/restore", Some("adm"), Some(json!({"name": name}))).await;
    assert_eq!(s, StatusCode::OK, "restore: {b}");
    let (_s, b) = call(&app, "POST", "/v1/tables/t/query", Some(&k), Some(json!({"k":5,"vector":{"col":"v","query":[1.0,0.0]}}))).await;
    assert_eq!(b["results"].as_array().unwrap().len(), 1, "row restored from encrypted backup: {b}");
}

#[tokio::test]
async fn delete_tenant_revokes_its_key() {
    let dir = root("del");
    let app = app(&dir, Some("adm"));
    let k = provision(&app, Some("adm"), "acme", json!({})).await;
    call(&app, "POST", "/v1/tables", Some(&k), Some(json!({"name":"t","columns":[{"name":"n","kind":"i64"}]}))).await;

    let (s, _) = call(&app, "DELETE", "/v1/tenants/acme", Some("adm"), None).await;
    assert_eq!(s, StatusCode::OK);
    // The key no longer resolves to any tenant.
    let (s, _) = call(&app, "GET", "/v1/tables/t/schema", Some(&k), None).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
}

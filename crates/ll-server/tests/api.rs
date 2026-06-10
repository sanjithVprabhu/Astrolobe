//! HTTP-level integration tests, driving the router in-process via `tower::oneshot` (no real
//! socket). Exercises auth, the table/row lifecycle, and a hybrid query end to end.

use axum::body::Body;
use axum::http::{Request, StatusCode};
use axum::Router;
use http_body_util::BodyExt;
use ll_query::Database;
use ll_server::{router, AppState};
use serde_json::{json, Value};
use tower::ServiceExt;

fn app_with_keys(tag: &str, keys: Vec<String>) -> Router {
    let dir = std::env::temp_dir().join(format!("ll_api_{tag}_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let db = Database::create(&dir).unwrap();
    router(AppState::new(db, keys))
}

/// Issue one request and return `(status, json_body)`.
async fn call(
    app: &Router,
    method: &str,
    uri: &str,
    key: Option<&str>,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut req = Request::builder().method(method).uri(uri);
    if let Some(k) = key {
        req = req.header("authorization", format!("Bearer {k}"));
    }
    let req = if let Some(b) = body {
        req.header("content-type", "application/json")
            .body(Body::from(serde_json::to_vec(&b).unwrap()))
            .unwrap()
    } else {
        req.body(Body::empty()).unwrap()
    };
    let resp = app.clone().oneshot(req).await.unwrap();
    let status = resp.status();
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    let v = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
    (status, v)
}

#[tokio::test]
async fn health_is_open_but_api_requires_a_key() {
    let app = app_with_keys("auth", vec!["secret".into()]);

    let (status, body) = call(&app, "GET", "/v1/health", None, None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["status"], "ok");

    // No key → 401 on the API surface.
    let (status, _) = call(&app, "POST", "/v1/tables", None, Some(json!({"name":"t","columns":[]}))).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    // Wrong key → 401.
    let (status, _) = call(
        &app,
        "POST",
        "/v1/tables",
        Some("nope"),
        Some(json!({"name":"t","columns":[]})),
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn table_row_lifecycle_and_hybrid_query() {
    let app = app_with_keys("life", vec![]); // open mode
    let k = None;

    // Create a table with all four modalities represented.
    let (status, body) = call(
        &app,
        "POST",
        "/v1/tables",
        k,
        Some(json!({"name":"docs","columns":[
            {"name":"embedding","kind":"vector","dim":2},
            {"name":"body","kind":"text"},
            {"name":"year","kind":"i64"}
        ]})),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "create_table: {body}");

    // Two rows: one matches a 'diffusion' + recent filter, one does not.
    let (s1, b1) = call(
        &app,
        "POST",
        "/v1/tables/docs/rows",
        k,
        Some(json!({"values":{
            "embedding":{"type":"vector","value":[0.0,0.0]},
            "body":{"type":"utf8","value":"alpha diffusion model"},
            "year":{"type":"i64","value":2021}
        }})),
    )
    .await;
    assert_eq!(s1, StatusCode::OK);
    let id1 = b1["row_id"].as_u64().unwrap();

    let (_s2, _b2) = call(
        &app,
        "POST",
        "/v1/tables/docs/rows",
        k,
        Some(json!({"values":{
            "embedding":{"type":"vector","value":[10.0,0.0]},
            "body":{"type":"utf8","value":"beta survey"},
            "year":{"type":"i64","value":2015}
        }})),
    )
    .await;

    // Hybrid query: vector + text + scalar filter. Only row 1 qualifies.
    let (status, body) = call(
        &app,
        "POST",
        "/v1/tables/docs/query",
        k,
        Some(json!({
            "k":5,
            "vector":{"col":"embedding","query":[0.0,0.0]},
            "text":{"col":"body","query":"diffusion"},
            "filters":[{"col":"year","op":"ge","value":{"type":"i64","value":2019}}]
        })),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "query: {body}");
    let results = body["results"].as_array().unwrap();
    assert_eq!(results.len(), 1, "expected only the qualifying row: {body}");
    assert_eq!(results[0]["row_id"].as_u64().unwrap(), id1);

    // Delete it; a second delete reports applied=false.
    let (_s, b) = call(&app, "DELETE", &format!("/v1/tables/docs/rows/{id1}"), k, None).await;
    assert_eq!(b["applied"], true);
    let (_s, b) = call(&app, "DELETE", &format!("/v1/tables/docs/rows/{id1}"), k, None).await;
    assert_eq!(b["applied"], false);
}

#[tokio::test]
async fn unknown_table_is_404_and_bad_kind_is_400() {
    let app = app_with_keys("errs", vec![]);
    let k = None;

    let (status, _) = call(
        &app,
        "POST",
        "/v1/tables/ghost/query",
        k,
        Some(json!({"k":1,"vector":{"col":"v","query":[0.0]}})),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);

    let (status, _) = call(
        &app,
        "POST",
        "/v1/tables",
        k,
        Some(json!({"name":"t","columns":[{"name":"v","kind":"vector"}]})), // missing dim
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
}

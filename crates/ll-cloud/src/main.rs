//! The `ll-cloud` binary: a multi-tenant managed server.
//!
//! Environment:
//! - `LL_CLOUD_DIR`  — root directory holding the tenant registry and per-tenant data
//!   (default `./llcloud`, created if absent).
//! - `LL_BIND`       — listen address (default `127.0.0.1:8080`).
//! - `LL_ADMIN_KEY`  — bearer key for the control plane (`/v1/tenants…`). If unset, the
//!   control plane runs **open** (no auth) and logs a warning — dev only.

use std::net::SocketAddr;
use std::sync::Arc;

use ll_cloud::control::ControlPlane;
use ll_cloud::router;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let dir = std::env::var("LL_CLOUD_DIR").unwrap_or_else(|_| "./llcloud".to_string());
    let bind = std::env::var("LL_BIND").unwrap_or_else(|_| "127.0.0.1:8080".to_string());
    let admin_key = std::env::var("LL_ADMIN_KEY").ok().filter(|k| !k.is_empty());

    let control = ControlPlane::open(&dir, admin_key)?;
    if control.admin_open() {
        eprintln!(
            "WARNING: LL_ADMIN_KEY is unset — the control plane is OPEN (anyone can create/delete \
             tenants). Set LL_ADMIN_KEY before exposing this server."
        );
    }
    let state = Arc::new(control);

    let addr: SocketAddr = bind.parse()?;
    let listener = tokio::net::TcpListener::bind(addr).await?;
    eprintln!("ll-cloud listening on http://{addr}  (root: {dir})");

    axum::serve(listener, router(state))
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    eprintln!("\nll-cloud shutting down");
}

//! The `ll-server` binary: opens (or creates) a single-node database and serves it over HTTP.
//!
//! Configuration is via environment variables:
//!
//! - `LL_DATA_DIR`  — database directory (default `./lldata`, created if absent).
//! - `LL_BIND`      — listen address (default `127.0.0.1:8080`).
//! - `LL_API_KEYS`  — comma-separated bearer keys. If unset/empty the server runs in **open
//!   mode** (no auth) and logs a warning — fine for local dev, never for production.

use std::net::SocketAddr;

use ll_query::Database;
use ll_server::{router, AppState};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let data_dir = std::env::var("LL_DATA_DIR").unwrap_or_else(|_| "./lldata".to_string());
    let bind = std::env::var("LL_BIND").unwrap_or_else(|_| "127.0.0.1:8080".to_string());
    let api_keys: Vec<String> = std::env::var("LL_API_KEYS")
        .unwrap_or_default()
        .split(',')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();

    std::fs::create_dir_all(&data_dir)?;
    let db = Database::open(&data_dir)?;
    let state = AppState::new(db, api_keys);

    if state.is_open() {
        eprintln!(
            "WARNING: LL_API_KEYS is unset — running in OPEN MODE with no authentication. \
             Set LL_API_KEYS=key1,key2 before exposing this server."
        );
    }

    let addr: SocketAddr = bind.parse()?;
    let listener = tokio::net::TcpListener::bind(addr).await?;
    eprintln!("ll-server listening on http://{addr}  (data dir: {data_dir})");

    axum::serve(listener, router(state))
        .with_graceful_shutdown(shutdown_signal())
        .await?;
    Ok(())
}

/// Resolve when the process receives Ctrl-C, so in-flight requests can finish before exit.
async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    eprintln!("\nll-server shutting down");
}

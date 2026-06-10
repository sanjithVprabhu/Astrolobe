//! The `ll-cloud` binary: a multi-tenant managed server.
//!
//! Environment:
//! - `LL_CLOUD_DIR`  — root directory holding the tenant registry and per-tenant data
//!   (default `./llcloud`, created if absent).
//! - `LL_BIND`       — listen address (default `127.0.0.1:8080`).
//! - `LL_ADMIN_KEY`  — bearer key for the control plane (`/v1/tenants…`). If unset, the
//!   control plane runs **open** (no auth) and logs a warning — dev only.
//! - `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` — provider LLM for `/nl` (shared across tenants).
//! - `LL_EMBED_KEY` / `LL_EMBED_URL` / `LL_EMBED_MODEL` — provider embedder for `semantic` /
//!   `embed` (shared across tenants; the operator's credentials, billed via usage).
//! - `LL_ACCESS_LOG` — if set, emit a structured JSON access-log line per request to stderr.
//! - `LL_BACKUP_KEY` — 64-char hex (32-byte) key; when set, backups are sealed with AES-256-GCM
//!   (customer-managed encryption / BYOK).

use std::net::SocketAddr;
use std::sync::Arc;

use ll_cloud::control::ControlPlane;
use ll_cloud::router;
use ll_server::embed::HttpEmbedder;
use ll_server::nl::AnthropicClient;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let dir = std::env::var("LL_CLOUD_DIR").unwrap_or_else(|_| "./llcloud".to_string());
    let bind = std::env::var("LL_BIND").unwrap_or_else(|_| "127.0.0.1:8080".to_string());
    let admin_key = std::env::var("LL_ADMIN_KEY").ok().filter(|k| !k.is_empty());

    let mut control = ControlPlane::open(&dir, admin_key)?
        .with_access_log(std::env::var("LL_ACCESS_LOG").is_ok());

    // Customer-managed backup encryption (BYOK).
    let mut backup_encrypted = false;
    if let Ok(hex) = std::env::var("LL_BACKUP_KEY") {
        if !hex.is_empty() {
            let key = ll_cloud::crypto::parse_key(&hex)
                .ok_or("LL_BACKUP_KEY must be 64 hex chars (32 bytes)")?;
            control = control.with_backup_key(key);
            backup_encrypted = true;
        }
    }

    if control.admin_open() {
        eprintln!(
            "WARNING: LL_ADMIN_KEY is unset — the control plane is OPEN (anyone can create/delete \
             tenants). Set LL_ADMIN_KEY before exposing this server."
        );
    }

    // Provider-level NL/embedding, shared across tenants.
    let nl_on = match std::env::var("ANTHROPIC_API_KEY") {
        Ok(k) if !k.is_empty() => {
            control = control.with_llm(Arc::new(AnthropicClient::new(k, std::env::var("ANTHROPIC_MODEL").ok())));
            true
        }
        _ => false,
    };
    let embed_on = match std::env::var("LL_EMBED_KEY") {
        Ok(k) if !k.is_empty() => {
            let url = std::env::var("LL_EMBED_URL").unwrap_or_else(|_| "https://api.voyageai.com/v1/embeddings".to_string());
            let model = std::env::var("LL_EMBED_MODEL").unwrap_or_else(|_| "voyage-3-lite".to_string());
            control = control.with_embedder(Arc::new(HttpEmbedder::new(url, k, model)));
            true
        }
        _ => false,
    };
    eprintln!("per-tenant /nl: {}", if nl_on { "enabled" } else { "disabled (set ANTHROPIC_API_KEY)" });
    eprintln!("per-tenant semantic/embed: {}", if embed_on { "enabled" } else { "disabled (set LL_EMBED_KEY)" });
    eprintln!("backup encryption (BYOK): {}", if backup_encrypted { "enabled" } else { "disabled (set LL_BACKUP_KEY)" });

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

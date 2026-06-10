# Multi-stage build for ll-cloud (the managed multi-tenant control plane).
# Build from the repo root:  docker build -f deploy/Dockerfile -t ll-cloud .
FROM rust:1-bookworm AS build
WORKDIR /src
COPY . .
RUN cargo build --release -p ll-cloud

FROM debian:bookworm-slim AS runtime
# ca-certificates: outbound TLS for the provider LLM/embedding APIs (/nl, semantic).
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /src/target/release/ll-cloud /usr/local/bin/ll-cloud

# All tenant data + the registry + audit log + backups live here — mount a volume.
ENV LL_CLOUD_DIR=/data
ENV LL_BIND=0.0.0.0:8080
VOLUME ["/data"]
EXPOSE 8080

# Configure at run time:
#   docker run -p 8080:8080 -v ll-data:/data \
#     -e LL_ADMIN_KEY=...           # control-plane auth (REQUIRED in production)
#     -e ANTHROPIC_API_KEY=sk-...   # enables /nl
#     -e LL_EMBED_KEY=...           # enables semantic search + embed-on-insert
#     -e LL_ACCESS_LOG=1            # structured access logs to stderr
#     ll-cloud
ENTRYPOINT ["ll-cloud"]

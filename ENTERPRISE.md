# LL Enterprise — managed multi-tenant cloud (`ll-cloud`)

> This document lives on the `enterprise` branch. The OSS Community Edition (`main` /
> `opensource`) is the single-node engine and `ll-server`; the enterprise control plane adds
> multi-tenancy on top of the same engine.

`ll-cloud` turns LL into a **managed, multi-tenant service**. Where `ll-server` exposes one
database, `ll-cloud` hosts many: **each tenant is a fully isolated `Database` in its own
directory**, provisioned through an admin control plane and reached through per-tenant API
keys. Isolation is structural (separate databases), not a `WHERE tenant_id = …` filter — the
property enterprise buyers actually need: blast-radius containment, per-tenant backup/delete,
and no cross-tenant data path to get wrong.

## Two planes, two auth models

| Plane | Routes | Auth |
|---|---|---|
| **Control** | `/v1/tenants…` | admin bearer key (`LL_ADMIN_KEY`) |
| **Data** | `/v1/tables…`, `/v1/maintenance…` | per-tenant bearer key |
| Open | `/v1/health` | none |

A data-plane request can only ever touch the database its API key resolves to.

## Run it

```sh
LL_ADMIN_KEY=admin-secret LL_CLOUD_DIR=./llcloud cargo run --release -p ll-cloud
# listens on 127.0.0.1:8080 (override LL_BIND). Control plane is open if LL_ADMIN_KEY is unset.
```

```sh
# 1. provision a tenant (admin) — response includes its first API key (shown once)
curl -sXPOST localhost:8080/v1/tenants -H 'authorization: Bearer admin-secret' -H 'content-type: application/json' \
  -d '{"id":"acme","quota":{"max_tables":50,"max_rows":1000000}}'
# → {"id":"acme","keys":["llk_..."],"quota":{...},"suspended":false}

# 2. the tenant uses its key against the normal data API — scoped to its own database
TKEY=llk_...
curl -sXPOST localhost:8080/v1/tables -H "authorization: Bearer $TKEY" -H 'content-type: application/json' \
  -d '{"name":"docs","columns":[{"name":"v","kind":"vector","dim":2}]}'
curl -sXPOST localhost:8080/v1/tables/docs/rows -H "authorization: Bearer $TKEY" -H 'content-type: application/json' \
  -d '{"values":{"v":{"type":"vector","value":[1,0]}}}'
curl -sXPOST localhost:8080/v1/tables/docs/query -H "authorization: Bearer $TKEY" -H 'content-type: application/json' \
  -d '{"k":3,"vector":{"col":"v","query":[1,0]}}'
```

## Control-plane API (admin key)

| Method | Path | Description |
|---|---|---|
| POST | `/v1/tenants` | create a tenant `{id, quota?}` → record incl. generated key |
| GET | `/v1/tenants` | list tenants (id, keys, quota, suspended, rows, tables) |
| GET | `/v1/tenants/{id}` | one tenant's view |
| DELETE | `/v1/tenants/{id}` | deregister the tenant and revoke its keys, remove its data |
| POST | `/v1/tenants/{id}/keys` | issue an additional API key `{role?}` (read/write/admin) |
| POST | `/v1/tenants/{id}/suspend` | block the tenant's data-plane access (403) |
| POST | `/v1/tenants/{id}/activate` | re-enable a suspended tenant |
| POST | `/v1/tenants/{id}/backups` | snapshot the tenant → a `.tar.gz` backup |
| GET | `/v1/tenants/{id}/backups` | list a tenant's backups |
| POST | `/v1/tenants/{id}/restore` | restore from `{name}` (replaces current data) |
| GET | `/v1/audit?limit=N` | read the most recent audit entries |
| GET | `/metrics` | Prometheus exposition (per-tenant counters) |

## Data-plane API (tenant key)

`POST /v1/tables`, `GET /v1/tables/{t}/schema`, `POST|PATCH|DELETE /v1/tables/{t}/rows[/{id}]`,
`POST /v1/tables/{t}/query`, `POST /v1/tables/{t}/explain`, `POST /v1/tables/{t}/nl`,
`POST /v1/maintenance/flush`, `POST /v1/maintenance/compact` — identical request/response shapes
to `ll-server`.

### Natural language + semantic search (provider-level)

NL (`/nl`) and semantic search (`semantic` clause / `embed` row values) are powered by
**provider-level** LLM + embedding backends — the operator's credentials, shared across all
tenants and billed via usage — configured with `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` and
`LL_EMBED_KEY` / `LL_EMBED_URL` / `LL_EMBED_MODEL`. Each request is still scoped to the calling
tenant's database and grounded in that tenant's schema. If a backend isn't configured, the
relevant feature returns `503`.

## Quotas & rate limiting

Per-tenant `max_tables` and `max_rows` (`0` = unlimited). `max_tables` is checked exactly
against the catalog; `max_rows` is a live counter (incremented on insert, decremented on
delete) recomputed at boot. Exceeding either returns `403`.

`rate_per_sec` + `burst` drive a per-tenant **token bucket** over the data plane; exceeding it
returns `429`. (`burst` defaults to `rate_per_sec` when unset; `0` rate = unlimited.)

```sh
curl -sXPOST localhost:8080/v1/tenants -H 'authorization: Bearer admin-secret' -H 'content-type: application/json' \
  -d '{"id":"acme","quota":{"max_tables":50,"max_rows":1000000,"rate_per_sec":200,"burst":400}}'
```

## Usage metering

Each tenant accrues a `requests` counter (admitted data-plane requests), surfaced in the
tenant view alongside `rows` and `tables`. These are the per-tenant usage signals for billing;
the counters are in-memory and meant to be scraped/aggregated by an external metrics/billing
system (durable per-event metering is not the database's job).

## Persistence & isolation

- Registry: `<root>/tenants.json` (atomic write), the list of tenants, keys, quotas, state.
- Data: `<root>/tenants/<id>/` — one isolated database per tenant (own WAL, segments, manifest).
- On boot, the control plane reloads the registry, reopens every tenant database, rebuilds the
  key index, and recomputes row counts.

## Roles (RBAC)

Every API key carries a role, enforced per route (`Read < Write < Admin`):

| Role | May |
|---|---|
| `read` | query, explain, schema, nl |
| `write` | read + create table, insert, update, delete |
| `admin` | write + maintenance (flush, compact) |

A tenant's bootstrap key (from `POST /v1/tenants`) is `admin`. Issue scoped keys with
`POST /v1/tenants/{id}/keys {"role":"read"}`. An under-privileged call returns `403`.

## Audit log

Every control-plane and data-plane **mutation** is appended as a JSON line to `<root>/audit.log`
— a single global, append-only file that outlives individual tenants (so "who deleted tenant X"
survives the deletion). Each entry records `{ts_ms, plane, tenant, actor, method, path, status}`;
the data-plane actor is a key **fingerprint**, never the key. Reads aren't audited. Tail it via
`GET /v1/audit?limit=N` (admin).

## Observability

`GET /metrics` (admin) renders Prometheus text — `llcloud_tenants_total`,
`llcloud_tenant_requests_total`, `_rows`, `_tables`, `_suspended` (labelled by tenant). Point a
scraper at it with a bearer token. Set `LL_ACCESS_LOG` to emit a structured JSON access-log
line per request to stderr (`{ts_ms, plane, tenant, method, path, status, latency_ms}`).

## Backup & restore

`POST /v1/tenants/{id}/backups` flushes the tenant DB, write-locks it, and snapshots its
directory into a single gzipped tarball under `<root>/backups/{id}/<ts>.tar.gz`. `restore`
replaces the tenant's data from a named backup and reopens the database. A single tarball is
exactly what object storage wants — `aws s3 cp <backup>.tar.gz s3://…` (or a sidecar watching
the backups dir) ships it off-box, keeping the database itself dependency-free.

## Encryption & mTLS

Defense in depth, each control at its correct layer:

- **Live data at rest** — the encrypted block volume (EBS `encrypted = true` in the Terraform).
  The right layer for the database's own files; the app doesn't re-encrypt what the disk does.
- **Backups at rest** — two complementary layers: the S3 bucket uses SSE (AES256, or SSE-KMS
  with a customer CMK via `kms_key_arn`); **and** ll-cloud can seal backups *itself* with
  AES-256-GCM under a customer-held key (`LL_BACKUP_KEY`, BYOK) **before** they ever touch disk
  or object storage — so a leaked bucket (or the cloud provider) can't read them. Encrypted
  backups carry a `.tar.gz.enc` suffix; restore decrypts with the configured key.
- **mTLS** — terminated at the edge (Caddy `client_auth`), the correct layer for it: set
  `client_ca_pem` (Terraform) or use [`deploy/Caddyfile.mtls`](deploy/Caddyfile.mtls) and clients
  must present a cert signed by your CA, on top of ll-cloud's bearer-key auth.
- **TLS in transit** — Caddy/ALB terminates Let's Encrypt TLS; `8080` is never exposed directly.

## Not yet (roadmap)

- Native object-storage upload (today: a single tarball ready to `s3 cp`/sync).
- Distribution / HA (Raft replication, multi-node, failover) — the 99.95% SLA story.

## Done

- ✅ Multi-tenant control plane + per-tenant isolated databases.
- ✅ API keys hashed at rest (SHA-256); shown once at issue, never recoverable.
- ✅ Per-tenant NL + semantic search + embed-on-insert (provider-level backends).
- ✅ Per-key RBAC (read/write/admin) enforced per route.
- ✅ Quotas (`max_tables`, `max_rows`) + per-tenant rate limiting (`429`).
- ✅ Usage metering (per-tenant request counters).
- ✅ Audit log (append-only, global, `GET /v1/audit`).
- ✅ Observability: Prometheus `/metrics` + optional structured access logging.
- ✅ Per-tenant backup & restore (single `.tar.gz` snapshot, object-storage-ready).
- ✅ Encryption: BYOK backup sealing (AES-256-GCM) + encrypted volume + S3 SSE/SSE-KMS.
- ✅ mTLS at the edge (Caddy client-cert enforcement).
- ✅ Suspend/activate; restart-safe registry.

/*!
 * TypeScript types mirroring the Rust DTOs in:
 *   - `crates/ll-server/src/dto.rs`         (data-plane: tables, rows, queries, schema, health)
 *   - `crates/ll-cloud/src/tenant.rs`       (control-plane: roles, quotas, tenants, keys)
 *   - `crates/ll-cloud/src/audit.rs`        (audit log entries)
 *   - `crates/ll-cloud/src/backup.rs`       (per-tenant backup metadata)
 *   - `crates/ll-cloud/src/lib.rs`          (CreateTenantRequest, RestoreRequest — private in Rust)
 *
 * Wire format is snake_case (Rust's default). The frontend → backend is via Next.js API
 * routes (W3.3), which proxy to `ll-server` / `ll-cloud` — these types describe what those
 * proxies send and receive. No runtime code: every export is a `type` or `interface`.
 *
 * Numeric mapping: Rust `u8..u64` and `i64`, `f32`/`f64` → TS `number`. Safe for IDs
 * < 2^53 (the JS safe-integer ceiling). `Vec<T>` → `readonly T[]`. `HashMap<String, V>`
 * → `Readonly<Record<string, V>>`. `Option<T>` → `T?` (caller treats `null` and missing
 * the same; serde's `#[serde(default)]` and `skip_serializing_if = "Option::is_none"`
 * both yield "field may be absent" on the wire).
 */

// ──────────────────────────────────────────────────────────────────────────────
// Value types
// ──────────────────────────────────────────────────────────────────────────────

/**
 * String-literal kind for a column as it appears on the wire in `ColumnSpec.kind` and
 * `ColumnInfo.kind`. The eight kinds are mutually exclusive; `vector` additionally requires
 * a `dim`. Mirrors `ll_query::ColumnKind` after `kind_label` conversion.
 */
export type ColumnKind =
  | "bool"
  | "i64"
  | "f64"
  | "utf8"
  | "timestamp"
  | "text"
  | "edge"
  | "vector";

/**
 * Comparison operator for a `FilterClause`. The Rust side parses this `String` into
 * `PredOp`; on the wire it must be one of these six literals.
 */
export type FilterOp = "eq" | "ne" | "gt" | "ge" | "lt" | "le";

/**
 * The role an API key grants within its tenant. `Read < Write < Admin` (ordered); the
 * server enforces a minimum role per route. Serialized as lowercase via
 * `#[serde(rename_all = "lowercase")]`.
 */
export type Role = "read" | "write" | "admin";

/**
 * A JSON-friendly, type-tagged column value. `embed` is an input-only convenience: a
 * string to be turned into a vector by the server's embedder before insert; it is
 * resolved away by the row handlers and never stored as-is. Discriminated on `type` —
 * narrow with `if (v.type === "utf8")` etc. Mirror of
 * `#[serde(tag = "type", content = "value", rename_all = "lowercase")] pub enum ApiValue`.
 *
 * Wire examples:
 *   `{"type":"null"}`
 *   `{"type":"bool","value":true}`
 *   `{"type":"i64","value":2020}`
 *   `{"type":"f64","value":1.5}`
 *   `{"type":"utf8","value":"hello"}`
 *   `{"type":"vector","value":[0.1,0.2]}`
 *   `{"type":"edges","value":[1,2,3]}`
 *   `{"type":"embed","value":"text to embed"}`
 */
export type ApiValue =
  | { readonly type: "null" }
  | { readonly type: "bool"; readonly value: boolean }
  | { readonly type: "i64"; readonly value: number }
  | { readonly type: "f64"; readonly value: number }
  | { readonly type: "utf8"; readonly value: string }
  | { readonly type: "vector"; readonly value: readonly number[] }
  | { readonly type: "edges"; readonly value: readonly number[] }
  | { readonly type: "embed"; readonly value: string };

// ──────────────────────────────────────────────────────────────────────────────
// Tables
// ──────────────────────────────────────────────────────────────────────────────

/**
 * One column in a `POST /v1/tables` request. `kind` is one of the eight `ColumnKind`
 * literals; `vector` additionally requires `dim`. Mirror of
 * `dto::ColumnSpec` (deserialized from JSON).
 */
export interface ColumnSpec {
  /** Column name, unique within the table. */
  readonly name: string;
  /** Column kind. */
  readonly kind: ColumnKind;
  /** Vector dimension; required when `kind === "vector"`, omitted otherwise. */
  readonly dim?: number;
}

/**
 * Body of `POST /v1/tables`. Mirror of `dto::CreateTableRequest`.
 */
export interface CreateTableRequest {
  /** New table name, unique within the database. */
  readonly name: string;
  /** Ordered list of columns; first column is the implicit primary key (`row_id`). */
  readonly columns: readonly ColumnSpec[];
}

/**
 * Response from `POST /v1/tables`. Mirror of `dto::CreateTableResponse`.
 */
export interface CreateTableResponse {
  /** Server-assigned numeric table id. */
  readonly table_id: number;
}

/**
 * Body of `POST /v1/tables/{t}/rows` and `PATCH /v1/tables/{t}/rows/{id}`. The keys of
 * `values` are column names; each value is a tagged `ApiValue`. Mirror of
 * `dto::RowRequest`.
 */
export interface RowRequest {
  /** Map of column name → value. Missing keys leave the column unchanged (on PATCH) or null (on POST). */
  readonly values: Readonly<Record<string, ApiValue>>;
}

/**
 * Response from `POST /v1/tables/{t}/rows`. Mirror of `dto::InsertResponse`.
 */
export interface InsertResponse {
  /** Server-assigned row id, monotonic per table. */
  readonly row_id: number;
}

/**
 * Response from `PATCH` (update) and `DELETE` on `/v1/tables/{t}/rows/{id}`. `false`
 * means the row did not exist (or was already deleted) and the mutation was a no-op.
 * Mirror of `dto::MutateResponse`.
 */
export interface MutateResponse {
  /** Whether the mutation actually took effect. */
  readonly applied: boolean;
}

// ──────────────────────────────────────────────────────────────────────────────
// Queries
// ──────────────────────────────────────────────────────────────────────────────

/** ANN clause: nearest neighbors of a pre-computed query vector in a `vector` column. */
export interface VectorClause {
  /** Name of the `vector` column to search. */
  readonly col: string;
  /** Pre-computed query vector; length must equal the column's `dim`. */
  readonly query: readonly number[];
}

/**
 * Semantic clause: the server embeds `text` into a query vector for column `col`.
 * Resolved into a `VectorClause` server-side before planning. Requires the
 * deployment to have an embedder configured (`LL_EMBED_KEY`).
 */
export interface SemanticClause {
  /** Name of the `vector` column to search. */
  readonly col: string;
  /** Natural-language text to embed. */
  readonly text: string;
}

/** BM25 full-text clause against a `text` column. */
export interface TextClause {
  /** Name of the `text` column to search. */
  readonly col: string;
  /** Search terms; analyzer does simple whitespace tokenization. */
  readonly query: string;
}

/** Graph reachability clause: nodes reachable from `seeds` within `depth` hops. */
export interface GraphClause {
  /** Name of the `edge` column to traverse. */
  readonly col: string;
  /** Starting node ids. */
  readonly seeds: readonly number[];
  /** Maximum number of edges to follow. */
  readonly depth: number;
}

/** A scalar predicate; one row per `col`/`op`/`value` tuple, AND-combined. */
export interface FilterClause {
  /** Column to test. */
  readonly col: string;
  /** Comparison operator. */
  readonly op: FilterOp;
  /** Right-hand side; must be compatible with the column's `ColumnKind`. */
  readonly value: ApiValue;
}

/**
 * Body of `POST /v1/tables/{t}/query` and `/explain`. Any combination of vector
 * anchor, text anchor, scalar filters, and a graph reachability constraint, fused
 * into one ranking via Reciprocal Rank Fusion. Mirror of `dto::QueryRequest`.
 */
export interface QueryRequest {
  /** Number of hits to return. */
  readonly k: number;
  /** ANN anchor (pre-computed vector). Mutually exclusive with `semantic` in practice. */
  readonly vector?: VectorClause;
  /** Semantic anchor; server embeds `text` into a vector. Requires an embedder. */
  readonly semantic?: SemanticClause;
  /** BM25 anchor. */
  readonly text?: TextClause;
  /** AND-combined scalar predicates; defaults to `[]` (no scalar filter). */
  readonly filters: readonly FilterClause[];
  /** Graph reachability constraint. */
  readonly graph?: GraphClause;
}

/** One ranked result. Mirror of `dto::Hit`. */
export interface Hit {
  /** Row id of the hit. */
  readonly row_id: number;
  /** Fused RRF score; higher is more relevant. */
  readonly score: number;
}

/** Response from `POST /v1/tables/{t}/query`. Mirror of `dto::QueryResponse`. */
export interface QueryResponse {
  /** Fused, ranked top-k results. */
  readonly results: readonly Hit[];
}

/** Response from `POST /v1/tables/{t}/explain`. Mirror of `dto::ExplainResponse`. */
export interface ExplainResponse {
  /** Human-readable cost-model plan (operator choice, per-source estimates, `ef`, etc.). */
  readonly plan: string;
}

/** Body of `POST /v1/tables/{t}/nl`. Mirror of `dto::NlRequest`. */
export interface NlRequest {
  /** User's request in plain English. */
  readonly query: string;
}

/**
 * Response from `POST /v1/tables/{t}/nl`. The `compiled` field echoes the structured
 * query the LLM produced (for transparency / debugging) — its shape is whatever the
 * LLM emitted, so we type it as `unknown` and let the caller narrow.
 * Mirror of `dto::NlResponse` (`compiled: serde_json::Value`).
 */
export interface NlResponse {
  /** The structured query the LLM produced. Shape is LLM-dependent; narrow before use. */
  readonly compiled: unknown;
  /** Fused, ranked top-k results. */
  readonly results: readonly Hit[];
}

// ──────────────────────────────────────────────────────────────────────────────
// Schema
// ──────────────────────────────────────────────────────────────────────────────

/**
 * One column in a `GET /v1/tables/{t}/schema` response. `dim` is present only for
 * `vector` columns (omitted via `#[serde(skip_serializing_if = "Option::is_none")]`).
 * Mirror of `dto::ColumnInfo`.
 */
export interface ColumnInfo {
  /** Column name. */
  readonly name: string;
  /** Column kind. */
  readonly kind: ColumnKind;
  /** Vector dimension; present only when `kind === "vector"`. */
  readonly dim?: number;
}

/** Response from `GET /v1/tables/{t}/schema`. Mirror of `dto::SchemaResponse`. */
export interface SchemaResponse {
  /** Table name (echoed from the path). */
  readonly table: string;
  /** Column list, in declared order. */
  readonly columns: readonly ColumnInfo[];
}

// ──────────────────────────────────────────────────────────────────────────────
// Admin
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Response from `GET /v1/health`. `status` is always the literal `"ok"`; `service` and
 * `version` are present on both `ll-server` and `ll-cloud` and identify the
 * deployment.
 */
export interface HealthResponse {
  /** Always `"ok"` when the service is up. */
  readonly status: "ok";
  /** `"ll-server"` or `"ll-cloud"`. */
  readonly service?: string;
  /** Cargo package version of the responding service. */
  readonly version?: string;
}

/**
 * Response body from `GET /metrics` (Prometheus text exposition format, version 0.0.4).
 * The frontend should treat this as opaque text — the value is whatever the server
 * emits, not JSON. Type alias for `string` to keep call sites readable.
 */
export type MetricsResponse = string;

// ──────────────────────────────────────────────────────────────────────────────
// Tenants
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Per-tenant limits. `0` means unlimited on every numeric field. All fields are
 * `#[serde(default)]` in Rust, so a request body may omit the whole `quota` or any
 * subset of its fields. Mirror of `tenant::Quota`.
 */
export interface Quota {
  /** Max tables; `0` = unlimited. */
  readonly max_tables: number;
  /** Max live (non-deleted) rows across all tables; `0` = unlimited. */
  readonly max_rows: number;
  /** Sustained data-plane requests/second (token-bucket refill rate); `0` = unlimited. */
  readonly rate_per_sec: number;
  /** Burst capacity (max tokens); defaults to `rate_per_sec` when 0 and a rate is set. */
  readonly burst: number;
}

/**
 * Public view of a single API key — identify/audit a key without revealing it.
 * Plaintext keys are returned **once** in `Provisioned.key` and never persisted.
 * Mirror of `tenant::KeyInfo`.
 */
export interface KeyInfo {
  /** Short hex fingerprint (first 12 chars of the key's SHA-256 hash). */
  readonly fingerprint: string;
  /** Role this key grants. */
  readonly role: Role;
}

/**
 * Returned once when a key is issued — the only time the plaintext key is revealed.
 * Mirror of `tenant::Provisioned`.
 */
export interface Provisioned {
  /** Tenant id this key belongs to. */
  readonly id: string;
  /** Plaintext API key (format `llk_` + 48 hex chars). Caller must store immediately. */
  readonly key: string;
  /** Role this key grants. */
  readonly role: Role;
  /** Quota the tenant had at the time of provisioning. */
  readonly quota: Quota;
}

/**
 * Body of `POST /v1/tenants`. `quota` is optional — if omitted, the tenant is created
 * with an all-zeros quota (every field `0` → unlimited). Synthesized from
 * `ll-cloud/src/lib.rs::create_tenant` (the Rust `CreateTenantRequest` is private).
 */
export interface CreateTenantRequest {
  /**
   * Tenant id. Must be 1–64 chars of `[a-z0-9-]`, not starting with `-` (it doubles
   * as a directory name).
   */
  readonly id: string;
  /** Optional quota. Omit for an unlimited (all-zeros) tenant. */
  readonly quota?: Quota;
}

/**
 * Public view of a tenant for the control-plane API. Keys are never recoverable —
 * only a count and short hash fingerprints for identifying/revoking.
 * Mirror of `tenant::TenantView`.
 */
export interface TenantView {
  /** Tenant id. */
  readonly id: string;
  /** Number of API keys currently issued for this tenant. */
  readonly key_count: number;
  /** Per-key `(fingerprint, role)` pairs. */
  readonly keys: readonly KeyInfo[];
  /** Effective quota. */
  readonly quota: Quota;
  /** Whether the tenant is suspended (rejects all data-plane requests with 403). */
  readonly suspended: boolean;
  /** Live (non-deleted) row count across all tables. */
  readonly rows: number;
  /** Number of tables. */
  readonly tables: number;
  /** Total data-plane requests served (in-memory counter, resets on restart). */
  readonly requests: number;
}

/**
 * Metadata for one stored backup. The actual archive lives on disk under
 * `<cloud-root>/backups/<tenant>/<name>`; the wire object just names it and reports
 * size + timestamp. Mirror of `backup::BackupInfo`.
 */
export interface BackupInfo {
  /** Archive filename; either `<ts>.tar.gz` (plaintext) or `<ts>.tar.gz.enc` (AES-256-GCM). */
  readonly name: string;
  /** Archive size in bytes. */
  readonly size_bytes: number;
  /** Unix milliseconds when the backup was created. */
  readonly ts_ms: number;
}

/**
 * Response body from `GET /v1/tenants/{id}/backups`. The server returns a JSON
 * **array** of `BackupInfo` (not a wrapped object) — modeled here as a type alias
 * for the array so the contract is documented.
 */
export type ListBackupsResponse = readonly BackupInfo[];

/**
 * Body of `POST /v1/tenants/{id}/restore`. Replaces the tenant's database with the
 * named backup. The server validates that `name` has no path separators or `..`
 * traversal. Synthesized from `ll-cloud/src/lib.rs::restore_tenant`.
 */
export interface RestoreRequest {
  /** Backup filename (one of the `name` values from `ListBackupsResponse`). */
  readonly name: string;
}

// ──────────────────────────────────────────────────────────────────────────────
// Audit
// ──────────────────────────────────────────────────────────────────────────────

/**
 * One audit record. The audit log is a global append-only JSON-lines file at
 * `<cloud-root>/audit.log`; `GET /v1/audit?limit=N` returns the most recent N
 * entries (newest last). Mirror of `audit::AuditEntry`.
 */
export interface AuditEntry {
  /** Unix milliseconds (wall clock at the time of the event). */
  readonly ts_ms: number;
  /** `"control"` for `/v1/tenants…` mutations, `"data"` for data-plane mutations. */
  readonly plane: string;
  /** Tenant id, if the event is tenant-scoped. `null` for control-plane events. */
  readonly tenant: string | null;
  /** Who acted: `"admin"` for the control plane, or a tenant key fingerprint for the data plane. */
  readonly actor: string;
  /** HTTP method (`GET`, `POST`, `PATCH`, `DELETE`). */
  readonly method: string;
  /** Request path, e.g. `/v1/tenants/acme/keys`. */
  readonly path: string;
  /** HTTP status code of the response. */
  readonly status: number;
}

// ──────────────────────────────────────────────────────────────────────────────
// Errors
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Unified error shape returned by the backend for every non-2xx response. The body
 * is always `{ "error": "<message>" }` (the server's `AppError` renders to
 * `(status, Json({"error": msg}))`). The `status` field is client-side sugar — the
 * fetcher in W3.2 stamps the HTTP status onto the parsed object so call sites can
 * read a single value instead of also catching the `Response`.
 */
export interface ApiError {
  /** Human-readable error message. */
  readonly error: string;
  /** HTTP status code, attached client-side by the API fetcher. */
  readonly status?: number;
}

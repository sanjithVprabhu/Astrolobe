# Screen reference — Stage 4

37 console screens, organized in 10 sections, that together cover the surface of
the Astrolabe console (Stage 4 — All Screens).

Every screen is a single React function. The actual JSX is included verbatim
in each `.md` file below — so this folder is the complete source-of-record
for the Stage 4 visual design, independent of the rendered HTML.

For shared tokens and components see:

- [`../design-system.md`](../design-system.md) — type · color · spacing · radius · shadow · motion
- [`../components.md`](../components.md) — buttons · inputs · chips · cards · blocks · KPI · shells

---

## Pre-auth & onboarding

- [`01 · Sign in`](./01-sign-in.md) — Email + password, with SSO v2 honestly disabled.
- [`02 · Sign up — create organization`](./02-sign-up.md) — Two columns: a 40px display headline with the editorial italic on the left; a contained form card on the right.
- [`03 · Invitation acceptance`](./03-invitation.md) — Single column.
- [`04 · Onboarding wizard — instance shape (step 4 of 6)`](./04-onboarding-shape.md) — Top progress strip with 6 step pills.

## Organization scope

- [`05 · Org dashboard`](./05-org-dashboard.md) — Eyebrow with the local time, headline with the italic clause, 4 KPIs, the cluster grid on the left, alerts + recent activity stacked on the right.
- [`06 · Clusters list`](./06-clusters-list.md) — Filter rail with environment + cloud + region chips, then a dense data table — state, version, p95, QPS, storage, env tag, and a per-row $/mo column for spend awareness.
- [`07 · Create cluster — review step`](./07-create-cluster-review.md) — Three columns: step rail with 7 checked steps on the left; review groups (Identity, Region, Compute, Network, Admin, Backup) in the center; sticky cost preview rail on the right.
- [`08 · Members & teams`](./08-members.md) — Members table on the left, role summary + v2 Teams placeholder on the right rail.
- [`09 · Billing & usage`](./09-billing-usage.md) — Hero spend card with a sparkline on top.
- [`10 · API tokens`](./10-api-tokens.md) — Newly-created token reveal pinned to the top with the one-time hex string.
- [`11 · Compliance posture`](./11-compliance.md) — Four framework cards (SOC 2, HIPAA, GDPR, PCI-DSS) with status tones; below, a control matrix mapping every control to its LL feature, its console screen, and which version (v1/v2/v3) it ships in.

## Cluster — daily surface

- [`12 · Cluster overview`](./12-cluster-overview.md) — Status strip (shape, region, LSN, uptime, last backup).
- [`13 · Query workbench`](./13-workbench.md) — Three regions: schema rail (tables with modality chips per column), the editor (mono, syntax-token spans), the results region (Table / JSON / Chart / Plan / Telemetry / History tabs).
- [`14 · EXPLAIN visualizer ★`](./14-explain-visualizer.md) — The marquee screen.

## Cluster — observability

- [`15 · Query statistics`](./15-query-stats.md) — Dense `pg_stat_statements`-style table — hash, sample, count, total, mean, p95, p99, rows, errors.
- [`16 · Slow query detail`](./16-slow-query.md) — Two columns.
- [`17 · Metrics & dashboards`](./17-metrics.md) — Left rail of prebuilt dashboards (Query Perf, Buffer Pool, Compaction, WAL, Memtable, Storage, Connections, Embedding).
- [`18 · Logs viewer`](./18-logs.md) — Stream switcher + level + component filter on the left.
- [`19 · System tables explorer`](./19-system-tables.md) — Left rail: every `_system.

## Cluster — AI lifecycle

- [`20 · Embedding pipeline`](./20-embedding-pipeline.md) — Three model cards across the top with queue depth, drain ETA, throughput, latency, error rate, cache hit.
- [`21 · Model registry`](./21-model-registry.md) — Catalog table: name, provider, dim, distance, local-only flag, status, used-by count, concurrency, added.
- [`22 · Embedding migration`](./22-embedding-migration.md) — In-flight migration card: 32px display progress count, dual-read window guidance, source-write doubling cost.

## Cluster — recovery

- [`23 · Backups & PITR`](./23-backups-pitr.md) — RPO + RTO objectives on the left (display 30px).
- [`24 · Replication (v2 roadmap)`](./24-replication-v2.md) — The honest v2 stub.

## Cluster — security

- [`25 · Cluster users (database principals)`](./25-cluster-users.md) — Distinct from console org members — these are SCRAM/API-key principals that connect over wire.
- [`26 · Roles & RBAC — privilege matrix`](./26-rbac.md) — Role rail on the left (8 roles).
- [`27 · Row-level security`](./27-rls.md) — Policies table on the left (table, policy, operation, roles, predicate, created).
- [`28 · Audit log — cluster`](./28-cluster-audit.md) — Filter chips (auth, DDL, grant, policy, model, embed-api), append-only event table.

## Cluster — operations

- [`29 · Connectivity & endpoints`](./29-connectivity.md) — Two endpoint cards: Native gRPC (port 7300, accent border) and Postgres wire (port 5432, relational border) — each with its connection string in a code block.
- [`30 · Operations — compactions, vacuum, MVCC, GDPR`](./30-operations.md) — Four KPIs (compactions queued, dead-tuple %, last checkpoint, oldest MVCC snapshot).
- [`31 · Configuration editor`](./31-config-editor.md) — Filter rail with 6 category chips + a `1 restart-required pending` warn chip on the right.
- [`32 · Integrations`](./32-integrations.md) — Stacked grouped lists (Monitoring, Tracing, Logging, SIEM, KMS, Identity v2, Webhooks, Notifications) — each row shows the target endpoint and a status chip.

## Database / table / object

- [`33 · Schema designer`](./33-schema-designer.md) — SVG canvas with 8 nodes and 9 ROW REF edges (the schema literally is a graph).
- [`34 · Table detail`](./34-table-detail.md) — Tab row (Overview · Indexes · Columns · RLS · Sample · Stats · Files).
- [`35 · Schema migrations`](./35-schema-migrations.md) — Editor card on top (mono draft migration with syntax-token spans, preview + apply actions).

## Cross-cutting

- [`36 · Command palette (⌘K)`](./36-command-palette.md) — Dim backdrop with a 640px palette.
- [`37 · Notification center`](./37-notification-center.md) — Right-side drawer (420px).


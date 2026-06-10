# 24 · Replication (v2 roadmap)

> The honest v2 stub. A display headline with the italic clause, a 5-bullet 'What v2 delivers' list, and a dimmed mock topology with one primary fanning to three replicas (sync · async · cross-region async).

| | |
|---|---|
| **Section** | Cluster — recovery |
| **Component** | `Replication` |
| **Source file** | [`stage4-all-cluster-sec.jsx`](../../stage4-all-cluster-sec.jsx) |
| **Shell** | ClusterShell |
| **Artboard size** | 1280 × 800 |

## Purpose

v1 is single-node by design. v2 adds WAL streaming with sync/async/quorum modes plus lease-based fencing so the planner knows which replica is fresh.

## Components & tokens used

`ClusterShell` · `as-eyebrow (warn)` · `as-radius-md` · `as-btn--primary`

The shell ships with its own sidebar, topbar, and breadcrumb chrome; the body below builds on shared atoms — `PageHeader`, `KPI`, `Sparkline`, `MiniBars`, `DataTable`, `Tabs`, `FilterRow` — all exported on `window.SA`. See [`docs/components.md`](../components.md) for the full registry.

## Source

```jsx
function Replication() {
  return (
    <ClusterShell active="replication" crumbs={["acme-prod", "Replication · v2"]} live={false}>
      <div style={{ flex: 1, padding: "32px 48px", overflow: "auto", display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 32 }}>
        <div>
          <div className="as-eyebrow" style={{ color: "var(--as-warn)" }}>Roadmap · v2</div>
          <h1 style={{ margin: "8px 0 14px", fontFamily: "var(--as-font-display)", fontSize: 36, fontWeight: 500, letterSpacing: "-0.022em", lineHeight: 1.12 }}>
            Read replicas arrive in v2.&nbsp;
            <em style={{ fontFamily: "var(--as-font-editorial)", fontStyle: "italic", fontWeight: 400, color: "var(--as-text-secondary)" }}>
              your single node is honest meanwhile.
            </em>
          </h1>
          <p style={{ margin: "0 0 18px", color: "var(--as-text-secondary)", fontSize: 14, lineHeight: 1.6, maxWidth: 540 }}>
            v1 is single-node by design — we'd rather ship a small, correct surface than fake replication. v2 adds WAL streaming with sync, async, and quorum modes, plus lease-based fencing so the planner knows which replica is fresh.
          </p>

          <div className="as-eyebrow" style={{ marginTop: 22, marginBottom: 10 }}>What v2 delivers</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--as-text-primary)", lineHeight: 1.8 }}>
            <li>Add/remove replicas with a topology view</li>
            <li>Per-replica lag in LSN delta, surfaced on this screen</li>
            <li>Read routing: read-after-write LSN target vs stale-okay</li>
            <li>Manual & coordinator-driven failover</li>
            <li>etcd coordinator status & lease visualization</li>
          </ul>

          <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
            <button className="as-btn as-btn--primary">Request v2 early access <Ico n="arrow_r" sz={13} /></button>
            <button className="as-btn as-btn--ghost">Read the design doc</button>
          </div>
        </div>

        {/* Mock topology — disabled */}
        <div style={{ padding: 24, border: "1px dashed var(--as-line-strong)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-2)", opacity: 0.7, position: "relative" }}>
          <div className="as-eyebrow" style={{ marginBottom: 10 }}>Preview · not interactive</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: "16px 0" }}>
            {/* primary */}
            <div style={{ padding: "10px 14px", border: "1px solid var(--as-accent)", borderRadius: "var(--as-radius-md)", background: "var(--as-accent-soft)", fontFamily: "var(--as-font-mono)", fontSize: 12, minWidth: 220, textAlign: "center" }}>
              <div>acme-prod · primary</div>
              <div style={{ fontSize: 10, color: "var(--as-text-tertiary)", marginTop: 2 }}>lsn 0x7F4B91A2 · us-west-2 az1</div>
            </div>
            {/* fan */}
            <div style={{ display: "flex", gap: 16, justifyContent: "center" }}>
              {[
                ["replica-1", "az2", "lag 0 ms · 0 byte", "sync"],
                ["replica-2", "az3", "lag 22 ms · 4 MB", "async"],
                ["replica-eu", "eu-west-1", "lag 142 ms · 18 MB", "async"],
              ].map(([n, az, lag, mode]) => (
                <div key={n} style={{ padding: "10px 14px", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)", fontFamily: "var(--as-font-mono)", fontSize: 11, minWidth: 160, textAlign: "center" }}>
                  <div>{n} · {mode}</div>
                  <div style={{ fontSize: 10, color: "var(--as-text-tertiary)", marginTop: 2 }}>{az}</div>
                  <div style={{ fontSize: 10, color: "var(--as-text-secondary)", marginTop: 4 }}>{lag}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D6 · CLUSTER USERS (LL database users)
// =========================================================================
function ClusterUsers() {
  return (
    <ClusterShell active="users" crumbs={["acme-prod", "Users"]}>
      <PageHeader
        eyebrow="LL database users · distinct from console org members"
        title="Users"
        sub="Principals that connect over gRPC or Postgres wire. SCRAM-SHA-256 over wire — credentials never traverse in plaintext."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> Create user</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
        <DataTable
          dense={false}
          cols={["User", "Auth", "Roles", "Sessions", "Last sign-in", "Failed (24h)", "Created"]}
          rows={[
            ["sasha",          "password + api_key",  "ll_admin, owner",                  "2", "8m ago",   "0",  "2026-08-12"],
            ["ravi",           "password",            "ll_admin",                          "0", "5h ago",   "0",  "2026-08-15"],
            ["analyst_ro",     "password",            "analyst (SELECT only)",            "12","now",      "2",  "2026-08-22"],
            ["backend_writer", "api_key",             "writer · scoped to documents",     "4", "now",      "0",  "2026-09-04"],
            ["embed_worker",   "api_key",             "internal · ll_system",             "8", "now",      "0",  "2026-09-04"],
            ["external_dash",  "password",            "analyst (SELECT only)",            "0", "12d ago",  "8",  "2026-09-18"],
            ["legacy_v0",      "password",            "—",                                 "0", "—",        "—",  "2026-04-12"],
          ].map(([u, a, r, s, ls, fail, c]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{u}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{a}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{r}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: s === "0" ? "var(--as-text-tertiary)" : "var(--as-text-primary)" }}>{s}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ls}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: parseInt(fail) > 5 ? "var(--as-warn)" : parseInt(fail) === 0 ? "var(--as-text-tertiary)" : "var(--as-text-secondary)" }}>{fail}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{c}</span>,
          ])}
        />

        <Card2 title="Detail · backend_writer" subtitle="API key · scoped role">
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20 }}>
            <div>
              <div className="as-eyebrow" style={{ marginBottom: 10 }}>API keys · 2</div>
              <div style={{ border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-sm)", overflow: "hidden" }}>
                {[
                  ["prod-2026-09",  "active",     "ll_writer_v1_4Aj9KqBp8z2X…", "32 days ago"],
                  ["prod-2026-04",  "revoked",    "ll_writer_v1_8Hx7TqPnRkV…", "6 months ago"],
                ].map(([n, st, k, c], i) => (
                  <div key={n} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 12, padding: "10px 14px", borderBottom: i === 0 ? "1px solid var(--as-line-faint)" : 0 }}>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{n}</span>
                    <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{k}</span>
                    <span className={`as-chip ${st === "active" ? "as-chip--success" : "as-chip--critical"}`}>{st}</span>
                  </div>
                ))}
              </div>
              <button className="as-btn as-btn--secondary as-btn--sm" style={{ marginTop: 10 }}><Ico n="plus" sz={12} /> Create API key</button>
            </div>

            <div>
              <div className="as-eyebrow" style={{ marginBottom: 10 }}>Recent failed auth · security signal</div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)" }}>None in the last 24h. Brute-force backoff kicks in at 5 failures within 1 minute from the same source IP.</div>
              <div className="as-eyebrow" style={{ marginTop: 16, marginBottom: 8 }}>Wire protocol</div>
              <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-secondary)", lineHeight: 1.6 }}>
                Connects over <span style={{ color: "var(--as-text-primary)" }}>native gRPC</span> with API key.<br/>
                Postgres wire would negotiate <span style={{ color: "var(--as-text-primary)" }}>SCRAM-SHA-256</span>.<br/>
                <span style={{ color: "var(--as-warn)" }}>OAuth/OIDC · mTLS — v2.</span>
              </div>
            </div>
          </div>
        </Card2>
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D7 · ROLES & RBAC
// =========================================================================
function RBAC() {
  return (
    <ClusterShell active="rbac" crumbs={["acme-prod", "Roles & RBAC", "Privilege matrix"]}>
      <PageHeader
        eyebrow="enforced at planning time · 8 roles · 4 inheritance edges"
        title="Roles & RBAC"
        sub="LL's RBAC is injected into the plan before execution. The privilege matrix is the most concentrated way to audit who can do what."
        right={<button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New role</button>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "240px 1fr", minHeight: 0 }}>
        <aside style={{ borderRight: "1px solid var(--as-line)", padding: "14px 12px", overflow: "auto" }}>
          <div className="as-eyebrow" style={{ padding: "0 8px 8px" }}>Roles</div>
          {[
            ["ll_admin", "system", true, 2],
            ["ll_system", "system", false, 1],
            ["owner",     "user",   false, 1],
            ["writer",    "user",   false, 4],
            ["analyst",   "user",   false, 12],
            ["analyst_finance", "user", false, 2],
            ["analyst_eng",     "user", false, 4],
            ["readonly",        "user", false, 6],
          ].map(([n, t, active, members]) => (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: "var(--as-radius-sm)", background: active ? "var(--as-surface-2)" : "transparent", color: active ? "var(--as-text-primary)" : "var(--as-text-secondary)", fontSize: 12.5 }}>
              <Ico n="shield" sz={12} />
              <span style={{ fontFamily: "var(--as-font-mono)", flex: 1 }}>{n}</span>
              <span style={{ fontSize: 10, color: "var(--as-text-tertiary)", fontFamily: "var(--as-font-mono)" }}>{t}</span>
              <span className="as-count">{members}</span>
            </div>
          ))}
        </aside>

        <div style={{ overflow: "auto", padding: "16px 28px" }}>
          <div className="as-eyebrow">Privilege matrix · role × object</div>
          <h2 style={{ margin: "4px 0 14px", fontFamily: "var(--as-font-display)", fontSize: 18, fontWeight: 500 }}>Database orders-prod</h2>

          <div style={{ overflow: "auto", border: "1px solid var(--as-line)", borderRadius: "var(--as-radius-md)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--as-font-mono)", fontSize: 11.5 }}>
              <thead>
                <tr>
                  <th style={{ padding: "10px 14px", textAlign: "left", borderBottom: "1px solid var(--as-line)", background: "var(--as-bg)", position: "sticky", top: 0, color: "var(--as-text-tertiary)", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: "normal" }}>Object</th>
                  {["ll_admin", "writer", "analyst", "analyst_finance", "readonly"].map(r => (
                    <th key={r} style={{ padding: "10px 8px", textAlign: "center", borderBottom: "1px solid var(--as-line)", background: "var(--as-bg)", position: "sticky", top: 0, color: "var(--as-text-secondary)", fontSize: 10, fontWeight: "normal" }}>{r}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["documents",            "SIUDR", "SIU__", "S____", "S____",  "S____"],
                  ["documents.body_*",     "SIUDR", "SIU__", "_____", "S____",  "_____"],
                  ["users",                "SIUDR", "S____", "S____", "S____",  "S____"],
                  ["users.email · masked", "SIUDR", "_____", "_____", "S____",  "_____"],
                  ["sessions",             "SIUDR", "SIUDR", "S____", "S____",  "S____"],
                  ["audit_log",            "SIUDR", "____R", "____R", "____R",  "____R"],
                  ["_system.compactions",  "SIUDR", "S____", "S____", "S____",  "S____"],
                  ["_system.embedding_jobs", "SIUDR", "_____", "_____", "_____", "_____"],
                ].map(([obj, ...cells], i) => (
                  <tr key={obj} style={{ borderBottom: "1px solid var(--as-line-faint)" }}>
                    <td style={{ padding: "8px 14px", color: "var(--as-text-primary)" }}>{obj}</td>
                    {cells.map((c, j) => (
                      <td key={j} style={{ padding: "8px 8px", textAlign: "center", color: c.includes("_") && !c.match(/[SIUDR]/) ? "var(--as-text-tertiary)" : "var(--as-text-secondary)", letterSpacing: 1 }}>
                        {c.split("").map((ch, k) => (
                          <span key={k} style={{ color: ch === "_" ? "rgba(168,171,178,0.15)" : ["S", "I", "U", "D", "R"][k] === "S" ? "var(--as-modal-graph)" : ["S", "I", "U", "D", "R"][k] === "I" ? "var(--as-modal-relational)" : ["S", "I", "U", "D", "R"][k] === "U" ? "var(--as-modal-text)" : ["S", "I", "U", "D", "R"][k] === "D" ? "var(--as-critical)" : "var(--as-accent)" }}>{ch}</span>
                        ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 10, fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", letterSpacing: 0 }}>
            <span style={{ color: "var(--as-modal-graph)" }}>S</span> elect · <span style={{ color: "var(--as-modal-relational)" }}>I</span> nsert · <span style={{ color: "var(--as-modal-text)" }}>U</span> pdate · <span style={{ color: "var(--as-critical)" }}>D</span> elete · <span style={{ color: "var(--as-accent)" }}>R</span> eferences · "_" = denied
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D8 · RLS
// =========================================================================
function RLS() {
  return (
    <ClusterShell active="rls" crumbs={["acme-prod", "Row-level security"]}>
      <PageHeader
        eyebrow="injected at planning time · 14 policies · 4 tables"
        title="Row-level security"
        sub="Tenant isolation is a one-click template. The effective-policy tester previews exactly the predicate the planner will add."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm">Tenant isolation template</button>
          <button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> New policy</button>
        </>}
      />

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 380px", minHeight: 0 }}>
        <div style={{ overflow: "auto", padding: "16px 28px" }}>
          <DataTable
            cols={["Table", "Policy", "Operation", "Roles", "Predicate", "Created"]}
            rows={[
              ["sessions",        "tenant_isolation",          "ALL",    "all except ll_admin",  "tenant_id = current_setting('app.current_tenant_id')",     "2026-09-04"],
              ["documents",       "tenant_isolation",          "SELECT", "all except ll_admin",  "tenant_id = current_setting('app.current_tenant_id')",     "2026-09-04"],
              ["documents",       "draft_writer_only",         "INSERT", "writer",               "team = current_user_team()",                                "2026-09-12"],
              ["documents",       "no_delete_finance",         "DELETE", "writer",               "team != 'Finance'",                                          "2026-10-02"],
              ["users",           "self_only",                 "SELECT", "analyst, readonly",    "id = current_user_id()",                                     "2026-09-04"],
              ["audit_log",       "team_visible",              "SELECT", "analyst",              "target_team = current_user_team() OR actor = current_user", "2026-10-22"],
            ].map(([t, p, op, r, pred, c]) => [
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5 }}>{t}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-accent)" }}>{p}</span>,
              <span className="as-chip" style={{ fontSize: 10 }}>{op}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{r}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 320, display: "block" }}>{pred}</span>,
              <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{c}</span>,
            ])}
          />
        </div>

        <aside style={{ borderLeft: "1px solid var(--as-line)", padding: "16px 22px", display: "flex", flexDirection: "column", gap: 14, overflow: "auto", background: "var(--as-bg)" }}>
          <div className="as-eyebrow">Effective-policy tester</div>
          <div className="as-field">
            <label className="as-label">As user</label>
            <div className="as-input"><input defaultValue="analyst_ro · tenant=acme_eu" /></div>
          </div>
          <div className="as-field">
            <label className="as-label">Query</label>
            <div className="as-block-code" style={{ padding: "8px 10px", fontSize: 11.5 }}>SELECT * FROM sessions WHERE created_at &gt; now() - interval '1d'</div>
          </div>
          <button className="as-btn as-btn--secondary as-btn--sm">Run · preview predicates</button>

          <div style={{ marginTop: 6 }}>
            <div className="as-eyebrow" style={{ marginBottom: 8 }}>Planner-injected predicate</div>
            <div className="as-block-code" style={{ padding: "10px 12px", fontSize: 11.5, lineHeight: 1.55 }}>
{`WHERE (created_at > now() - interval '1d')
  AND (tenant_id = 'acme_eu')          -- tenant_isolation
  AND (
        target_team = 'Engineering'
     OR actor = 'analyst_ro'
  )                                   -- team_visible`}
            </div>
            <div style={{ marginTop: 10, padding: "10px 12px", border: "1px solid var(--as-success)", borderRadius: "var(--as-radius-sm)", background: "rgba(91,168,119,0.08)", fontSize: 12, color: "var(--as-text-primary)" }}>
              <span style={{ color: "var(--as-success)" }}><Ico n="check" sz={12} /></span> &nbsp;Query permitted with 2 row-level predicates folded into the plan. <span style={{ color: "var(--as-text-tertiary)" }}>cost +18 estimated</span>
            </div>
          </div>
        </aside>
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D9 · AUDIT LOG (cluster)
// =========================================================================
function ClusterAudit() {
  return (
    <ClusterShell active="audit-c" crumbs={["acme-prod", "Audit log"]}>
      <PageHeader
        eyebrow="append-only · v2 adds hash-chained tamper-evidence"
        title="Audit log · cluster"
        sub="Authentication, DDL, RBAC, RLS, model registry, embedding API. Source text is never logged — the audit trail isn't an exfiltration vector."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="ext" sz={13} /> SIEM forwarding</button>
          <button className="as-btn as-btn--secondary as-btn--sm"><Ico n="download" sz={13} /> Export</button>
        </>}
      />

      <div style={{ display: "flex", gap: 8, padding: "10px 28px", borderBottom: "1px solid var(--as-line-faint)", alignItems: "center", flexWrap: "wrap" }}>
        <div className="as-input as-input--sm" style={{ width: 220 }}>
          <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
          <input placeholder="actor · target · event…" />
        </div>
        <span className="as-chip as-chip--accent">all · 4,210</span>
        <span className="as-chip">auth</span>
        <span className="as-chip">DDL</span>
        <span className="as-chip">grant</span>
        <span className="as-chip">policy</span>
        <span className="as-chip">model</span>
        <span className="as-chip">embed-api</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>retention 1 year · Enterprise</span>
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
        <DataTable
          dense={false}
          cols={["Timestamp", "Actor", "Event", "Target", "Source IP", "Result"]}
          rows={[
            ["14:22:12",  "analyst_ro",      "auth · scram-sha-256",        "—",                            "10.2.4.18",  "ok"],
            ["14:22:08",  "sasha",           "query · q_8a3f12",            "documents",                    "10.0.1.42",  "ok"],
            ["14:18:02",  "system",          "ddl · ALTER TABLE",           "documents.body_embedding_v2",  "—",          "ok"],
            ["14:08:18",  "sasha",           "embed-api · text-3-small",    "embedding model call",         "10.0.1.42",  "ok · 312ms"],
            ["13:58:02",  "ravi",            "grant · INSERT",              "documents to writer",          "10.0.1.21",  "ok"],
            ["13:48:18",  "system",          "model · CREATE",              "cohere/embed-v3@v1",           "—",          "ok"],
            ["13:32:08",  "devon",           "policy · CREATE",             "RLS · sessions.tenant_isolation","10.0.1.99", "ok"],
            ["13:22:18",  "external_dash",   "auth · scram-sha-256",        "—",                            "203.0.113.14","fail · bad password"],
            ["13:22:11",  "external_dash",   "auth · scram-sha-256",        "—",                            "203.0.113.14","fail · bad password"],
            ["12:48:02",  "ravi",            "config · max_connections",    "1000 → 1500",                  "10.0.1.21",  "ok · restart-required queued"],
            ["12:18:12",  "sasha",           "ddl · CREATE INDEX",          "idx_documents_team",            "10.0.1.42",  "ok · 18s"],
            ["11:48:08",  "system",          "compaction",                  "documents L1 → L2",            "—",          "ok"],
          ].map(([ts, a, ev, t, ip, res]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ts}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-secondary)" }}>{a}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11.5, color: "var(--as-text-primary)" }}>{ev}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{t}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{ip}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: res.startsWith("fail") ? "var(--as-critical)" : res.includes("queued") ? "var(--as-warn)" : "var(--as-success)" }}>{res}</span>,
          ])}
        />
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D10 · CONNECTIVITY
// =========================================================================
function Connectivity() {
  return (
    <ClusterShell active="connectivity" crumbs={["acme-prod", "Connectivity"]}>
      <PageHeader
        eyebrow="2 endpoints · 4 IP rules · PrivateLink"
        title="Connectivity & endpoints"
        sub="Two wires, two audiences. Native gRPC for SDKs and Postgres wire for everything else (psql, JDBC, ORMs)."
        right={<button className="as-btn as-btn--secondary as-btn--sm">Test from your browser</button>}
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {[
            ["Native gRPC", "var(--as-accent)", "7300", "ll://acme-prod.astrolabe.cloud:7300", "Python · TS · Rust SDKs", "managed TLS · cert exp 2027-02-12"],
            ["Postgres wire", "var(--as-modal-relational)", "5432", "postgres://USER@acme-prod.astrolabe.cloud:5432/orders-prod", "psql · JDBC · SQLAlchemy · Prisma", "SCRAM-SHA-256 · TLS 1.3"],
          ].map(([title, color, port, conn, sdks, sec]) => (
            <div key={title} style={{ padding: 18, border: `1px solid ${color}`, borderRadius: "var(--as-radius-md)", background: "var(--as-surface-1)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <span style={{ fontFamily: "var(--as-font-display)", fontSize: 16, fontWeight: 500 }}>{title}</span>
                <span className="as-chip as-chip--success"><span className="as-chip-dot" />enabled</span>
                <span style={{ flex: 1 }} />
                <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>port {port}</span>
              </div>
              <div className="as-block-code" style={{ padding: "10px 12px", fontSize: 11, marginBottom: 10 }}>{conn}</div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)" }}><span style={{ color: "var(--as-text-tertiary)" }}>SDKs:</span> {sdks}</div>
              <div style={{ fontSize: 12, color: "var(--as-text-secondary)" }}><span style={{ color: "var(--as-text-tertiary)" }}>Security:</span> {sec}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="copy" sz={12} /> Connection string</button>
                <button className="as-btn as-btn--ghost as-btn--sm">Disable</button>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
          <Card2 title="IP allowlist · 4 rules" subtitle="public exposure · CIDR-based" pad={false}>
            <DataTable
              cols={["CIDR", "Description", "Created by", "When", ""]}
              rows={[
                ["10.0.0.0/16",       "acme prod VPC",            "sasha", "2026-08-12", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
                ["198.51.100.42/32",  "office NAT — sf",          "maya",  "2026-09-04", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
                ["203.0.113.0/24",    "ci runners — circleci",    "ravi",  "2026-10-12", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
                ["2001:db8:42::/48",  "v6 corp prefix",           "ravi",  "2026-10-12", <button className="as-btn as-btn--ghost as-btn--icon as-btn--sm"><Ico n="x" sz={12} /></button>],
              ].map(r => r.map((c, j) => j === 0 || j === 1 ? <span style={{ fontFamily: j === 0 ? "var(--as-font-mono)" : "var(--as-font-sans)", fontSize: 11.5 }}>{c}</span> : <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{c}</span>))}
            />
          </Card2>

          <Card2 title="PrivateLink · VPC peering">
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5 }}>
              {[
                ["Endpoint service",  "com.amazonaws.vpce.us-west-2.vpce-svc-04a8f"],
                ["State",             "available"],
                ["Acceptances",       "2 · vpc-0a4f81 (acme-prod) · vpc-082c11 (acme-shared)"],
                ["DNS",               "acme-prod.astrolabe.cloud → vpce-04a8.us-west-2"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: 8, padding: "5px 0", borderBottom: "1px solid var(--as-line-faint)" }}>
                  <span className="as-eyebrow">{k}</span>
                  <span style={{ fontFamily: "var(--as-font-mono)", color: "var(--as-text-secondary)" }}>{v}</span>
                </div>
              ))}
            </div>
            <button className="as-btn as-btn--secondary as-btn--sm" style={{ marginTop: 12 }}>Manage peerings →</button>
          </Card2>
        </div>
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D11 · OPERATIONS (compactions, vacuum, reindex, FORCE REWRITE)
// =========================================================================
function Operations() {
  return (
    <ClusterShell active="ops" crumbs={["acme-prod", "Operations"]}>
      <PageHeader
        eyebrow="deep internals · compactions · vacuum · MVCC · GDPR"
        title="Operations"
        sub="The control surface for what's normally hidden. Trigger compactions. Run vacuum. Force-rewrite for right-to-erasure."
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          <KPI label="Compactions · queued" value="2" unit="files" delta="L1 → L2 · 80%" tone="neutral" />
          <KPI label="Vacuum · dead-tuple" value="3.2" unit="%" delta="oldest active txn · 12 min" tone="neutral" />
          <KPI label="Checkpoints · last" value="4 min" delta="every 5 min or 1 GB WAL" tone="neutral" />
          <KPI label="MVCC · oldest snapshot" value="0x7F4A11" delta="held by analyst_ro · 12 min" tone="neutral" />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }}>
          <Card2 title="Compactions · live" subtitle="_system.compactions · tiered policy" pad={false}>
            <DataTable
              cols={["id", "Table", "src → dst", "Throughput", "Progress", "Started"]}
              rows={[
                ["c_8214", "documents",      "L1 → L2", "62 MB/s",  "82%",  "11 min ago"],
                ["c_8213", "audit_log",      "L2 → L3", "—",        "queued","—"],
                ["c_8212", "embeddings_v2",  "L0 → L1", "—",        "queued","—"],
              ].map(r => r.map(c => <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11 }}>{c}</span>))}
            />
            <div style={{ padding: "12px 16px", borderTop: "1px solid var(--as-line-faint)", fontSize: 11.5, color: "var(--as-text-secondary)" }}>
              <span style={{ color: "var(--as-text-tertiary)" }}>policy:</span> tiered · 4× size ratio · max-overlapping 8 · write-amp ~ 5× (HNSW-tuned)
            </div>
          </Card2>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Card2 title="Quick actions">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className="as-btn as-btn--secondary as-btn--sm">Force checkpoint</button>
                <button className="as-btn as-btn--secondary as-btn--sm">Vacuum all</button>
                <button className="as-btn as-btn--secondary as-btn--sm">Reindex (selected)</button>
                <button className="as-btn as-btn--secondary as-btn--sm">Stage file-format migrate</button>
              </div>
            </Card2>
            <Card2 title="Force-rewrite · GDPR" subtitle="urgent-deletion path · gated" style={{ borderColor: "var(--as-warn)" }}>
              <p style={{ margin: 0, fontSize: 12, color: "var(--as-text-secondary)", lineHeight: 1.55 }}>
                <span style={{ color: "var(--as-text-primary)" }}>FORCE REWRITE</span> rebuilds files to physically remove tombstoned rows immediately, before next compaction. Used for right-to-erasure requests with regulatory deadlines.
              </p>
              <div className="as-input as-input--sm" style={{ marginTop: 10 }}>
                <input placeholder="table · users WHERE id IN (...)" />
              </div>
              <button className="as-btn as-btn--destructive as-btn--sm" style={{ marginTop: 10 }}>
                Stage FORCE REWRITE …
              </button>
            </Card2>
          </div>
        </div>
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D12 · CONFIG EDITOR
// =========================================================================
function ConfigEditor() {
  const rows = [
    ["storage.compaction.tier_ratio",     "4",        "default · 4",         "4",       "no",  "—"],
    ["query.work_mem",                    "256 MB",   "set by ravi · 6h",     "128 MB",  "no",  "session"],
    ["query.max_parallel_workers",        "8",        "default · 8",         "8",       "no",  "—"],
    ["embedding.default_concurrency",     "32",       "ll.conf · 32",        "16",      "no",  "—"],
    ["embedding.cache_size",              "2048 MB",  "ll.conf · 2048MB",    "1024 MB", "no",  "—"],
    ["wire.max_connections",              "1500",     "set by ravi · 12m",   "1000",    "yes", "restart-required · queued"],
    ["security.tls.min_version",          "1.3",      "ll.conf · 1.3",        "1.2",     "no",  "—"],
    ["security.api_key.bits",             "256",      "default · 256",        "256",     "no",  "—"],
    ["observability.slow_query_threshold","1000 ms",  "default · 1000 ms",    "1000 ms", "no",  "—"],
    ["observability.trace_sample_rate",   "0.01",     "ll.conf · 0.01",       "0.005",   "no",  "—"],
  ];
  return (
    <ClusterShell active="config" crumbs={["acme-prod", "Configuration"]}>
      <PageHeader
        eyebrow="ll.conf · validated · provenance tracked"
        title="Configuration"
        sub="Edit settings with full provenance — runtime SET, per-user override, ll.conf, env var, compiled default. Most settings apply without restart."
        right={<>
          <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="download" sz={13} /> Export ll.conf</button>
          <button className="as-btn as-btn--secondary as-btn--sm">Validate</button>
          <button className="as-btn as-btn--primary as-btn--sm">Apply changes</button>
        </>}
      />

      <div style={{ display: "flex", gap: 8, padding: "10px 28px", borderBottom: "1px solid var(--as-line-faint)", alignItems: "center" }}>
        <div className="as-input as-input--sm" style={{ width: 260 }}>
          <span style={{ color: "var(--as-text-tertiary)" }}><Ico n="search" sz={13} /></span>
          <input placeholder="filter settings…" />
        </div>
        <span className="as-chip as-chip--accent">all · 142</span>
        <span className="as-chip">storage</span>
        <span className="as-chip">query</span>
        <span className="as-chip">embedding</span>
        <span className="as-chip">security</span>
        <span className="as-chip">observability</span>
        <span className="as-chip">wire</span>
        <span style={{ flex: 1 }} />
        <span className="as-chip as-chip--warn">1 restart-required pending</span>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "0 28px" }}>
        <DataTable
          dense={false}
          cols={["Setting", "Effective", "Provenance", "Default", "Restart?", "Status"]}
          rows={rows.map(([k, v, prov, def, restart, status]) => [
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12 }}>{k}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 12, color: "var(--as-text-primary)" }}>{v}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-secondary)" }}>{prov}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)" }}>{def}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: restart === "yes" ? "var(--as-warn)" : "var(--as-text-tertiary)" }}>{restart}</span>,
            <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: status.includes("queued") ? "var(--as-warn)" : "var(--as-text-tertiary)" }}>{status}</span>,
          ])}
        />
      </div>
    </ClusterShell>
  );
}

// =========================================================================
// D13 · INTEGRATIONS
// =========================================================================
function Integrations() {
  const groups = [
    ["Monitoring", "Prometheus · Grafana · Datadog · New Relic", [
      ["Prometheus", "https://acme-prod.astrolabe.cloud/metrics", "configured", "var(--as-success)"],
      ["Grafana dashboards", "8 JSON · Query Perf, WAL, Embedding…", "available", "var(--as-text-tertiary)"],
      ["Datadog", "metrics forwarding", "configured", "var(--as-success)"],
      ["AlertManager", "rules.yaml · 14 rules", "available", "var(--as-text-tertiary)"],
    ]],
    ["Tracing", "OpenTelemetry · Jaeger · Tempo · Honeycomb", [
      ["OTel collector", "otel.acme.io:4317", "configured · 1% sample", "var(--as-success)"],
      ["Honeycomb", "direct exporter", "—", "var(--as-text-tertiary)"],
    ]],
    ["Logging", "Vector · Fluent Bit · Filebeat", [
      ["Vector", "sink to s3://acme-logs/ll", "configured", "var(--as-success)"],
    ]],
    ["SIEM", "Splunk · Sumo · Elastic", [
      ["Splunk HEC", "https://splunk.acme.io/hec", "configured · audit", "var(--as-success)"],
    ]],
    ["KMS", "AWS · GCP · Azure · Vault · file (testing)", [
      ["AWS KMS", "alias/ll-mek · us-west-2", "configured · MEK never persisted to disk", "var(--as-success)"],
    ]],
    ["Identity · v2", "SAML 2.0 · OIDC", [
      ["Okta", "—", "v2", "var(--as-warn)"],
    ]],
    ["Webhooks", "embedding failures · alerts · backups", [
      ["embedding-failures", "https://hooks.acme.io/ll-embed", "configured", "var(--as-success)"],
      ["backup-completed", "https://hooks.acme.io/ll-backup", "configured", "var(--as-success)"],
    ]],
    ["Notifications", "Slack · PagerDuty · Opsgenie · email", [
      ["Slack #db-alerts", "incoming-webhook", "configured", "var(--as-success)"],
      ["PagerDuty", "service P0-llp", "configured", "var(--as-success)"],
    ]],
  ];

  return (
    <ClusterShell active="integrations" crumbs={["acme-prod", "Integrations"]}>
      <PageHeader
        eyebrow="external systems · spec parts XV, XVII, XVIII"
        title="Integrations"
        sub="One screen for the rest of your stack. We meet you where you are — log shipping, tracing, KMS, paging — not where we'd prefer."
      />

      <div style={{ flex: 1, padding: "16px 28px", overflow: "auto", display: "flex", flexDirection: "column", gap: 14 }}>
        {groups.map(([title, sub, items]) => (
          <Card2 key={title} title={title} subtitle={sub} pad={false}>
            <div>
              {items.map(([n, ep, st, color], i) => (
                <div key={n} style={{ display: "grid", gridTemplateColumns: "200px 1fr auto auto", alignItems: "center", gap: 12, padding: "10px 16px", borderBottom: i < items.length - 1 ? "1px solid var(--as-line-faint)" : 0 }}>
                  <div>
                    <div style={{ fontSize: 13 }}>{n}</div>
                  </div>
                  <div style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color: "var(--as-text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ep}</div>
                  <span style={{ fontFamily: "var(--as-font-mono)", fontSize: 11, color }}>{st}</span>
                  <button className="as-btn as-btn--ghost as-btn--sm">{st === "v2" ? "Notify me" : st === "—" || st === "available" ? "Configure" : "Edit"}</button>
                </div>
              ))}
            </div>
          </Card2>
        ))}
      </div>
    </ClusterShell>
  );
}

window.SA.screens = Object.assign(window.SA.screens || {}, {
  EmbeddingPipeline, ModelRegistry, EmbeddingMigration, Backups, Replication,
  ClusterUsers, RBAC, RLS, ClusterAudit,
  Connectivity, Operations, ConfigEditor, Integrations,
});

```

## See also

- [Design tokens](../design-system.md) — type, color, spacing, radius, motion
- [Component reference](../components.md) — buttons, inputs, chips, cards, blocks, shells
- [Screen index](./README.md) — all 37 screens

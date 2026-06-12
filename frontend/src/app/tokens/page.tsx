/**
 * 10 · API tokens
 *
 * Programmatic access to management — provisioning, billing, members.
 * These tokens *cannot* run queries; database SQL credentials are
 * separate, at the cluster scope. The page header surfaces that
 * distinction.
 *
 * Layout: a newly-created token reveal pinned to the top with the
 * one-time hex string (so it can't be missed), and the active tokens
 * table beneath.
 */

"use client";

import { OrgShell } from "@/components/shells/OrgShell";
import { DataTable, Ico, PageHeader } from "@/components/atoms";
import { getTokens } from "@/lib/mock";

export default function ApiTokensPage() {
  const tokens = getTokens();

  return (
    <OrgShell active="tokens" crumbs={["acme", "API tokens"]}>
      <PageHeader
        eyebrow="management API · org scope"
        title="API tokens"
        sub="Programmatic access to provisioning, billing, members. Database SQL credentials live at the cluster scope — these tokens cannot run queries."
        right={
          <button
            type="button"
            className="as-btn as-btn--primary as-btn--sm"
            onClick={() => {
              console.info("[tokens] New token flow — coming in v2");
            }}
          >
            <Ico name="plus" size={13} /> New token
          </button>
        }
      />

      <div
        style={{
          flex: 1,
          padding: "16px 28px",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {/* Newly created token reveal */}
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">
                Just created — copy now, you won&apos;t see this again.
              </h3>
            </div>
            <span className="as-chip as-chip--accent">shown once</span>
          </header>
          <div className="as-card-body">
            <div
              className="as-block-code"
              style={{
                padding: "14px 16px",
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 12,
              }}
            >
              <span style={{ color: "var(--as-text-tertiary)" }}>
                ll_mgmt_
              </span>
              <span style={{ color: "var(--as-text-primary)" }}>
                v1_4Aj9KqBp8z2X_W1tCm
              </span>
              <span style={{ color: "var(--as-text-secondary)" }}>
                nQ6Lh8sR3v_Yu2dEf9Gp7HxJk0Ba
              </span>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                className="as-btn as-btn--ghost as-btn--sm"
                onClick={() => {
                  console.info("[tokens] copy token to clipboard (v2)");
                }}
                aria-label="Copy token to clipboard (v2)"
              >
                <Ico name="copy" size={12} /> Copy
              </button>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginTop: 10,
                fontSize: 12,
                color: "var(--as-text-secondary)",
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  border: "1.5px solid var(--as-line-strong)",
                  borderRadius: 3,
                }}
              />
              I&apos;ve saved this token in a safe place.
            </div>
          </div>
        </section>

        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Active tokens · {tokens.length}</h3>
            </div>
          </header>
          <div style={{ padding: "0 0 4px" }}>
            <DataTable
              cols={[
                { key: "name", label: "Name", width: "minmax(160px, 1.2fr)" },
                { key: "scopes", label: "Scopes", width: "minmax(220px, 2fr)" },
                { key: "by", label: "Created by", width: "120px" },
                { key: "used", label: "Last used", width: "120px" },
                { key: "exp", label: "Expires", width: "150px" },
              ]}
              rows={tokens.map((t) => ({
                name: (
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      color: "var(--as-text-primary)",
                    }}
                  >
                    {t.name}
                  </span>
                ),
                scopes: (
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 11,
                      color: "var(--as-text-secondary)",
                    }}
                  >
                    {t.scopes}
                  </span>
                ),
                by: <span style={{ fontSize: 12 }}>{t.createdBy}</span>,
                used: (
                  <span
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 11,
                      color: "var(--as-text-tertiary)",
                    }}
                  >
                    {t.lastUsed}
                  </span>
                ),
                exp: (
                  <span
                    className={`as-chip ${
                      t.expired ? "as-chip--critical" : ""
                    }`}
                  >
                    {t.expires}
                  </span>
                ),
              }))}
            />
          </div>
        </section>
      </div>
    </OrgShell>
  );
}

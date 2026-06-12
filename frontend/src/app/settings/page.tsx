/**
 * 17 · Org settings
 *
 * The org-level configuration page. The console surfaces two
 * classes of settings: org-wide (this page) and per-cluster
 * (ClusterShell → Config). This page is the lower-stakes
 * counterpart — name, defaults, retention, notifications,
 * deletion.
 *
 * Layout: 5 form sections stacked vertically — Identity, Defaults,
 * Retention, Notifications, Danger zone. Each section is a
 * 2-column label/control list, like the cluster config screen,
 * but for org-scope knobs.
 *
 * Server Component — no client state. Inputs are readOnly in v1;
 * wire up the form submit when the management API is ready.
 */

import { OrgShell } from "@/components/shells/OrgShell";
import { PageHeader } from "@/components/atoms";

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
  color: "var(--as-text-tertiary)",
};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "180px 1fr",
        gap: 16,
        alignItems: "baseline",
        padding: "10px 0",
        borderBottom: "1px solid var(--as-line-faint)",
      }}
    >
      <div>
        <div
          className="as-eyebrow"
          style={{ color: "var(--as-text-secondary)" }}
        >
          {label}
        </div>
        {hint && (
          <div style={{ fontSize: 11, color: "var(--as-text-tertiary)", marginTop: 2 }}>
            {hint}
          </div>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Section({
  title,
  description,
  children,
  tone = "neutral",
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  tone?: "neutral" | "warn";
}): React.ReactElement {
  return (
    <section
      className="as-card"
      style={
        tone === "warn"
          ? { borderColor: "var(--as-warn)" }
          : undefined
      }
    >
      <header className="as-card-head">
        <div>
          <h3
            className="as-card-title"
            style={
              tone === "warn"
                ? { color: "var(--as-warn)" }
                : undefined
            }
          >
            {title}
          </h3>
          {description && (
            <div className="as-card-subtitle">{description}</div>
          )}
        </div>
      </header>
      <div className="as-card-body">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  return (
    <OrgShell active="settings" crumbs={["acme", "Settings"]}>
      <PageHeader
        eyebrow="org-scope · applied to every cluster · cluster overrides win"
        title="Settings"
        sub="Org-wide defaults. Cluster-level settings (under the cluster sidebar) override these — change the cluster setting to deviate from the org default."
        right={
          <button
            className="as-btn as-btn--secondary as-btn--sm"
            disabled
            aria-disabled="true"
            style={{ opacity: 0.5 }}
          >
            Save changes (v2)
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
        <Section
          title="Identity"
          description="The org slug, display name, and contact emails. Slug cannot be changed without a data migration."
        >
          <Field label="Org slug" hint="URL-safe, lowercase, cannot be changed in v1">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="acme" />
            </div>
          </Field>
          <Field label="Display name" hint="appears in headers and emails">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="Acme Inc." />
            </div>
          </Field>
          <Field label="Billing email">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="billing@acme.io" />
            </div>
          </Field>
          <Field label="Security contact" hint="where alerts & disclosure emails go">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="security@acme.io" />
            </div>
          </Field>
        </Section>

        <Section
          title="Defaults"
          description="New clusters inherit these. Editing a default does not retroactively change existing clusters."
        >
          <Field label="Region">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="AWS · us-west-2" />
            </div>
          </Field>
          <Field label="Cloud">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="AWS" />
            </div>
          </Field>
          <Field label="Shape">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="Prod-M · 16 vCPU · 64 GB" />
            </div>
          </Field>
          <Field label="Embedding model" hint="for new columns, can be overridden per column">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="openai/text-3-large@v1 · 1536d" />
            </div>
          </Field>
        </Section>

        <Section
          title="Retention"
          description="How long the org keeps backups, audit, and embedding API logs."
        >
          <Field label="Backups">
            <div className="as-input as-input--sm" style={{ maxWidth: 220 }}>
              <input readOnly defaultValue="30 days hot · 180 days cold" />
            </div>
          </Field>
          <Field label="Audit log">
            <div className="as-input as-input--sm" style={{ maxWidth: 220 }}>
              <input readOnly defaultValue="1 year · Enterprise" />
            </div>
          </Field>
          <Field label="PITR window">
            <div className="as-input as-input--sm" style={{ maxWidth: 220 }}>
              <input readOnly defaultValue="7 days WAL" />
            </div>
          </Field>
          <Field label="Embedding API logs" hint="pass-through call records, not source text">
            <div className="as-input as-input--sm" style={{ maxWidth: 220 }}>
              <input readOnly defaultValue="90 days" />
            </div>
          </Field>
        </Section>

        <Section
          title="Notifications"
          description="Where alerts, billing events, and security disclosures go."
        >
          <Field label="Default channel">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="email + webhook (Slack #db-alerts)" />
            </div>
          </Field>
          <Field label="Pager-duty rotation" hint="only wakes the on-call for SEV-1">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="enabled · acme-data-primary" />
            </div>
          </Field>
          <Field label="Weekly digest" hint="Monday 09:00 PT to billing + security contacts">
            <div className="as-input as-input--sm" style={{ maxWidth: 320 }}>
              <input readOnly defaultValue="enabled" />
            </div>
          </Field>
        </Section>

        <Section
          title="Danger zone"
          description="Destructive actions. Each requires re-auth + a typed reason."
          tone="warn"
        >
          <Field
            label="Transfer ownership"
            hint="move the entire org under another account"
          >
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="as-btn as-btn--ghost as-btn--sm"
                disabled
                style={{ opacity: 0.5 }}
              >
                Start transfer
              </button>
            </div>
          </Field>
          <Field
            label="Delete org"
            hint="destroys every cluster, audit log, and token · 30-day soft-delete"
          >
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="as-btn as-btn--destructive as-btn--sm"
                disabled
                style={{ opacity: 0.5 }}
              >
                Delete org
              </button>
            </div>
          </Field>
          <div
            style={{
              marginTop: 8,
              fontSize: 11.5,
              color: "var(--as-text-tertiary)",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span style={mono}>audit_destructive_actions</span>
            <span aria-hidden>·</span>
            <span>
              every destructive action is logged with reason · requires
              re-auth
            </span>
          </div>
        </Section>
      </div>
    </OrgShell>
  );
}

/**
 * 14 · SSO configuration
 *
 * v2-stub screen for SSO. The console auth surface itself is email +
 * password via NextAuth in v1 — the SSO path lands with the v2
 * identity layer (SAML 2.0 + OIDC). This page exists now so the
 * sidebar link resolves, and so an operator can see what's coming
 * (and what to do meanwhile).
 *
 * Renders:
 *   - a 3-card row of IdP options (Okta · Azure AD · Google · Generic OIDC)
 *   - the current "v1" status block (email + password, MFA via TOTP/WebAuthn)
 *   - a dashed "what v2 unlocks" panel
 */

import { OrgShell } from "@/components/shells/OrgShell";
import { Ico, PageHeader } from "@/components/atoms";

const IDPS: ReadonlyArray<{
  readonly name: string;
  readonly kind: "SAML 2.0" | "OIDC";
  readonly hint: string;
}> = [
  { name: "Okta", kind: "SAML 2.0", hint: "most common for enterprise tenants" },
  { name: "Azure AD / Entra", kind: "OIDC", hint: "Microsoft 365 shops" },
  { name: "Google Workspace", kind: "OIDC", hint: "google identity, simple metadata" },
  { name: "Generic OIDC", kind: "OIDC", hint: "any compliant IdP" },
];

const mono: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 11,
  color: "var(--as-text-tertiary)",
};

export default function SsoPage() {
  return (
    <OrgShell active="sso" crumbs={["acme", "SSO v2"]}>
      <PageHeader
        eyebrow="coming in v2 · email + password meanwhile"
        title="Single sign-on"
        sub="SAML 2.0 + OIDC ship with the v2 identity layer. Until then, console auth is email + password with mandatory TOTP or WebAuthn MFA."
        right={
          <button
            className="as-btn as-btn--secondary as-btn--sm"
            disabled
            style={{ opacity: 0.5 }}
            aria-disabled="true"
          >
            Configure IdP (v2)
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
        <section className="as-card">
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Supported IdPs · v2</h3>
              <div className="as-card-subtitle">
                metadata import · 10-minute setup · SCIM auto-provisioning
              </div>
            </div>
          </header>
          <div
            className="as-card-body"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 12,
            }}
          >
            {IDPS.map((idp) => (
              <div
                key={idp.name}
                style={{
                  padding: 14,
                  border: "1px solid var(--as-line)",
                  borderRadius: "var(--as-radius-sm)",
                  background: "var(--as-surface-2)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span
                    aria-hidden
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 4,
                      background: "var(--as-line-faint)",
                      display: "grid",
                      placeItems: "center",
                      fontFamily: "var(--as-font-mono)",
                      fontSize: 11,
                      color: "var(--as-text-secondary)",
                    }}
                  >
                    {idp.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--as-font-sans)",
                      fontSize: 13.5,
                      color: "var(--as-text-primary)",
                    }}
                  >
                    {idp.name}
                  </span>
                  <span style={{ flex: 1 }} />
                  <span className="as-chip" style={{ fontSize: 10 }}>
                    {idp.kind}
                  </span>
                </div>
                <div
                  style={{
                    ...mono,
                    marginTop: 8,
                    color: "var(--as-text-tertiary)",
                  }}
                >
                  {idp.hint}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          className="as-card"
          style={{
            borderColor: "var(--as-warn)",
            background:
              "color-mix(in srgb, var(--as-warn) 4%, transparent)",
          }}
        >
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">Today · v1 auth</h3>
              <div className="as-card-subtitle">
                email + password · mandatory TOTP or WebAuthn · 90-day
                credential rotation
              </div>
            </div>
            <span className="as-chip as-chip--warn">v1</span>
          </header>
          <div
            className="as-card-body"
            style={{ display: "flex", flexDirection: "column", gap: 10 }}
          >
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                color: "var(--as-text-secondary)",
                fontSize: 12.5,
                lineHeight: 1.7,
              }}
            >
              <li>
                Credentials are bcrypt-hashed at rest
                (<code style={{ fontFamily: "var(--as-font-mono)" }}>$2b$10$…</code>), never stored in
                plaintext.
              </li>
              <li>
                Every account requires MFA — TOTP or WebAuthn, passwordless
                email-only sign-in is not offered.
              </li>
              <li>
                Brute-force backoff kicks in at 5 failures within 1 minute
                from the same source IP.
              </li>
              <li>
                Session tokens are JWT (NextAuth), 30-day rolling expiry,
                invalidated on password change.
              </li>
            </ul>
          </div>
        </section>

        <section
          className="as-card"
          style={{
            borderStyle: "dashed",
            borderColor: "var(--as-line-strong)",
          }}
        >
          <header className="as-card-head">
            <div>
              <h3 className="as-card-title">What v2 unlocks</h3>
              <div className="as-card-subtitle">
                behind the v2 identity layer
              </div>
            </div>
          </header>
          <div
            className="as-card-body"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
            }}
          >
            <Bullet title="SCIM 2.0 auto-provisioning">
              Lifecycle hooks in your IdP instantly create / disable /
              re-role console members.
            </Bullet>
            <Bullet title="Just-in-time groups">
              Map IdP groups to Astrolabe roles on sign-in. No more
              "add to engineering team" tickets.
            </Bullet>
            <Bullet title="Step-up auth for sensitive actions">
              Force a fresh SSO re-auth before destructive operations
              (delete cluster, revoke token, change billing).
            </Bullet>
            <Bullet title="Per-session audit">
              Every console action attributes to the SSO subject id, not
              a local user — audit is clean across rotation.
            </Bullet>
          </div>
        </section>
      </div>
    </OrgShell>
  );
}

function Bullet({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      style={{
        padding: 12,
        border: "1px solid var(--as-line-faint)",
        borderRadius: "var(--as-radius-sm)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          marginBottom: 4,
        }}
      >
        <span style={{ color: "var(--as-accent)" }}>
          <Ico name="check" size={11} />
        </span>
        <span
          style={{
            fontSize: 12.5,
            color: "var(--as-text-primary)",
            fontWeight: "var(--as-weight-medium)",
          }}
        >
          {title}
        </span>
      </div>
      <div
        style={{
          fontSize: 11.5,
          color: "var(--as-text-secondary)",
          lineHeight: 1.55,
        }}
      >
        {children}
      </div>
    </div>
  );
}

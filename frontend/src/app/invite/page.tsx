/**
 * W4.3 · Invitation acceptance
 * ----------------------------------------------------------------------------
 * Pre-auth screen #3 of 4. Single column. The inviter's name + role
 * sit in a small avatar-row card; below, a tight form to set a
 * password (the email is pre-filled and verified).
 *
 * Spec: `Frontend/frontendDocs/AstrolobeDocs/screens/03-invitation.md`
 * Shell: `AuthShell` (single-column).
 * Auth:  Server Component. We read `?token=<invite-code>` from the
 *        URL (Next.js 16 — `searchParams` is a Promise) and surface it
 *        in the field. Token validation against the real invite store
 *        arrives in a later milestone; for now the route just renders
 *        the form pre-populated with the token. The submit is a normal
 *        POST to a route handler (added in a later task) that mints
 *        a session and redirects into the console.
 */
import Link from "next/link";

import AuthShell from "@/components/shells/AuthShell";
import { Mark } from "@/components/atoms/Mark";
import { Ico } from "@/components/atoms/Ico";

/** Page props — Next.js 16 surfaces `searchParams` as a Promise. */
interface PageProps {
  searchParams: Promise<{
    token?: string | string[];
    org?: string | string[];
    inviter?: string | string[];
    role?: string | string[];
  }>;
}

function first(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/** Two-letter monogram for the avatar. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first0 = parts[0];
  const last0 = parts[parts.length - 1];
  if (!first0) return "??";
  if (parts.length === 1 || first0 === last0) {
    return first0.slice(0, 2).toUpperCase();
  }
  return (first0.charAt(0) + (last0 ?? first0).charAt(0)).toUpperCase();
}

export default async function InvitePage({ searchParams }: PageProps) {
  const params = await searchParams;

  const token = first(params.token) ?? "";
  const org = first(params.org) ?? "acme";
  const inviter = first(params.inviter) ?? "Maya Okonkwo";
  const inviterEmail = "maya@acme.io";
  const role = first(params.role) ?? "Cluster operator";
  const inviteeEmail = "you@acme.io";

  // Static ids — server components cannot use React hooks like useId().
  const emailId = "invite-email";
  const tokenId = "invite-token";
  const passwordId = "invite-password";

  return (
    <AuthShell>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Mark size={26} />
        <span
          style={{
            fontFamily: "var(--as-font-display)",
            fontSize: 18,
            fontWeight: 500,
            color: "var(--as-text-primary)",
          }}
        >
          Astrolabe
        </span>
      </div>

      <div
        className="as-card"
        style={{
          padding: 24,
          background: "var(--as-surface-1)",
        }}
      >
        <div className="as-eyebrow" style={{ marginBottom: 10 }}>
          Invitation
        </div>
        <h2
          style={{
            margin: 0,
            fontFamily: "var(--as-font-display)",
            fontSize: 22,
            fontWeight: 500,
            letterSpacing: "-0.012em",
            lineHeight: 1.25,
            color: "var(--as-text-primary)",
          }}
        >
          <span style={{ color: "var(--as-text-secondary)" }}>
            {inviter}
          </span>{" "}
          invited you to&nbsp;
          <span
            style={{
              fontFamily: "var(--as-font-mono)",
              fontSize: 18,
              background: "var(--as-surface-2)",
              padding: "1px 6px",
              borderRadius: "var(--as-radius-xs)",
            }}
          >
            {org}
          </span>{" "}
          on Astrolabe.
        </h2>

        <div
          style={{
            marginTop: 18,
            padding: "12px 14px",
            border: "1px solid var(--as-line-faint)",
            borderRadius: "var(--as-radius-md)",
            background: "var(--as-surface-2)",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 32,
              height: 32,
              borderRadius: "var(--as-radius-full)",
              background: "var(--as-surface-3)",
              display: "grid",
              placeItems: "center",
              fontFamily: "var(--as-font-mono)",
              fontSize: 12,
              color: "var(--as-text-secondary)",
              flex: "0 0 auto",
            }}
          >
            {initials(inviter)}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              lineHeight: 1.2,
              flex: 1,
              minWidth: 0,
            }}
          >
            <span style={{ fontSize: 13 }}>{inviter} · org owner</span>
            <span
              style={{
                fontFamily: "var(--as-font-mono)",
                fontSize: 11,
                color: "var(--as-text-tertiary)",
              }}
            >
              {inviterEmail} · sent 2 hours ago
            </span>
          </div>
          <span className="as-chip as-chip--accent">{role}</span>
        </div>

        {/* NOTE: This is a server-rendered form. The actual submit handler
            (POST → mint session → redirect) is wired in a later milestone;
            for now the form's `action` is `#` so a normal browser submit
            will round-trip to this same page (no JS required, no auth
            state to lose). */}
        <form
          method="post"
          action="#"
          style={{
            marginTop: 18,
            display: "flex",
            flexDirection: "column",
            gap: 11,
          }}
        >
          {/* Hidden token field — pre-filled from ?token=... */}
          <input type="hidden" name="token" value={token} />

          <div className="as-field">
            <label htmlFor={emailId} className="as-label">
              Email
            </label>
            <div className="as-input">
              <input
                id={emailId}
                name="email"
                type="email"
                defaultValue={inviteeEmail}
                disabled
                readOnly
                style={{ color: "var(--as-text-secondary)" }}
                aria-readonly="true"
              />
              <span
                className="as-input-affix"
                style={{ color: "var(--as-success)" }}
                aria-label="Verified"
              >
                <Ico name="check" size={13} />
              </span>
            </div>
          </div>

          <div className="as-field">
            <label htmlFor={tokenId} className="as-label">
              Invitation code
            </label>
            <div className="as-input as-input--mono">
              <input
                id={tokenId}
                name="code"
                type="text"
                defaultValue={token}
                placeholder="inv_••••••••"
                spellCheck={false}
                autoComplete="off"
                required
              />
            </div>
          </div>

          <div className="as-field">
            <label htmlFor={passwordId} className="as-label">
              Set a password
            </label>
            <div className="as-input">
              <input
                id={passwordId}
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="8+ characters"
                minLength={8}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="as-btn as-btn--primary as-btn--lg"
            style={{ marginTop: 4 }}
          >
            Accept invitation <Ico name="arrow_r" size={14} />
          </button>
        </form>
      </div>

      <div
        style={{
          fontSize: 11,
          color: "var(--as-text-tertiary)",
          textAlign: "center",
        }}
      >
        Already have an Astrolabe account?{" "}
        <Link
          href="/login"
          style={{
            textDecoration: "underline",
            textUnderlineOffset: 2,
          }}
        >
          Sign in instead
        </Link>{" "}
        — we&apos;ll merge the invite.
      </div>
    </AuthShell>
  );
}

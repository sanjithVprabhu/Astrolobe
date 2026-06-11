/**
 * W4.1 · Sign in
 * ----------------------------------------------------------------------------
 * Pre-auth screen #1 of 4. Email + password form, with SSO v2 marked
 * honestly as disabled (the brand's "no fake buttons" rule).
 *
 * Spec: `Frontend/frontendDocs/AstrolobeDocs/screens/01-sign-in.md`
 * Shell: `AuthShell` (single-column, 380px max).
 * Auth:  NextAuth v5 credentials provider via `signIn` from
 *        `next-auth/react` (the client-side twin of the server
 *        `signIn` re-exported by `frontend/src/auth.ts`).
 *
 * - On submit, calls `signIn("credentials", { email, password,
 *   redirect: false })`. The result is a `{ ok, error, status, url }`
 *   envelope — on `!ok` we surface a friendly inline error.
 * - On success, the proxy's `authorized` callback (see `auth.ts`)
 *   redirects signed-in users away from `/login` toward `/dashboard`,
 *   so we just push the user to `/dashboard` ourselves.
 * - The "Continue with SSO" button is intentionally disabled with a
 *   `v2` chip — it never claimed a feature we don't ship.
 */
"use client";

import { useState, useId, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";

import AuthShell from "@/components/shells/AuthShell";
import { Ico } from "@/components/atoms/Ico";

/** Friendly copy for the known NextAuth credentials errors. */
function describeError(code: string | null | undefined): string {
  if (!code) return "Something went wrong. Try again.";
  switch (code) {
    case "CredentialsSignin":
      return "Email or password didn't match. Try again.";
    case "Configuration":
      return "Auth is misconfigured on the server. Contact support.";
    default:
      return "Couldn't sign you in. Check your details and try again.";
  }
}

export default function LoginPage() {
  const router = useRouter();

  // Stable, accessible id pairing for label ↔ input.
  const emailId = useId();
  const passwordId = useId();
  const errorId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /**
   * Submit handler. Validates locally (presence only — the server is
   * the source of truth on credentials) then calls NextAuth.
   */
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (!res || res.error) {
        setError(describeError(res?.error));
        return;
      }

      // Success — let the proxy's `authorized` callback take it from here.
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      {/* Headline block — the brand's first impression ------------------------ */}
      <div>
        <div className="as-eyebrow" style={{ marginBottom: 8 }}>
          Sign in
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: "var(--as-font-display)",
            fontSize: 30,
            fontWeight: 500,
            letterSpacing: "-0.018em",
            lineHeight: 1.15,
            color: "var(--as-text-primary)",
          }}
        >
          Welcome back.&nbsp;
          <em
            className="as-italic"
            style={{
              color: "var(--as-text-secondary)",
            }}
          >
            your snapshot is waiting.
          </em>
        </h1>
      </div>

      {/* Form ------------------------------------------------------------------ */}
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
        aria-describedby={error ? errorId : undefined}
      >
        <div className="as-field">
          <label htmlFor={emailId} className="as-label">
            Email
          </label>
          <div className="as-input">
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sasha@acme.io"
              aria-invalid={error ? "true" : undefined}
            />
          </div>
        </div>

        <div className="as-field">
          <label
            htmlFor={passwordId}
            className="as-label"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <span>Password</span>
            {/* Decorative for now — wire to a reset flow in a later task. */}
            <span
              style={{
                color: "var(--as-text-tertiary)",
                textTransform: "none",
                letterSpacing: 0,
                fontFamily: "var(--as-font-sans)",
              }}
            >
              Forgot?
            </span>
          </label>
          <div className="as-input">
            <input
              id={passwordId}
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              aria-invalid={error ? "true" : undefined}
            />
          </div>
        </div>

        {error && (
          <div
            id={errorId}
            role="alert"
            className="as-help as-help--error"
            style={{ marginTop: 2 }}
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          className="as-btn as-btn--primary as-btn--lg"
          style={{ width: "100%", marginTop: 4 }}
          disabled={submitting}
          data-loading={submitting || undefined}
        >
          Continue <Ico name="arrow_r" size={14} />
        </button>

        {/* "or" divider — two hairlines flanking the mono label ---------------- */}
        <div
          aria-hidden="true"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            color: "var(--as-text-tertiary)",
            fontFamily: "var(--as-font-mono)",
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.16em",
            margin: "8px 0",
          }}
        >
          <span
            style={{
              flex: 1,
              height: 1,
              background: "var(--as-line-faint)",
            }}
          />
          or
          <span
            style={{
              flex: 1,
              height: 1,
              background: "var(--as-line-faint)",
            }}
          />
        </div>

        <button
          type="button"
          className="as-btn as-btn--secondary"
          style={{ width: "100%", position: "relative" }}
          disabled
          aria-disabled="true"
          title="SAML 2.0 / OIDC arrives in v2"
        >
          <Ico name="lock" size={13} />
          Continue with SSO
          <span
            className="as-chip"
            style={{
              marginLeft: "auto",
              fontSize: 10,
              padding: "0 6px",
            }}
          >
            v2
          </span>
        </button>
        <div
          style={{
            fontSize: 11,
            color: "var(--as-text-tertiary)",
            textAlign: "center",
          }}
        >
          SAML 2.0 / OIDC arrives in v2 — v1 customers use email + MFA.
        </div>
      </form>

      {/* Footer link to /signup ---------------------------------------------- */}
      <div
        style={{
          borderTop: "1px solid var(--as-line-faint)",
          paddingTop: 14,
          fontSize: 12,
          color: "var(--as-text-tertiary)",
          textAlign: "center",
        }}
      >
        No account yet?{" "}
        <Link
          href="/signup"
          style={{
            color: "var(--as-text-secondary)",
            textDecoration: "underline",
            textUnderlineOffset: 3,
          }}
        >
          Create an organization →
        </Link>
      </div>
    </AuthShell>
  );
}

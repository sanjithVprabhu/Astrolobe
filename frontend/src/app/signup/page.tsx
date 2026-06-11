/**
 * W4.2 · Sign up — create organization
 * ----------------------------------------------------------------------------
 * Pre-auth screen #2 of 4. Two-column layout: editorial headline on the
 * left, a contained form card on the right. The org slug surfaces as
 * `<slug>.astrolabe.cloud` via the `as-input-affix` slot so the buyer
 * sees the URL they'll be living at.
 *
 * Spec: `Frontend/frontendDocs/AstrolobeDocs/screens/02-sign-up.md`
 * Shell: `AuthShell` with `showBrand={false}` (the brand is in the left
 *        column, not the shell header) and `maxWidth={880}` to fit the
 *        two-column grid (440 + 360 + 56 gap).
 * Auth:  POSTs to `/api/auth/signup` (which calls `createUser` from
 *        `@/lib/auth/userStore`), then calls NextAuth's `signIn` to
 *        mint a session and redirect into the onboarding wizard.
 */
"use client";

import { useState, useId, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";

import AuthShell from "@/components/shells/AuthShell";
import { Mark } from "@/components/atoms/Mark";
import { Ico } from "@/components/atoms/Ico";

/** Slug rule: lowercase letters, digits, hyphens. Must start with a letter. */
const SLUG_RE = /^[a-z][a-z0-9-]*$/;

/** Convert a free-text org name into a slug candidate (lowercase, hyphenated). */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function SignupPage() {
  const router = useRouter();

  const orgNameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();
  const errorId = useId();

  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Derived slug — what the buyer will live at.
  const slug = slugify(orgName);
  const slugValid = slug.length >= 2 && SLUG_RE.test(slug);

  /**
   * Submit handler. Validates client-side (cheap, instant feedback),
   * then calls the signup API, then signs in. On any failure the error
   * is surfaced inline — no console.log, no silent failure.
   */
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!orgName.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Fill in every field to continue.");
      return;
    }
    if (!slugValid) {
      setError(
        "Organization name needs at least 2 letters, digits, or hyphens (start with a letter).",
      );
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Create the user record (the server hashes + persists).
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          name: orgName.trim(),
          confirmPassword,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(body?.error ?? "Couldn't create the account. Try again.");
        return;
      }

      // 2. Sign in immediately so the user lands authenticated.
      const sign = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });
      if (!sign || sign.error) {
        // Account exists, sign-in failed (rare — wrong password, network).
        setError(
          "Account created, but sign-in failed. Try signing in directly.",
        );
        return;
      }

      // 3. New user → straight into the onboarding wizard.
      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell showBrand={false} maxWidth={880}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "440px 360px",
          gap: 56,
          alignItems: "center",
        }}
      >
        {/* Left — brand + editorial headline --------------------------------- */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <Mark size={28} />
            <span
              style={{
                fontFamily: "var(--as-font-display)",
                fontSize: 22,
                fontWeight: 500,
                letterSpacing: "-0.012em",
                color: "var(--as-text-primary)",
              }}
            >
              Astrolabe
            </span>
          </div>
          <h1
            style={{
              margin: 0,
              fontFamily: "var(--as-font-display)",
              fontSize: 40,
              fontWeight: 500,
              letterSpacing: "-0.022em",
              lineHeight: 1.1,
              color: "var(--as-text-primary)",
            }}
          >
            One substrate.
            <br />
            <em
              className="as-italic"
              style={{ color: "var(--as-text-secondary)" }}
            >
              one cost model, one WAL.
            </em>
          </h1>
          <p
            style={{
              marginTop: 18,
              color: "var(--as-text-secondary)",
              fontSize: 14,
              lineHeight: 1.55,
              maxWidth: 400,
            }}
          >
            Sub-100&nbsp;ms hybrid queries across relational, vector,
            full-text, and graph — provisioned in two minutes, billed by
            what you actually use.
          </p>
          <div
            className="as-eyebrow"
            style={{ marginTop: 24, color: "var(--as-text-tertiary)" }}
          >
            2 min to first query · sample dataset included
          </div>
        </div>

        {/* Right — the form card --------------------------------------------- */}
        <div
          className="as-card"
          style={{
            padding: 22,
            background: "var(--as-surface-1)",
          }}
        >
          <div className="as-eyebrow" style={{ marginBottom: 8 }}>
            Create organization
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: "var(--as-font-display)",
              fontSize: 18,
              fontWeight: 500,
              color: "var(--as-text-primary)",
            }}
          >
            Start your account
          </h2>

          <form
            onSubmit={handleSubmit}
            noValidate
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 11,
              marginTop: 16,
            }}
            aria-describedby={error ? errorId : undefined}
          >
            <div className="as-field">
              <label htmlFor={orgNameId} className="as-label">
                Organization name
              </label>
              <div className="as-input">
                <input
                  id={orgNameId}
                  name="orgName"
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Acme"
                  autoComplete="organization"
                  aria-invalid={error ? "true" : undefined}
                />
                <span
                  className="as-input-affix"
                  style={{ color: "var(--as-text-tertiary)" }}
                >
                  {slugValid ? `${slug}.astrolabe.cloud` : ".astrolabe.cloud"}
                </span>
              </div>
            </div>

            <div className="as-field">
              <label htmlFor={emailId} className="as-label">
                Work email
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
              <label htmlFor={passwordId} className="as-label">
                Password
              </label>
              <div className="as-input">
                <input
                  id={passwordId}
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8+ characters"
                  aria-invalid={error ? "true" : undefined}
                />
              </div>
            </div>

            <div className="as-field">
              <label htmlFor={confirmId} className="as-label">
                Confirm password
              </label>
              <div className="as-input">
                <input
                  id={confirmId}
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat the password"
                  aria-invalid={error ? "true" : undefined}
                />
              </div>
            </div>

            {error && (
              <div
                id={errorId}
                role="alert"
                className="as-help as-help--error"
                style={{ marginTop: -2 }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="as-btn as-btn--primary as-btn--lg"
              style={{ marginTop: 6 }}
              disabled={submitting}
              data-loading={submitting || undefined}
            >
              Create organization <Ico name="arrow_r" size={14} />
            </button>
            <div
              style={{
                fontSize: 11,
                color: "var(--as-text-tertiary)",
                textAlign: "center",
                marginTop: 2,
              }}
            >
              By continuing you agree to the{" "}
              <span
                style={{
                  textDecoration: "underline",
                  textUnderlineOffset: 2,
                }}
              >
                terms
              </span>
              .
            </div>
          </form>
        </div>
      </div>

      {/* Below the grid — link back to /login -------------------------------- */}
      <div
        style={{
          fontSize: 12,
          color: "var(--as-text-tertiary)",
          textAlign: "center",
        }}
      >
        Already have an Astrolabe account?{" "}
        <Link
          href="/login"
          style={{
            color: "var(--as-text-secondary)",
            textDecoration: "underline",
            textUnderlineOffset: 3,
          }}
        >
          Sign in →
        </Link>
      </div>
    </AuthShell>
  );
}

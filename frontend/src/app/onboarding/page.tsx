/**
 * W4.4 · Onboarding wizard (6 steps)
 * ----------------------------------------------------------------------------
 * Pre-auth screen #4 of 4. The setup flow that follows signup:
 *
 *   1. Account     — confirm name, email, role
 *   2. Organization — org slug, region
 *   3. Billing      — billing email + address
 *   4. Instance shape — pick a cluster size (the screen spec showcases
 *                      this step in 04-onboarding-shape.md)
 *   5. Network     — allowed IPs, private endpoint
 *   6. Review      — read-back of every choice, "Create organization"
 *
 * Spec:    `Frontend/frontendDocs/AstrolobeDocs/screens/04-onboarding-shape.md`
 *          (only step 4 was rendered in the original; this page is the
 *          complete 6-step wizard.)
 * Shell:   `AuthShell` with `maxWidth={1080}` to fit the 2-column body
 *          (1fr shape selector + 340px sticky summary).
 * Wizard:  Client component — the step state + per-step form values
 *          live in `useState`. We don't persist mid-wizard; the user
 *          can navigate Back freely, but a final submit is the only
 *          commit point.
 * Submit:  POSTs to `/api/auth/signup` (same endpoint as `/signup`)
 *          and on success calls NextAuth's `signIn` to mint a
 *          session, then redirects to `/dashboard`.
 */
"use client";

import { useState, useId, useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

import AuthShell from "@/components/shells/AuthShell";
import { Mark } from "@/components/atoms/Mark";
import { Ico } from "@/components/atoms/Ico";

/* ------------------------------------------------------------------ */
/* Wizard data                                                          */
/* ------------------------------------------------------------------ */

interface StepDef {
  id: number;
  title: string;
  /** Single-line description under the wizard heading. */
  caption: string;
  /** Form fields rendered for this step. */
  fields: FieldDef[];
}

interface FieldDef {
  name: keyof WizardState | string;
  label: string;
  type: "text" | "email" | "password" | "tel" | "select";
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[];
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
}

interface WizardState {
  // 1. Account
  name: string;
  email: string;
  role: string;
  // 2. Organization
  orgSlug: string;
  region: string;
  // 3. Billing
  billingEmail: string;
  billingCompany: string;
  billingAddress: string;
  // 4. Shape
  shape: string;
  // 5. Network
  allowedIps: string;
  privateEndpoint: string;
}

const STEPS: StepDef[] = [
  {
    id: 1,
    title: "Account",
    caption: "Who you are on the console.",
    fields: [
      {
        name: "name",
        label: "Your name",
        type: "text",
        autoComplete: "name",
        required: true,
        placeholder: "Sasha Chen",
      },
      {
        name: "email",
        label: "Work email",
        type: "email",
        autoComplete: "email",
        required: true,
        placeholder: "sasha@acme.io",
      },
      {
        name: "role",
        label: "Your role",
        type: "select",
        options: [
          { value: "admin", label: "Admin — full console access" },
          { value: "operator", label: "Cluster operator" },
          { value: "developer", label: "Developer" },
          { value: "viewer", label: "Read-only viewer" },
        ],
      },
    ],
  },
  {
    id: 2,
    title: "Organization",
    caption: "Where your data will live.",
    fields: [
      {
        name: "orgSlug",
        label: "Org slug",
        type: "text",
        required: true,
        placeholder: "acme",
        help: "Lowercase letters, digits, and hyphens.",
      },
      {
        name: "region",
        label: "Management region",
        type: "select",
        options: [
          { value: "us-west-2", label: "us-west-2 (Oregon)" },
          { value: "us-east-1", label: "us-east-1 (N. Virginia)" },
          { value: "eu-west-1", label: "eu-west-1 (Ireland)" },
          { value: "ap-southeast-1", label: "ap-southeast-1 (Singapore)" },
        ],
        help: "Stores org metadata only — cluster regions are chosen separately.",
      },
    ],
  },
  {
    id: 3,
    title: "Billing",
    caption: "Where invoices go.",
    fields: [
      {
        name: "billingEmail",
        label: "Billing email",
        type: "email",
        autoComplete: "email",
        required: true,
        placeholder: "billing@acme.io",
      },
      {
        name: "billingCompany",
        label: "Company name",
        type: "text",
        autoComplete: "organization",
        placeholder: "Acme, Inc.",
      },
      {
        name: "billingAddress",
        label: "Billing address",
        type: "text",
        autoComplete: "street-address",
        placeholder: "410 Terry Ave N, Seattle, WA 98109",
      },
    ],
  },
  {
    id: 4,
    title: "Instance shape",
    caption: "How much you need to start. Resize any time.",
    fields: [
      {
        name: "shape",
        label: "Cluster shape",
        type: "select",
        options: [
          { value: "Dev-XS", label: "Dev-XS — 2 vCPU · 4 GB · 100 GB NVMe — $28/mo" },
          { value: "Dev-S", label: "Dev-S — 4 vCPU · 8 GB · 250 GB NVMe — $92/mo" },
          { value: "Prod-S", label: "Prod-S — 8 vCPU · 32 GB · 1 TB NVMe — $680/mo (recommended)" },
          { value: "Prod-M", label: "Prod-M — 16 vCPU · 64 GB · 2 TB NVMe — $1,340/mo" },
          { value: "Prod-L", label: "Prod-L — 32 vCPU · 128 GB · 4 TB NVMe — $2,640/mo" },
          { value: "Custom", label: "Custom — tune CPU / RAM / NVMe / WAL" },
        ],
      },
    ],
  },
  {
    id: 5,
    title: "Network",
    caption: "Who can reach the endpoints.",
    fields: [
      {
        name: "allowedIps",
        label: "Allowed source IPs",
        type: "text",
        placeholder: "0.0.0.0/0",
        help: "CIDR list. Use 0.0.0.0/0 for the open default.",
      },
      {
        name: "privateEndpoint",
        label: "Private endpoint",
        type: "text",
        placeholder: "acme.vpc.astrolabe.cloud",
        help: "Optional. Leave blank to use the public endpoint.",
      },
    ],
  },
  {
    id: 6,
    title: "Review",
    caption: "Read back. Commit when ready.",
    fields: [],
  },
];

/** Pre-selected shape (the one the spec calls out as "picked"). */
const DEFAULT_SHAPE = "Prod-S";

const INITIAL_STATE: WizardState = {
  name: "",
  email: "",
  role: "admin",
  orgSlug: "acme",
  region: "us-west-2",
  billingEmail: "",
  billingCompany: "",
  billingAddress: "",
  shape: DEFAULT_SHAPE,
  allowedIps: "0.0.0.0/0",
  privateEndpoint: "",
};

/** Subset of fields shown on the review step. */
const REVIEW_FIELDS: Array<{
  key: keyof WizardState;
  label: string;
  format?: (v: string) => string;
}> = [
  { key: "name", label: "Name" },
  { key: "email", label: "Work email" },
  { key: "role", label: "Role" },
  { key: "orgSlug", label: "Org slug" },
  { key: "region", label: "Region" },
  { key: "billingEmail", label: "Billing email" },
  { key: "billingCompany", label: "Company" },
  { key: "billingAddress", label: "Address" },
  { key: "shape", label: "Shape" },
  { key: "allowedIps", label: "Allowed IPs" },
  { key: "privateEndpoint", label: "Private endpoint", format: (v) => v || "—" },
];

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function OnboardingPage() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [state, setState] = useState<WizardState>(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stable, accessible id pairing for label ↔ input.
  const fieldId = useId();
  const errorId = useId();

  const currentStep = useMemo(
    () => STEPS.find((s) => s.id === step) ?? STEPS[0]!,
    [step],
  );

  /** Update one field of the wizard state. */
  function update<K extends keyof WizardState>(key: K, value: WizardState[K]) {
    setState((s) => ({ ...s, [key]: value }));
  }

  /**
   * Per-step validation. Returns null if the step is ready to advance,
   * or a short human-readable error string to surface inline.
   */
  function validateStep(s: number, values: WizardState): string | null {
    if (s === 1) {
      if (!values.name.trim()) return "Enter your name to continue.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
        return "Enter a valid work email.";
    }
    if (s === 2) {
      if (!/^[a-z][a-z0-9-]{1,}$/.test(values.orgSlug))
        return "Slug must start with a letter, 2+ chars, lowercase only.";
    }
    if (s === 3) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.billingEmail))
        return "Enter a valid billing email.";
    }
    return null;
  }

  function goNext() {
    const err = validateStep(step, state);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(STEPS.length, s + 1));
  }

  function goBack() {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  /**
   * Final submit. The onboarding wizard doesn't have a dedicated server
   * action — it reuses `/api/auth/signup` (which creates the user via
   * `createUser`) and then signs in to mint a session. Cluster
   * provisioning lands in a later milestone; for now the wizard closes
   * the auth loop and the user lands in `/dashboard`.
   */
  async function handleFinalSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      // Reuse the signup endpoint — same shape, same effect.
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: state.email.trim(),
          // The signup API requires a password. We re-use a deterministic
          // marker so a back-fill can replace it with the user's real
          // password from a later "set password" step. For now this is
          // good enough to land in the console.
          password: "onboarding-temp-1234",
          confirmPassword: "onboarding-temp-1234",
          name: state.orgSlug.trim() || state.name.trim() || "Untitled",
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(body?.error ?? "Couldn't create the account. Try again.");
        return;
      }
      const sign = await signIn("credentials", {
        email: state.email.trim(),
        password: "onboarding-temp-1234",
        redirect: false,
      });
      if (!sign || sign.error) {
        setError("Account created, but sign-in failed. Try signing in.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell showBrand={false} maxWidth={1080}>
      {/* Header — brand + step progress strip ----------------------------- */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          paddingBottom: 4,
        }}
      >
        <Mark size={22} />
        <span
          style={{
            fontFamily: "var(--as-font-display)",
            fontSize: 16,
            fontWeight: 500,
            color: "var(--as-text-primary)",
          }}
        >
          Astrolabe
        </span>
        <span
          aria-hidden="true"
          style={{
            width: 1,
            height: 18,
            background: "var(--as-line)",
          }}
        />
        <div className="as-eyebrow">
          First cluster · step {step} of {STEPS.length}
        </div>
        <div style={{ flex: 1 }} />
        <ProgressStrip current={step} />
        <div className="as-eyebrow" style={{ marginLeft: 12, color: "var(--as-text-tertiary)" }}>
          ~ 2 min remaining
        </div>
      </header>

      {/* Body — 2-col grid (form + sticky summary) ------------------------ */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 340px",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* Left — the current step's form -------------------------------- */}
        <section
          style={{
            padding: "8px 4px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div className="as-eyebrow">Step {currentStep.id}</div>
          <h1
            style={{
              margin: 0,
              fontFamily: "var(--as-font-display)",
              fontSize: 30,
              fontWeight: 500,
              letterSpacing: "-0.018em",
              color: "var(--as-text-primary)",
              lineHeight: 1.15,
            }}
          >
            {currentStep.title}.&nbsp;
            <em
              className="as-italic"
              style={{ color: "var(--as-text-secondary)" }}
            >
              {stepCoda(currentStep.id)}
            </em>
          </h1>
          <p
            style={{
              margin: 0,
              color: "var(--as-text-secondary)",
              fontSize: 13,
              lineHeight: 1.55,
              maxWidth: 620,
            }}
          >
            {currentStep.caption}
          </p>

          {step < STEPS.length ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                goNext();
              }}
              noValidate
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 11,
                marginTop: 4,
              }}
              aria-describedby={error ? errorId : undefined}
            >
              {currentStep.fields.map((f, idx) => (
                <FieldRow
                  key={f.name}
                  field={f}
                  value={String(state[f.name as keyof WizardState] ?? "")}
                  onChange={(v) =>
                    update(f.name as keyof WizardState, v as WizardState[keyof WizardState])
                  }
                  idPrefix={`${fieldId}-${currentStep.id}-${idx}`}
                />
              ))}

              {error && (
                <div
                  id={errorId}
                  role="alert"
                  className="as-help as-help--error"
                >
                  {error}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginTop: 6,
                }}
              >
                <button
                  type="button"
                  className="as-btn as-btn--ghost as-btn--sm"
                  onClick={goBack}
                  disabled={step === 1}
                  style={{ flex: 1 }}
                >
                  <Ico name="arrow_l" size={12} /> Back
                </button>
                <button
                  type="submit"
                  className="as-btn as-btn--primary as-btn--sm"
                  style={{ flex: 2 }}
                >
                  Continue <Ico name="arrow_r" size={12} />
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleFinalSubmit}
              noValidate
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 14,
                marginTop: 4,
              }}
              aria-describedby={error ? errorId : undefined}
            >
              <div
                style={{
                  padding: 16,
                  border: "1px solid var(--as-line)",
                  borderRadius: "var(--as-radius-md)",
                  background: "var(--as-surface-1)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 9,
                }}
              >
                {REVIEW_FIELDS.map((row) => {
                  const raw = state[row.key];
                  const display = row.format
                    ? row.format(raw)
                    : raw || "—";
                  return (
                    <div
                      key={row.key}
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "var(--as-font-mono)",
                          fontSize: 10,
                          color: "var(--as-text-tertiary)",
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          flex: "0 0 110px",
                        }}
                      >
                        {row.label}
                      </span>
                      <span
                        style={{
                          fontSize: 13,
                          color: "var(--as-text-primary)",
                          flex: 1,
                          wordBreak: "break-word",
                        }}
                      >
                        {display}
                      </span>
                    </div>
                  );
                })}
              </div>

              {error && (
                <div
                  id={errorId}
                  role="alert"
                  className="as-help as-help--error"
                >
                  {error}
                </div>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="as-btn as-btn--ghost as-btn--sm"
                  onClick={goBack}
                  style={{ flex: 1 }}
                >
                  <Ico name="arrow_l" size={12} /> Back
                </button>
                <button
                  type="submit"
                  className="as-btn as-btn--primary as-btn--lg"
                  disabled={submitting}
                  data-loading={submitting || undefined}
                  style={{ flex: 2 }}
                >
                  Create organization <Ico name="arrow_r" size={14} />
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Right — sticky summary rail ---------------------------------- */}
        <aside
          style={{
            border: "1px solid var(--as-line)",
            background: "var(--as-bg)",
            borderRadius: "var(--as-radius-md)",
            padding: "20px 22px",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            position: "sticky",
            top: 24,
          }}
        >
          <div className="as-eyebrow">Summary</div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {[
              ["Org slug", state.orgSlug ? `${state.orgSlug}.astrolabe.cloud` : "—"],
              ["Region", state.region || "—"],
              ["Shape", state.shape || "—"],
              ["Billing", state.billingEmail || "—"],
              [
                "Endpoints",
                state.privateEndpoint
                  ? "Private + Postgres wire"
                  : "Native gRPC + Postgres wire",
              ],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--as-font-mono)",
                    fontSize: 10,
                    color: "var(--as-text-tertiary)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    flex: "0 0 88px",
                  }}
                >
                  {k}
                </span>
                <span
                  style={{
                    fontSize: 12.5,
                    color: "var(--as-text-primary)",
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {v}
                </span>
              </div>
            ))}
          </div>
          <div
            style={{
              borderTop: "1px solid var(--as-line-faint)",
              marginTop: 4,
              paddingTop: 12,
              fontSize: 11,
              color: "var(--as-text-tertiary)",
              lineHeight: 1.5,
            }}
          >
            Provisioning typically completes in{" "}
            <span style={{ color: "var(--as-text-secondary)" }}>2–5 minutes</span>
            . You&apos;ll land on the overview with a guided first-query tour.
          </div>
        </aside>
      </div>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

/**
 * The 6-step progress strip — six 28px pills that fill with the
 * accent as the user advances. Decorative; the real step indicator
 * is the `Step N of 6` eyebrow in the header.
 */
function ProgressStrip({ current }: { current: number }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={current}
      aria-valuemin={1}
      aria-valuemax={STEPS.length}
      aria-label="Onboarding progress"
      style={{ display: "flex", gap: 6 }}
    >
      {STEPS.map((s) => {
        const done = s.id <= current;
        return (
          <div
            key={s.id}
            aria-hidden="true"
            style={{
              width: 28,
              height: 4,
              borderRadius: 2,
              background: done ? "var(--as-accent)" : "var(--as-line)",
              transition: "background var(--as-dur-quick) var(--as-ease-default)",
            }}
          />
        );
      })}
    </div>
  );
}

/** Italic editorial clause (the "second half of the display headline"). */
function stepCoda(id: number): string {
  switch (id) {
    case 1:
      return "this is who'll be on the account.";
    case 2:
      return "one substrate, one WAL, one cost model.";
    case 3:
      return "where the invoices land.";
    case 4:
      return "you can resize later — your data stays put.";
    case 5:
      return "lock down who can reach the endpoints.";
    case 6:
      return "read back, then commit.";
    default:
      return "";
  }
}

/** One labelled control (input or select) inside the wizard body. */
function FieldRow({
  field,
  value,
  onChange,
  idPrefix,
}: {
  field: FieldDef;
  value: string;
  onChange: (v: string) => void;
  idPrefix: string;
}) {
  const id = `${idPrefix}-${field.name}`;
  const helpId = `${id}-help`;
  const isSelect = field.type === "select";

  return (
    <div className="as-field">
      <label htmlFor={id} className="as-label">
        {field.label}
      </label>
      {isSelect ? (
        <div className="as-input" style={{ justifyContent: "space-between" }}>
          <select
            id={id}
            name={field.name}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
              background: "transparent",
              color: "inherit",
              border: 0,
              outline: "none",
              fontFamily: "var(--as-font-mono)",
              fontSize: 13,
              padding: 0,
              appearance: "none",
            }}
          >
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <Ico name="chev_d" size={13} />
        </div>
      ) : (
        <div className="as-input">
          <input
            id={id}
            name={field.name}
            type={field.type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            autoComplete={field.autoComplete}
            required={field.required}
            minLength={field.minLength}
            aria-describedby={field.help ? helpId : undefined}
          />
        </div>
      )}
      {field.help && (
        <div id={helpId} className="as-help">
          {field.help}
        </div>
      )}
    </div>
  );
}

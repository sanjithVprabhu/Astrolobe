// MOCK: v2+ — replace with real API when backend implements compliance endpoints.

export interface FrameworkStatus {
  readonly framework: string;
  readonly standard: string;
  readonly body: string;
  readonly tone: "success" | "warn" | "info" | "critical";
  readonly label: string;
}

export interface ComplianceControl {
  readonly control: string;
  readonly implementation: string;
  readonly screen: string;
  readonly v1: "✓" | "—";
  readonly v2: string;
  readonly v3: string;
}

export interface ComplianceData {
  readonly frameworks: readonly FrameworkStatus[];
  readonly controls: readonly ComplianceControl[];
}

export const COMPLIANCE_MOCK: ComplianceData = {
  frameworks: [
    { framework: "SOC 2",     standard: "Type I",     body: "in progress · Q3 2026",           tone: "warn",    label: "in progress" },
    { framework: "HIPAA",     standard: "BAA available", body: "controls implemented",         tone: "success", label: "ready" },
    { framework: "GDPR",      standard: "Article 17",  body: "right-to-erasure · residency · DPA", tone: "success", label: "ready" },
    { framework: "PCI-DSS",   standard: "Scoped",      body: "applicable controls only · not certifying", tone: "info", label: "scoped" },
  ],
  controls: [
    { control: "Encryption · in transit",       implementation: "TLS 1.3 · SCRAM-SHA-256",         screen: "Connectivity",        v1: "✓", v2: "—",              v3: "—" },
    { control: "Encryption · at rest (storage)", implementation: "AWS volume encryption · KMS",     screen: "Connectivity",        v1: "✓", v2: "—",              v3: "—" },
    { control: "Encryption · at rest (app)",     implementation: "MEK-rooted per-file keys",        screen: "Integrations · KMS",  v1: "—", v2: "✓",              v3: "—" },
    { control: "RBAC",                          implementation: "planning-time injection",         screen: "Roles & RBAC",        v1: "✓", v2: "—",              v3: "—" },
    { control: "Row-level security",            implementation: "policy → predicate fold",         screen: "Row-level security",  v1: "✓", v2: "—",              v3: "—" },
    { control: "Audit trail",                   implementation: "append-only · per-cluster + org", screen: "Audit log",           v1: "✓", v2: "hash-chained",  v3: "—" },
    { control: "Right-to-erasure (GDPR)",       implementation: "FORCE REWRITE",                   screen: "Operations",          v1: "✓", v2: "—",              v3: "—" },
    { control: "BAA (HIPAA)",                   implementation: "Enterprise contract · upload",    screen: "Compliance posture",  v1: "✓", v2: "—",              v3: "—" },
    { control: "Data residency",                implementation: "region-pinned management plane",  screen: "Org settings",        v1: "✓", v2: "per-tenant key", v3: "multi-region" },
    { control: "MFA",                           implementation: "TOTP · WebAuthn",                  screen: "Members",             v1: "✓", v2: "SSO MFA",       v3: "—" },
  ],
};

export function getCompliance(): ComplianceData {
  return COMPLIANCE_MOCK;
}

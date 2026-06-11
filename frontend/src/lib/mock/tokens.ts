// MOCK: v2+ — replace with real API when backend implements token management endpoints.

export interface ApiToken {
  readonly name: string;
  readonly scopes: string;
  readonly createdBy: string;
  readonly lastUsed: string;
  readonly expires: string;
  readonly expired: boolean;
}

export const TOKENS_MOCK: readonly ApiToken[] = [
  {
    name: "ci-provisioner",
    scopes: "clusters:write, audit:read",
    createdBy: "sasha",
    lastUsed: "12 min ago",
    expires: "in 312 days",
    expired: false,
  },
  {
    name: "billing-export",
    scopes: "billing:read",
    createdBy: "aria",
    lastUsed: "6h ago",
    expires: "in 90 days",
    expired: false,
  },
  {
    name: "terraform-acme",
    scopes: "clusters:*, members:read",
    createdBy: "ravi",
    lastUsed: "yesterday",
    expires: "in 6 months",
    expired: false,
  },
  {
    name: "pagerduty-bridge",
    scopes: "audit:read",
    createdBy: "devon",
    lastUsed: "33 days ago",
    expires: "in 11 months",
    expired: false,
  },
  {
    name: "legacy-old-runner",
    scopes: "clusters:read",
    createdBy: "june",
    lastUsed: "—",
    expires: "expired 4d ago",
    expired: true,
  },
];

export function getTokens(): readonly ApiToken[] {
  return TOKENS_MOCK;
}

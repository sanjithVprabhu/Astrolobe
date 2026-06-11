// MOCK: v2+ — replace with real API when backend implements team management.

export type MemberStatus = "active" | "pending" | "inactive";
export type MfaMethod = "TOTP" | "WebAuthn" | null;

export interface Member {
  readonly initials: string;
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly status: MemberStatus;
  readonly lastSignIn: string;
  readonly mfa: MfaMethod;
}

export const MEMBERS_MOCK: readonly Member[] = [
  {
    initials: "MO",
    name: "Maya Okonkwo",
    email: "maya@acme.io",
    role: "Org owner",
    status: "active",
    lastSignIn: "now",
    mfa: "TOTP",
  },
  {
    initials: "SC",
    name: "Sasha Chen",
    email: "sasha@acme.io",
    role: "Org admin",
    status: "active",
    lastSignIn: "8 min ago",
    mfa: "TOTP",
  },
  {
    initials: "DK",
    name: "Devon Karim",
    email: "devon@acme.io",
    role: "Cluster operator",
    status: "active",
    lastSignIn: "1h ago",
    mfa: "WebAuthn",
  },
  {
    initials: "RP",
    name: "Ravi Patel",
    email: "ravi@acme.io",
    role: "Cluster operator",
    status: "active",
    lastSignIn: "5h ago",
    mfa: "TOTP",
  },
  {
    initials: "JL",
    name: "June Liu",
    email: "june@acme.io",
    role: "Read-only",
    status: "active",
    lastSignIn: "2d ago",
    mfa: null,
  },
  {
    initials: "AB",
    name: "Aria Brunner",
    email: "aria@acme.io",
    role: "Billing-only",
    status: "active",
    lastSignIn: "12d ago",
    mfa: "TOTP",
  },
  {
    initials: "NH",
    name: "Noah Hernandez",
    email: "noah@acme.io",
    role: "Cluster operator",
    status: "pending",
    lastSignIn: "invited 6h ago",
    mfa: null,
  },
];

export function getMembers(): readonly Member[] {
  return MEMBERS_MOCK;
}

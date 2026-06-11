// MOCK: v2+ — replace with real API when backend implements RBAC & privilege-matrix endpoints.

export interface RoleDescriptor {
  readonly name: string;
  readonly kind: "system" | "user";
  readonly memberCount: number;
}

export interface PrivilegeCell {
  readonly object: string;
  /** 5-char SIUDR string; '_' means denied. */
  readonly privileges: readonly string[]; // one per role, same order as roles
}

export interface RbacData {
  readonly roles: readonly RoleDescriptor[];
  readonly privilegeRows: readonly PrivilegeCell[];
}

export const RBAC_MOCK: RbacData = {
  roles: [
    { name: "ll_admin",       kind: "system", memberCount: 2 },
    { name: "ll_system",      kind: "system", memberCount: 1 },
    { name: "owner",          kind: "user",   memberCount: 1 },
    { name: "writer",         kind: "user",   memberCount: 4 },
    { name: "analyst",        kind: "user",   memberCount: 12 },
    { name: "analyst_finance", kind: "user",  memberCount: 2 },
    { name: "analyst_eng",    kind: "user",   memberCount: 4 },
    { name: "readonly",       kind: "user",   memberCount: 6 },
  ],
  privilegeRows: [
    {
      object: "documents",
      privileges: ["SIUDR", "SIU__", "S____", "S____", "S____"],
    },
    {
      object: "documents.body_*",
      privileges: ["SIUDR", "SIU__", "_____", "S____", "_____"],
    },
    {
      object: "users",
      privileges: ["SIUDR", "S____", "S____", "S____", "S____"],
    },
    {
      object: "users.email · masked",
      privileges: ["SIUDR", "_____", "_____", "S____", "_____"],
    },
    {
      object: "sessions",
      privileges: ["SIUDR", "SIUDR", "S____", "S____", "S____"],
    },
    {
      object: "audit_log",
      privileges: ["SIUDR", "____R", "____R", "____R", "____R"],
    },
    {
      object: "_system.compactions",
      privileges: ["SIUDR", "S____", "S____", "S____", "S____"],
    },
    {
      object: "_system.embedding_jobs",
      privileges: ["SIUDR", "_____", "_____", "_____", "_____"],
    },
  ],
};

// The five privilege letters and their meaning.
export const PRIVILEGE_LEGEND: readonly { letter: string; label: string }[] = [
  { letter: "S", label: "Select" },
  { letter: "I", label: "Insert" },
  { letter: "U", label: "Update" },
  { letter: "D", label: "Delete" },
  { letter: "R", label: "References" },
];

export function getRbac(): RbacData {
  return RBAC_MOCK;
}

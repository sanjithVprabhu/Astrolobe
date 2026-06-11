// MOCK: v2+ — barrel re-export for all mock data modules.
//
// Replace with real API hooks when backend endpoints are implemented.
// Each module exports const `XXX_MOCK` data and/or `getXxx()` functions.

export { CLUSTERS_MOCK, getClusters } from "./clusters";
export type { Cluster } from "./clusters";

export { MEMBERS_MOCK, getMembers } from "./members";
export type { Member, MemberStatus, MfaMethod } from "./members";

export { BILLING_MOCK, getBilling } from "./billing";
export type {
  BillingOverview,
  BillingData,
  ClusterCostRow,
  MeteredUnit,
} from "./billing";

export { TOKENS_MOCK, getTokens } from "./tokens";
export type { ApiToken } from "./tokens";

export { COMPLIANCE_MOCK, getCompliance } from "./compliance";
export type { FrameworkStatus, ComplianceControl, ComplianceData } from "./compliance";

export {
  getMetrics,
  getMetricsSnapshot,
  generateTimeSeries,
  QPS_MOCK,
  LATENCY_MOCK,
  BUFFER_HIT_MOCK,
  COMPACTION_MOCK,
  METRICS_DASHBOARD_LABELS,
} from "./metrics";
export type { MetricSample, MetricsSnapshot } from "./metrics";

export { LOGS_MOCK, getLogs, getSlowQueryLogs, LOG_LEVELS, LOG_COMPONENTS, LOG_STREAMS } from "./logs";
export type { LogEntry, LogLevel } from "./logs";

export {
  SYSTEM_TABLES,
  COMPACTIONS_MOCK,
  getSystemTables,
  getCompactions,
  getSystemTableData,
} from "./system-tables";
export type { SystemTableDescriptor, CompactionRow } from "./system-tables";

export { EMBEDDING_MOCK, getEmbeddingData } from "./embedding";
export type { EmbeddingModelCard, EmbeddingJob, EmbeddingErrorBucket, EmbeddingData } from "./embedding";

export { MODELS_MOCK, getModels } from "./models";
export type { ModelEntry, ModelStatus, DistanceMetric } from "./models";

export { RBAC_MOCK, getRbac, PRIVILEGE_LEGEND } from "./rbac";
export type { RoleDescriptor, PrivilegeCell, RbacData } from "./rbac";

export { getAudit, getClusterAuditEvents, CLUSTER_AUDIT_EVENTS, ORG_AUDIT_ENTRIES } from "./audit";
export type { ClusterAuditEvent } from "./audit";

export { CONFIG_PARAMS, CONFIG_CATEGORIES, getConfig, getConfigByCategory } from "./config";
export type { ConfigParameter, ConfigCategory } from "./config";

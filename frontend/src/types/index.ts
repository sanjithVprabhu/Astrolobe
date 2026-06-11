/**
 * Barrel re-exports for the API contract types. Importers should pull from here:
 *
 *   import type { ApiValue, QueryRequest, Hit, ApiError } from "@/types";
 *
 * The single source of truth is `./api.ts` — this file just re-exports everything it
 * exports so consumers don't have to know the on-disk file name.
 */
export type {
  // Value types
  ColumnKind,
  FilterOp,
  Role,
  ApiValue,
  // Tables
  ColumnSpec,
  CreateTableRequest,
  CreateTableResponse,
  RowRequest,
  InsertResponse,
  MutateResponse,
  // Queries
  VectorClause,
  SemanticClause,
  TextClause,
  GraphClause,
  FilterClause,
  QueryRequest,
  Hit,
  QueryResponse,
  ExplainResponse,
  NlRequest,
  NlResponse,
  // Schema
  ColumnInfo,
  SchemaResponse,
  // Admin
  HealthResponse,
  MetricsResponse,
  // Tenants
  Quota,
  KeyInfo,
  Provisioned,
  CreateTenantRequest,
  TenantView,
  BackupInfo,
  ListBackupsResponse,
  RestoreRequest,
  // Audit
  AuditEntry,
  // Errors
  ApiError,
} from "./api";

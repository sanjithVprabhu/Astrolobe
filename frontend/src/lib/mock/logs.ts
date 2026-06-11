// MOCK: v2+ — replace with real API when backend implements log streaming & search endpoints.

export type LogLevel = "trace" | "debug" | "info" | "warn" | "error";

export const LOG_LEVELS: readonly LogLevel[] = ["trace", "debug", "info", "warn", "error"];

export const LOG_COMPONENTS: readonly string[] = [
  "planner",
  "executor",
  "wal",
  "compactor",
  "embed-worker",
  "wire-grpc",
  "wire-pg",
];

export const LOG_STREAMS: readonly string[] = ["server", "slow query", "audit"];

export interface LogEntry {
  readonly timestamp: string;
  readonly level: LogLevel;
  readonly component: string;
  readonly message: string;
}

export const LOGS_MOCK: readonly LogEntry[] = [
  { timestamp: "14:22:08.412", level: "info",  component: "executor",   message: "q_8a3f12 begin · txn=t_4a812 · snapshot=0x7F4B91" },
  { timestamp: "14:22:08.418", level: "debug", component: "planner",    message: "selected IntegratedFilteredHNSWSearch · sel=0.034 alt=post-filter rejected" },
  { timestamp: "14:22:08.422", level: "info",  component: "embed-worker", message: "EMBED('exposure netting','oai/text-3-large@v1') cache miss · dispatching" },
  { timestamp: "14:22:10.262", level: "warn",  component: "embed-worker", message: "embedding API latency 1840 ms · model=text-3-large · provider=openai" },
  { timestamp: "14:22:10.282", level: "info",  component: "executor",   message: "spill to disk · sort buffer=256MB needed=338MB · file=tmp_t4a812_01" },
  { timestamp: "14:22:10.824", level: "info",  component: "executor",   message: "q_8a3f12 done · 10 rows · 2.41s · plan=q_8a3f12 cached" },
  { timestamp: "14:22:11.001", level: "info",  component: "compactor",  message: "L1→L2 compaction begin · files=4 src_bytes=82MB" },
  { timestamp: "14:22:11.418", level: "info",  component: "wal",        message: "group commit batch · 12 txns · fsync=2.8 ms" },
  { timestamp: "14:22:11.488", level: "info",  component: "wire-grpc",  message: "new conn 10.2.4.18:54122 user=sasha tls=1.3" },
  { timestamp: "14:22:12.002", level: "info",  component: "wire-pg",    message: "auth SCRAM-SHA-256 success user=analyst_ro" },
  { timestamp: "14:22:12.412", level: "info",  component: "executor",   message: "q_2bc903 begin · txn=t_4a813" },
  { timestamp: "14:22:12.448", level: "debug", component: "planner",    message: "BTreeRangeScan · users(team) · 1 file · sel=0.18" },
  { timestamp: "14:22:12.488", level: "info",  component: "executor",   message: "q_2bc903 done · 50 rows · 76 ms" },
  { timestamp: "14:22:13.102", level: "warn",  component: "compactor",  message: "L2→L3 compaction slow · throughput=22 MB/s expected ≥ 50" },
  { timestamp: "14:22:14.008", level: "info",  component: "wal",        message: "checkpoint LSN=0x7F4C21 · wrote 4 MB · 32 ms" },
  { timestamp: "14:22:15.212", level: "error", component: "embed-worker", message: "openai API returned 429 · exhausted retries · j_4a1885" },
  { timestamp: "14:22:16.001", level: "info",  component: "wire-grpc",  message: "conn 10.2.4.18:54122 closed · 4.5s · 12 queries" },
  { timestamp: "14:22:16.488", level: "info",  component: "executor",   message: "q_3d1f04 begin · txn=t_4a814 · snapshot=0x7F4C22" },
  { timestamp: "14:22:17.120", level: "debug", component: "planner",    message: "cached plan hit · q_8a3f12 reuse" },
  { timestamp: "14:22:18.000", level: "info",  component: "executor",   message: "q_3d1f04 done · 200 rows · 1.51s · spill avoided" },
];

export function getLogs(): readonly LogEntry[] {
  return LOGS_MOCK;
}

// Slow query entries (subset with duration > 1s).
export function getSlowQueryLogs(): readonly LogEntry[] {
  return LOGS_MOCK.filter(
    (e) =>
      e.message.includes("done") &&
      (e.message.includes("2.41s") || e.message.includes("1.51s")),
  );
}

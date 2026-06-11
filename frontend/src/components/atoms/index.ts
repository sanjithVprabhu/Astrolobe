/**
 * Atoms — the shared building blocks for every console screen.
 *
 * Import via `@/components/atoms` (or pull a single atom via its
 * subpath: `@/components/atoms/Ico`, etc.). All atoms are pure
 * presentational — no data fetching, no state. The interactive
 * atoms (`Tabs`, `FilterRow`) opt into the client boundary with a
 * top-of-file `"use client"` directive; everything else can be
 * rendered inside a Server Component.
 */
export { default as PageHeader } from "./PageHeader";
export type { PageHeaderProps } from "./PageHeader";

export { default as KPI } from "./KPI";
export type { KPIProps, KpiTone } from "./KPI";

export { default as Sparkline } from "./Sparkline";
export type { SparklineProps } from "./Sparkline";

export { default as MiniBars } from "./MiniBars";
export type { MiniBarsProps } from "./MiniBars";

export { default as DataTable } from "./DataTable";
export type { DataTableProps, DataTableColumn } from "./DataTable";

export { default as Tabs } from "./Tabs";
export type { TabsProps, TabItem } from "./Tabs";

export { default as FilterRow } from "./FilterRow";
export type { FilterRowProps, FilterItem } from "./FilterRow";

export { default as Mark } from "./Mark";
export type { MarkProps } from "./Mark";

export { default as GridBg } from "./GridBg";
export type { GridBgProps } from "./GridBg";

export { default as Ico } from "./Ico";
export type { IcoProps, IconName } from "./Ico";

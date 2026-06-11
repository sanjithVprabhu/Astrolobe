import type { CSSProperties, ReactNode, Ref } from "react";

/**
 * A single column in a `DataTable`.
 *
 * - `key`    — the field name on the row (used to look up the cell value
 *              if no `render` is provided).
 * - `label`  — the header label (rendered in `.as-eyebrow` style).
 * - `render` — optional cell renderer. If omitted, the row's value at
 *              `key` is rendered as-is.
 * - `align`  — text alignment for the column. Default `"left"`.
 * - `width`  — optional column width, applied as a CSS value (`"120px"`,
 *              `"20%"`, `"minmax(80px, 1fr)"`, etc.). When omitted, the
 *              column gets `minmax(0, 1fr)`.
 */
export interface DataTableColumn<T> {
  key: string;
  label: ReactNode;
  render?: (row: T) => ReactNode;
  align?: "left" | "right";
  width?: string;
}

export interface DataTableProps<T> {
  cols: ReadonlyArray<DataTableColumn<T>>;
  rows: ReadonlyArray<T>;
  dense?: boolean;
  /** Optional caption rendered above the table inside the scroll container. */
  caption?: ReactNode;
  /** A function that yields a `key` for each row. Defaults to the row index. */
  rowKey?: (row: T, index: number) => string | number;
  className?: string;
  /** React 19 ref-as-prop. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * Look up a value on a row by string key. Supports only the direct
 * (single-level) property access case — for nested paths, supply a
 * `render` function on the column.
 */
function getByKey<T>(row: T, key: string): unknown {
  if (row == null || typeof row !== "object") return undefined;
  return (row as Record<string, unknown>)[key];
}

/**
 * DataTable — sticky-header table, hairline-faint row dividers,
 * mono-friendly. Used for every list screen across the console.
 *
 * The table is rendered as CSS-grid rows inside a single scroll
 * container, so columns stay perfectly aligned without `<table>`'s
 * rigid auto layout. The grid template is constructed from `cols`,
 * so callers get full control over column widths and alignment.
 *
 * Sticky header behavior: the header row is `position: sticky; top: 0`
 * inside the scroll container, so it stays in place when the body
 * scrolls. Row dividers are `var(--as-line-faint)` per the design
 * spec (§7 "hairline-faint row dividers").
 */
export function DataTable<T>({
  cols,
  rows,
  dense = false,
  caption,
  rowKey,
  className,
  ref,
}: DataTableProps<T>): React.ReactElement {
  const template = cols.map((c) => c.width ?? "minmax(0, 1fr)").join(" ");

  const headerRow: CSSProperties = {
    display: "grid",
    gridTemplateColumns: template,
    columnGap: "var(--as-space-4)",
    padding: dense
      ? "var(--as-space-2) var(--as-space-5)"
      : "var(--as-space-3) var(--as-space-5)",
    background: "var(--as-surface-2)",
    borderBottom: "1px solid var(--as-line)",
    position: "sticky",
    top: 0,
    zIndex: 1,
  };

  const headerCellBase: CSSProperties = {
    fontFamily: "var(--as-font-mono)",
    fontSize: "var(--as-text-11)",
    fontWeight: "var(--as-weight-medium)",
    letterSpacing: "var(--as-tracking-eyebrow)",
    textTransform: "uppercase",
    color: "var(--as-text-tertiary)",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  const bodyRow: CSSProperties = {
    display: "grid",
    gridTemplateColumns: template,
    columnGap: "var(--as-space-4)",
    padding: dense
      ? "var(--as-space-2) var(--as-space-5)"
      : "var(--as-space-3) var(--as-space-5)",
    borderBottom: "1px solid var(--as-line-faint)",
    minWidth: 0,
    alignItems: "center",
  };

  return (
    <div
      ref={ref}
      className={className}
      style={{
        background: "var(--as-surface-1)",
        border: "1px solid var(--as-line)",
        borderRadius: "var(--as-radius-md)",
        overflow: "hidden",
        minWidth: 0,
      }}
    >
      <div
        role="region"
        aria-label={typeof caption === "string" ? caption : undefined}
        style={{
          width: "100%",
          overflowX: "auto",
          fontFamily: "var(--as-font-mono)",
          fontSize: "var(--as-text-13)",
          color: "var(--as-text-primary)",
        }}
      >
        {caption != null && (
          <div
            style={{
              padding: "var(--as-space-3) var(--as-space-5)",
              borderBottom: "1px solid var(--as-line-faint)",
              fontFamily: "var(--as-font-sans)",
              fontSize: "var(--as-text-13)",
              color: "var(--as-text-secondary)",
            }}
          >
            {caption}
          </div>
        )}
        <div role="row" style={headerRow}>
          {cols.map((c) => (
            <div
              key={c.key}
              role="columnheader"
              style={{
                ...headerCellBase,
                textAlign: c.align ?? "left",
                justifyContent: c.align === "right" ? "flex-end" : "flex-start",
                display: "flex",
              }}
            >
              {c.label}
            </div>
          ))}
        </div>
        {rows.map((row, i) => {
          const k = rowKey ? rowKey(row, i) : i;
          const isLast = i === rows.length - 1;
          return (
            <div
              key={k}
              role="row"
              style={isLast ? { ...bodyRow, borderBottom: 0 } : bodyRow}
            >
              {cols.map((c) => {
                const align = c.align ?? "left";
                return (
                  <div
                    key={c.key}
                    role="cell"
                    style={{
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textAlign: align,
                      fontVariantNumeric:
                        align === "right" ? "tabular-nums" : undefined,
                    }}
                  >
                    {c.render
                      ? c.render(row)
                      : (getByKey(row, c.key) as ReactNode)}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DataTable;

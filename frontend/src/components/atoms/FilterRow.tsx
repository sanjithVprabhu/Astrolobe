"use client";

import type { CSSProperties, ReactNode } from "react";

/**
 * A single filter chip in a `FilterRow`.
 *
 * - `id`      — the stable identifier (returned to `onChange`).
 * - `label`   — the visible label (typically mono caps, like `.as-chip`).
 * - `count`   — optional count rendered as a trailing `.as-count` pill.
 */
export interface FilterItem {
  id: string;
  label: ReactNode;
  count?: number;
}

export interface FilterRowProps {
  items: ReadonlyArray<FilterItem>;
  active?: string;
  onChange?: (id: string) => void;
  /** Optional trailing node (e.g. a `+ more` button or search input). */
  trailing?: ReactNode;
  className?: string;
}

/**
 * FilterRow — chip row with a leading `Filters` eyebrow and an
 * optional trailing `+ more` slot.
 *
 * The eyebrow uses `.as-eyebrow` (mono caps, tertiary). The chips
 * reuse the `.as-chip` base class. When `onChange` is provided the
 * chips become clickable buttons; otherwise the row is purely
 * presentational.
 */
export function FilterRow({
  items,
  active,
  onChange,
  trailing,
  className,
}: FilterRowProps): React.ReactElement {
  const interactive = typeof onChange === "function";

  const chipBase: CSSProperties = {
    appearance: "none",
    background: "var(--as-surface-2)",
    color: "var(--as-text-secondary)",
    border: "1px solid var(--as-line)",
    borderRadius: "var(--as-radius-xs)",
    height: 22,
    padding: "0 var(--as-space-3)",
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--as-space-2)",
    fontFamily: "var(--as-font-mono)",
    fontSize: "var(--as-text-11)",
    fontWeight: "var(--as-weight-medium)",
    letterSpacing: "var(--as-tracking-mono-cap)",
    textTransform: "uppercase",
    lineHeight: 1,
    whiteSpace: "nowrap",
    userSelect: "none",
    cursor: interactive ? "pointer" : "default",
    transition:
      "background var(--as-dur-quick) var(--as-ease-default), color var(--as-dur-quick) var(--as-ease-default), border-color var(--as-dur-quick) var(--as-ease-default)",
  };

  const activeStyle: CSSProperties = {
    background:
      "color-mix(in srgb, var(--as-accent) 14%, transparent)",
    color: "var(--as-accent)",
    borderColor:
      "color-mix(in srgb, var(--as-accent) 42%, transparent)",
  };

  return (
    <div
      role="toolbar"
      aria-label="Filters"
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--as-space-3)",
        flexWrap: "wrap",
        minWidth: 0,
      }}
    >
      <span
        className="as-eyebrow"
        style={{
          // as-eyebrow already handles the typography; add right margin
          marginRight: "var(--as-space-2)",
          color: "var(--as-text-tertiary)",
        }}
      >
        Filters
      </span>
      {items.map((item) => {
        const isActive = item.id === active;
        const style: CSSProperties = isActive
          ? { ...chipBase, ...activeStyle }
          : chipBase;
        const inner = (
          <>
            <span>{item.label}</span>
            {item.count != null && (
              <span
                style={{
                  fontVariantNumeric: "tabular-nums",
                  opacity: 0.75,
                }}
              >
                · {item.count}
              </span>
            )}
          </>
        );
        if (!interactive) {
          return (
            <span key={item.id} style={style}>
              {inner}
            </span>
          );
        }
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange && onChange(item.id)}
            style={style}
          >
            {inner}
          </button>
        );
      })}
      {trailing != null && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            marginLeft: "auto",
            gap: "var(--as-space-2)",
          }}
        >
          {trailing}
        </div>
      )}
    </div>
  );
}

export default FilterRow;

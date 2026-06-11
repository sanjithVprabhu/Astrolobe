"use client";

import type { ReactNode } from "react";

/**
 * A single tab in a `Tabs` row.
 */
export interface TabItem {
  id: string;
  label: ReactNode;
  /** Optional monospace count badge rendered after the label (e.g. `(12)`). */
  count?: ReactNode;
}

export interface TabsProps {
  tabs: ReadonlyArray<TabItem>;
  active: string;
  onChange?: (id: string) => void;
  className?: string;
}

/**
 * Tabs — underline tab row, inset 28px on both sides per the design
 * spec. The active tab gets a brass underline (2px, full width of the
 * label) and a primary text color; inactive tabs are tertiary and
 * turn primary on hover.
 *
 * When `onChange` is provided the row becomes interactive (each tab
 * is a button). When omitted, the active tab is rendered as a plain
 * non-interactive div (for purely-decorative, server-rendered tab
 * indicators inside a list screen, for example).
 */
export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: TabsProps): React.ReactElement {
  const interactive = typeof onChange === "function";
  const onTabClick = (id: string) => {
    if (onChange) onChange(id);
  };
  const onTabKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onTabClick(id);
    }
  };

  return (
    <nav
      role="tablist"
      aria-orientation="horizontal"
      className={className}
      style={{
        display: "flex",
        alignItems: "stretch",
        gap: "var(--as-space-7)",
        padding: "0 var(--as-space-7)",
        borderBottom: "1px solid var(--as-line)",
        minWidth: 0,
        overflowX: "auto",
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        const color = isActive
          ? "var(--as-text-primary)"
          : "var(--as-text-tertiary)";
        const inner = (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "var(--as-space-2)",
              padding: "var(--as-space-4) 0",
              fontFamily: "var(--as-font-mono)",
              fontSize: "var(--as-text-12)",
              fontWeight: isActive
                ? "var(--as-weight-semibold)"
                : "var(--as-weight-medium)",
              letterSpacing: "var(--as-tracking-eyebrow)",
              textTransform: "uppercase",
              color,
              whiteSpace: "nowrap",
              borderBottom: isActive
                ? "2px solid var(--as-accent)"
                : "2px solid transparent",
              marginBottom: "-1px", // sit the underline on the parent border
              transition:
                "color var(--as-dur-quick) var(--as-ease-default), border-color var(--as-dur-quick) var(--as-ease-default)",
            }}
          >
            {tab.label}
            {tab.count != null && (
              <span
                style={{
                  fontVariantNumeric: "tabular-nums",
                  color: isActive
                    ? "var(--as-text-secondary)"
                    : "var(--as-text-tertiary)",
                }}
              >
                {tab.count}
              </span>
            )}
          </span>
        );

        if (!interactive) {
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              style={{ display: "inline-flex" }}
            >
              {inner}
            </div>
          );
        }

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onTabClick(tab.id)}
            onKeyDown={(e) => onTabKeyDown(e, tab.id)}
            style={{
              appearance: "none",
              background: "transparent",
              border: 0,
              padding: 0,
              margin: 0,
              cursor: "pointer",
              color: "inherit",
              font: "inherit",
            }}
          >
            {inner}
          </button>
        );
      })}
    </nav>
  );
}

export default Tabs;

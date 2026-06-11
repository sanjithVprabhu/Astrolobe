"use client";

/**
 * NotificationCenter — the global right-side drawer.
 *
 * Slides in from the right (420px wide) over a dimmed backdrop when
 * triggered. Renders a header (bell + title + count + actions), a
 * filter chip row (All · Alerts · Operations · Announcements), and
 * a list of notifications with tone dots. Unread items sit on a
 * surface-2 background. Each item has a dismiss button.
 *
 * Open/close is controlled by a custom DOM event
 * `astrolobe:notifications:toggle` (detail `{ open?: boolean }`).
 * The Topbar's existing bell button dispatches that event on click,
 * so the trigger and the panel stay in sync without prop drilling
 * or shared context — and the Topbar itself stays a server component.
 *
 * Mounted globally by the root layout. No props.
 */

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Ico } from "@/components/atoms/Ico";

/* ---------------------------------------------------------------------
   Mock data
   ------------------------------------------------------------------- */

type Tone = "warn" | "critical" | "success" | "info";
type Category = "alert" | "op" | "ann";

interface Notification {
  readonly id: string;
  readonly category: Category;
  readonly tone: Tone;
  readonly title: string;
  readonly body: string;
  readonly when: string;
  readonly unread: boolean;
}

const INITIAL: ReadonlyArray<Notification> = [
  {
    id: "n1",
    category: "alert",
    tone: "warn",
    title: "Embedding API latency exceeded threshold",
    body: "openai/text-3-large@v1 p99 1,840 ms > 1,500 ms · last 5 min",
    when: "6 min ago",
    unread: true,
  },
  {
    id: "n2",
    category: "op",
    tone: "info",
    title: "Migration progress · documents.body_embed",
    body: "76% complete · ETA 38 min",
    when: "12 min ago",
    unread: true,
  },
  {
    id: "n3",
    category: "op",
    tone: "success",
    title: "Snapshot completed",
    body: "acme-prod · 184 MB · stored to managed bucket",
    when: "2 h ago",
    unread: false,
  },
  {
    id: "n4",
    category: "op",
    tone: "success",
    title: "Minor upgrade applied",
    body: "acme-eu-prod → v1.0.0",
    when: "4 h ago",
    unread: false,
  },
  {
    id: "n5",
    category: "ann",
    tone: "info",
    title: "Changelog · v1.0.0",
    body: "OTel attributes for embedding spans, new _system.bloom_filters table",
    when: "yesterday",
    unread: false,
  },
  {
    id: "n6",
    category: "op",
    tone: "info",
    title: "Compaction · audit_log L2 → L3",
    body: "412 MB consolidated · 8 files → 4",
    when: "yesterday",
    unread: false,
  },
  {
    id: "n7",
    category: "alert",
    tone: "critical",
    title: "Failed auth burst",
    body: "external_dash · 8 failures in 1 min from 203.0.113.14 — backoff engaged",
    when: "2d ago",
    unread: false,
  },
  {
    id: "n8",
    category: "ann",
    tone: "info",
    title: "Planned maintenance · 2026-11-22",
    body: "minor upgrade · 30s expected · auto-applied during window",
    when: "2d ago",
    unread: false,
  },
];

/* ---------------------------------------------------------------------
   Filter chip definitions
   ------------------------------------------------------------------- */

type Filter = "all" | "alerts" | "operations" | "announcements";

const FILTERS: ReadonlyArray<{ id: Filter; label: string }> = [
  { id: "all", label: "All" },
  { id: "alerts", label: "Alerts" },
  { id: "operations", label: "Operations" },
  { id: "announcements", label: "Announcements" },
];

/* ---------------------------------------------------------------------
   Style fragments
   ------------------------------------------------------------------- */

const monoSm: React.CSSProperties = {
  fontFamily: "var(--as-font-mono)",
  fontSize: 10.5,
};

function toneColor(tone: Tone): string {
  switch (tone) {
    case "warn":
      return "var(--as-warn)";
    case "critical":
      return "var(--as-critical)";
    case "success":
      return "var(--as-success)";
    case "info":
    default:
      return "var(--as-modal-relational)";
  }
}

function categoryToFilter(cat: Category): Exclude<Filter, "all"> {
  switch (cat) {
    case "alert":
      return "alerts";
    case "op":
      return "operations";
    case "ann":
      return "announcements";
  }
}

/* ---------------------------------------------------------------------
   Component
   ------------------------------------------------------------------- */

export function NotificationCenter(): React.ReactElement {
  const [open, setOpen] = useState<boolean>(false);
  const [items, setItems] = useState<ReadonlyArray<Notification>>(INITIAL);
  const [filter, setFilter] = useState<Filter>("all");

  /* -------- listen for the global toggle event -------- */
  useEffect(() => {
    function onToggle(e: Event): void {
      const detail = (e as CustomEvent<{ open?: boolean }>).detail;
      setOpen(detail?.open ?? true);
    }
    function onClick(ev: MouseEvent): void {
      // Event delegation: any element with [data-notifications-trigger]
      // opens the panel. The Topbar bell button carries the attribute.
      const target = ev.target;
      if (!(target instanceof Element)) return;
      const trigger = target.closest("[data-notifications-trigger]");
      if (trigger) {
        ev.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("astrolobe:notifications:toggle", onToggle);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("astrolobe:notifications:toggle", onToggle);
      document.removeEventListener("click", onClick);
    };
  }, []);

  /* -------- Esc closes the panel -------- */
  useEffect(() => {
    if (!open) return undefined;
    function onKey(e: KeyboardEvent): void {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* -------- filter + counts -------- */
  const visible = useMemo<ReadonlyArray<Notification>>(() => {
    if (filter === "all") return items;
    return items.filter((n) => categoryToFilter(n.category) === filter);
  }, [items, filter]);

  const counts = useMemo(() => {
    return {
      all: items.length,
      alerts: items.filter((n) => n.category === "alert").length,
      operations: items.filter((n) => n.category === "op").length,
      announcements: items.filter((n) => n.category === "ann").length,
    } satisfies Record<Filter, number>;
  }, [items]);

  const unread = items.filter((n) => n.unread).length;

  /* -------- actions -------- */
  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const markAllRead = useCallback(() => {
    setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  if (!open) return <></>;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notification center"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 90,
        background: "rgba(0, 0, 0, 0.35)",
        animation: "as-nc-fade var(--as-dur-base) var(--as-ease-out)",
      }}
      onMouseDown={(e) => {
        // backdrop click closes; panel click does not
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <aside
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          width: 420,
          maxWidth: "100vw",
          background: "var(--as-surface-1)",
          borderLeft: "1px solid var(--as-line-strong)",
          boxShadow: "var(--as-shadow-lg)",
          display: "flex",
          flexDirection: "column",
          animation:
            "as-nc-slide var(--as-dur-base) var(--as-ease-out)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--as-space-3)",
            padding: "var(--as-space-5) var(--as-space-6)",
            borderBottom: "1px solid var(--as-line)",
          }}
        >
          <Ico name="bell" size={16} />
          <h2
            style={{
              margin: 0,
              fontFamily: "var(--as-font-display)",
              fontSize: 16,
              fontWeight: "var(--as-weight-medium)",
            }}
          >
            Notifications
          </h2>
          {unread > 0 && (
            <span
              className="as-chip as-chip--accent"
              style={{ marginLeft: 4 }}
            >
              {unread} new
            </span>
          )}
          <span style={{ flex: 1 }} />
          <button
            type="button"
            className="as-btn as-btn--ghost as-btn--sm"
            onClick={markAllRead}
            disabled={unread === 0}
          >
            Mark all read
          </button>
          <button
            type="button"
            className="as-btn as-btn--ghost as-btn--icon as-btn--sm"
            onClick={() => setOpen(false)}
            aria-label="Close notifications"
          >
            <Ico name="x" size={13} />
          </button>
        </div>

        {/* Filter chip row */}
        <div
          role="tablist"
          aria-label="Notification filters"
          style={{
            display: "flex",
            gap: "var(--as-space-2)",
            padding: "var(--as-space-3) var(--as-space-6)",
            borderBottom: "1px solid var(--as-line-faint)",
            flexWrap: "wrap",
          }}
        >
          {FILTERS.map((f) => {
            const isActive = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilter(f.id)}
                className={isActive ? "as-chip as-chip--accent" : "as-chip"}
                style={{ border: 0, cursor: "pointer" }}
              >
                {f.label} · {counts[f.id]}
              </button>
            );
          })}
        </div>

        {/* List */}
        <div
          style={{
            flex: 1,
            overflow: "auto",
            minHeight: 0,
          }}
        >
          {visible.length === 0 ? (
            <div
              style={{
                padding: "var(--as-space-10) var(--as-space-6)",
                color: "var(--as-text-tertiary)",
                fontFamily: "var(--as-font-mono)",
                fontSize: 12,
                textAlign: "center",
              }}
            >
              no notifications in this scope
            </div>
          ) : (
            visible.map((n, i) => (
              <NotificationRow
                key={n.id}
                n={n}
                isLast={i === visible.length - 1}
                onDismiss={() => dismiss(n.id)}
              />
            ))
          )}
        </div>
      </aside>

      {/* Keyframes — local to this render tree */}
      <style jsx>{`
        @keyframes as-nc-fade {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes as-nc-slide {
          from {
            transform: translateX(8px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}


/* ---------------------------------------------------------------------
   Row sub-component
   ------------------------------------------------------------------- */

function NotificationRow({
  n,
  isLast,
  onDismiss,
}: {
  n: Notification;
  isLast: boolean;
  onDismiss: () => void;
}): React.ReactElement {
  return (
    <div
      style={{
        display: "flex",
        gap: "var(--as-space-4)",
        padding: "var(--as-space-5) var(--as-space-6)",
        borderBottom: isLast ? 0 : "1px solid var(--as-line-faint)",
        background: n.unread ? "var(--as-surface-2)" : "transparent",
        alignItems: "flex-start",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          marginTop: 6,
          borderRadius: "var(--as-radius-full)",
          background: toneColor(n.tone),
          flexShrink: 0,
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "var(--as-space-3)",
          }}
        >
          <span
            style={{
              fontSize: 13,
              color: "var(--as-text-primary)",
              fontWeight: "var(--as-weight-medium)",
            }}
          >
            {n.title}
          </span>
          <span style={{ flex: 1 }} />
          <span
            style={{
              ...monoSm,
              color: "var(--as-text-tertiary)",
            }}
          >
            {n.when}
          </span>
        </div>
        <div
          style={{
            fontSize: 12,
            color: "var(--as-text-secondary)",
            marginTop: 4,
            lineHeight: 1.45,
          }}
        >
          {n.body}
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="as-btn as-btn--ghost as-btn--icon as-btn--sm"
        aria-label={`Dismiss: ${n.title}`}
        style={{ flexShrink: 0 }}
      >
        <Ico name="x" size={12} />
      </button>
    </div>
  );
}

export default NotificationCenter;

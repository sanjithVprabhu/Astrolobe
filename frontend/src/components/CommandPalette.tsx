"use client";

/**
 * CommandPalette — the global ⌘K overlay.
 *
 * Listens for `Cmd+K` (macOS) / `Ctrl+K` (everything else) anywhere
 * on the page, opens a dimmed-backdrop 640px-wide centered palette
 * with a search input, a sectioned list of commands, a top match
 * highlighted with brass left rail + accent-soft background, and a
 * footer with keyboard hints.
 *
 * Mounted globally by the root layout — no props, no consumer setup
 * needed. Self-contained: it owns its open/close state, filters its
 * own command list, and dispatches navigation/actions via
 * `window.location.assign(...)`.
 *
 * Keyboard:
 *   ⌘K / Ctrl+K   toggle the palette
 *   Esc           close
 *   ↑ / ↓         move active row
 *   ↵            execute the active row
 */

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Ico, type IconName } from "@/components/atoms/Ico";

/* ---------------------------------------------------------------------
   Command data — the static list of palette entries
   ------------------------------------------------------------------- */

type CommandKind = "section" | "action" | "nav" | "query";

interface CommandBase {
  kind: CommandKind;
}

interface SectionCommand extends CommandBase {
  kind: "section";
  label: string;
}

interface ExecCommand extends CommandBase {
  kind: "action" | "nav" | "query";
  id: string;
  label: string;
  icon: IconName;
  hint: string;
  /** Where clicking the row should send the user, if anywhere. */
  href?: string;
  /** If set, the row runs this on click instead of navigating. */
  run?: () => void;
  /** Free-form context for the search filter. */
  keywords?: string;
  /** Mono for query/identifier rows. */
  mono?: boolean;
}

type Command = SectionCommand | ExecCommand;

const COMMANDS: ReadonlyArray<Command> = [
  // Top match
  { kind: "section", label: "Top match" },
  {
    kind: "action",
    id: "explain-slow",
    label: "open EXPLAIN visualizer · q_8a3f12",
    icon: "bolt",
    hint: "↵",
    href: "/cluster/explain",
  },
  {
    kind: "action",
    id: "rerun",
    label: "rerun q_8a3f12 in workbench",
    icon: "play",
    hint: "⌘↵",
    href: "/cluster/workbench",
  },

  // Pages
  { kind: "section", label: "Pages · 4" },
  {
    kind: "nav",
    id: "nav-explain",
    label: "EXPLAIN visualizer",
    icon: "bolt",
    hint: "go",
    href: "/cluster/explain",
  },
  {
    kind: "nav",
    id: "nav-slow",
    label: "Slow queries · q_8a3f12",
    icon: "clock",
    hint: "go",
    href: "/cluster/slow-queries",
  },
  {
    kind: "nav",
    id: "nav-stats",
    label: "Query stats",
    icon: "pulse",
    hint: "go",
    href: "/cluster/query-stats",
  },
  {
    kind: "nav",
    id: "nav-ops",
    label: "Operations · compactions",
    icon: "refresh",
    hint: "go",
    href: "/cluster/operations",
  },

  // Recent queries
  { kind: "section", label: "Recent queries · 12" },
  {
    kind: "query",
    id: "q-ranked",
    label: "WITH ranked AS (SELECT id, body <-> EMBED($1)...",
    icon: "thread",
    hint: "↵ run",
    href: "/cluster/workbench",
    keywords: "ranked embed body",
    mono: true,
  },
  {
    kind: "query",
    id: "q-path",
    label: "SELECT u.id, COUNT(*) FROM users u JOIN PATH...",
    icon: "thread",
    hint: "↵ run",
    href: "/cluster/workbench",
    keywords: "users path count",
    mono: true,
  },

  // Actions
  { kind: "section", label: "Actions" },
  {
    kind: "action",
    id: "snap",
    label: "snapshot now",
    icon: "files",
    hint: "⌘B",
    href: "/cluster/backups",
  },
  {
    kind: "action",
    id: "vacuum",
    label: "vacuum documents",
    icon: "refresh",
    hint: "—",
    href: "/cluster/operations",
  },
  {
    kind: "action",
    id: "explain-json",
    label: "explain JSON · paste plan",
    icon: "ext",
    hint: "—",
    href: "/cluster/explain",
  },
  {
    kind: "action",
    id: "search-docs",
    label: "search docs · 'filtered ANN'",
    icon: "search",
    hint: "—",
    href: "/cluster/workbench",
    keywords: "search docs filtered ann",
  },
];

/* ---------------------------------------------------------------------
   Component
   ------------------------------------------------------------------- */

export function CommandPalette(): React.ReactElement {
  const router = useRouter();
  const [open, setOpen] = useState<boolean>(false);
  const [query, setQuery] = useState<string>("");
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  /* -------- open / close -------- */
  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIdx(0);
  }, []);

  const toggle = useCallback(() => {
    setOpen((o) => !o);
  }, []);

  /* -------- global key listener (⌘K / Ctrl+K) -------- */
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      const isK = e.key === "k" || e.key === "K";
      if (isK && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        toggle();
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, toggle, close]);

  /* -------- when opened, focus the input & reset -------- */
  useEffect(() => {
    if (open) {
      // Wait for next paint so the input is mounted
      const id = window.setTimeout(() => inputRef.current?.focus(), 0);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [open]);

  /* -------- filter the command list by query -------- */
  const filtered = useMemo<ReadonlyArray<Command>>(() => {
    if (!query.trim()) return COMMANDS;
    const q = query.trim().toLowerCase();
    // Keep section headers out of the flat list — we'll re-inject
    // them only for the first non-section match found downstream.
    return COMMANDS.filter((cmd) => {
      if (cmd.kind === "section") return false;
      const hay =
        cmd.label.toLowerCase() +
        " " +
        (cmd.keywords?.toLowerCase() ?? "");
      return hay.includes(q);
    });
  }, [query]);

  /* -------- active row (the highlighted "top match") -------- */
  const activeRowIndex = useMemo<number>(() => {
    if (!filtered.length) return 0;
    // The first non-section row in the original order is the "top
    // match" — that is the row the user wants by default.
    return 0;
  }, [filtered]);

  useEffect(() => {
    setActiveIdx(activeRowIndex);
  }, [activeRowIndex]);

  /* -------- click handler — exec a command -------- */
  const runCommand = useCallback(
    (cmd: ExecCommand) => {
      if (cmd.run) {
        cmd.run();
      } else if (cmd.href) {
        // Use Next router for SPA navigation; fallback to location.assign
        router.push(cmd.href);
      }
      close();
    },
    [router, close],
  );

  /* -------- keydown inside the input -------- */
  const onInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const target = filtered[activeIdx];
        if (target && target.kind !== "section") {
          runCommand(target);
        }
      }
    },
    [filtered, activeIdx, runCommand],
  );

  /* -------- scroll active row into view -------- */
  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-row-idx="${activeIdx}"]`,
    );
    if (el) {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [activeIdx, open]);

  if (!open) return <></>;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0, 0, 0, 0.55)",
        backdropFilter: "blur(2px)",
        WebkitBackdropFilter: "blur(2px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: 80,
        animation: "as-palette-fade var(--as-dur-base) var(--as-ease-out)",
      }}
      onMouseDown={(e) => {
        // Click on the backdrop closes the palette; click inside the
        // palette does not (mouseDown so we beat any input blur).
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        style={{
          width: 640,
          maxWidth: "calc(100vw - 32px)",
          background: "var(--as-surface-1)",
          border: "1px solid var(--as-line-strong)",
          borderRadius: "var(--as-radius-lg)",
          boxShadow: "var(--as-shadow-lg)",
          overflow: "hidden",
          animation: "as-palette-rise var(--as-dur-base) var(--as-ease-out)",
        }}
      >
        {/* Search input row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--as-space-4)",
            padding: "var(--as-space-4) var(--as-space-6)",
            borderBottom: "1px solid var(--as-line)",
          }}
        >
          <Ico name="search" size={16} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Type a command or search…"
            aria-label="Command search"
            style={{
              flex: 1,
              minWidth: 0,
              background: "transparent",
              border: 0,
              outline: 0,
              color: "var(--as-text-primary)",
              fontFamily: "var(--as-font-sans)",
              fontSize: 16,
              padding: 0,
            }}
          />
          <span className="as-kbd">esc</span>
        </div>

        {/* Filtered result list */}
        <div
          ref={listRef}
          role="listbox"
          aria-label="Commands"
          style={{
            maxHeight: 420,
            overflow: "auto",
          }}
        >
          {filtered.length === 0 && (
            <div
              style={{
                padding: "var(--as-space-7) var(--as-space-6)",
                color: "var(--as-text-tertiary)",
                fontFamily: "var(--as-font-mono)",
                fontSize: 12,
                textAlign: "center",
              }}
            >
              no commands match &quot;{query}&quot;
            </div>
          )}

          {query.trim() === "" &&
            COMMANDS.filter((c) => c.kind === "section").map(
              (s, i) =>
                s.kind === "section" ? (
                  <SectionHeader key={`sec-${i}`} label={s.label} />
                ) : null,
            )}

          {filtered.map((cmd, i) => {
            if (cmd.kind === "section") return null;
            const isActive = i === activeIdx;
            return (
              <CommandRow
                key={cmd.id}
                index={i}
                active={isActive}
                label={cmd.label}
                icon={cmd.icon}
                hint={cmd.hint}
                mono={cmd.mono ?? false}
                onActivate={() => runCommand(cmd)}
                onHover={() => setActiveIdx(i)}
              />
            );
          })}
        </div>

        {/* Footer hints */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--as-space-6)",
            padding: "var(--as-space-3) var(--as-space-6)",
            borderTop: "1px solid var(--as-line)",
            fontFamily: "var(--as-font-mono)",
            fontSize: 11,
            color: "var(--as-text-tertiary)",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--as-space-2)" }}>
            <span className="as-kbd">↑</span>
            <span className="as-kbd">↓</span>
            <span>nav</span>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--as-space-2)" }}>
            <span className="as-kbd">↵</span>
            <span>select</span>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--as-space-2)" }}>
            <span className="as-kbd">⌘</span>
            <span className="as-kbd">.</span>
            <span>filter scope</span>
          </span>
          <span style={{ flex: 1 }} />
          <span>{filtered.length} results</span>
        </div>
      </div>

      {/* Keyframe: enter animation — local stylesheet, no global leakage */}
      <style jsx>{`
        @keyframes as-palette-fade {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes as-palette-rise {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}


/* ---------------------------------------------------------------------
   Sub-components
   ------------------------------------------------------------------- */

function SectionHeader({ label }: { label: string }): React.ReactElement {
  return (
    <div
      className="as-eyebrow"
      style={{
        padding: "var(--as-space-4) var(--as-space-6) var(--as-space-1)",
        color: "var(--as-text-tertiary)",
      }}
    >
      {label}
    </div>
  );
}

function CommandRow({
  index,
  active,
  label,
  icon,
  hint,
  mono,
  onActivate,
  onHover,
}: {
  index: number;
  active: boolean;
  label: string;
  icon: IconName;
  hint: string;
  mono: boolean;
  onActivate: () => void;
  onHover: () => void;
}): React.ReactElement {
  return (
    <div
      role="option"
      aria-selected={active}
      data-row-idx={index}
      tabIndex={-1}
      onMouseDown={(e) => {
        // mousedown so we beat any input blur
        e.preventDefault();
        onActivate();
      }}
      onMouseMove={onHover}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--as-space-4)",
        padding: "var(--as-space-3) var(--as-space-6)",
        background: active ? "var(--as-accent-soft)" : "transparent",
        borderLeft: active
          ? "2px solid var(--as-accent)"
          : "2px solid transparent",
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <Ico name={icon} size={14} />
      <span
        style={{
          flex: 1,
          minWidth: 0,
          fontFamily: mono ? "var(--as-font-mono)" : "var(--as-font-sans)",
          fontSize: mono ? 12 : 13,
          color: "var(--as-text-primary)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: "var(--as-font-mono)",
          fontSize: 10,
          color: "var(--as-text-tertiary)",
          letterSpacing: 0,
        }}
      >
        {hint}
      </span>
    </div>
  );
}

export default CommandPalette;

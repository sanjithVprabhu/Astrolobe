// =====================================================================
// Astrolobe · Landing page
// ---------------------------------------------------------------------
// Public marketing page at `/`. Server Component — no `"use client"`.
// Uses only `as-*` classes from components.css + `var(--as-*)` tokens
// from globals.css. Auth-gated; `auth.ts` lists `/` in PUBLIC_PATHS.
//
// Three sections (W10.1 → W10.3):
//   1. Hero — full-width, centered, brass CTA, astrolabe mark
//   2. Features + Benchmarks — 4 modality cards + recall@k table
//   3. Footer — final CTA, links, copyright, build version
// =====================================================================

import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/atoms/Mark";

export const metadata: Metadata = {
  title: "Astrolobe — one database for relational, vector, text, and graph",
  description:
    "Astrolobe fuses relational, vector, full-text, and graph in one engine. One substrate, one WAL, one cost model. Open source, single-node first.",
  openGraph: {
    title: "Astrolobe — one database for relational, vector, text, and graph",
    description:
      "Not four systems stitched together. One engine, one WAL, one cost model.",
    type: "website",
  },
};

// --- Feature card data ------------------------------------------------
// One per LL access pattern. Modality hue is sourced from --as-modal-*
// tokens; the chip colour is applied via as-chip--{rel|vec|txt|gph}.

interface Feature {
  chip: "REL" | "VEC" | "TXT" | "GPH";
  chipClass: "as-chip--rel" | "as-chip--vec" | "as-chip--txt" | "as-chip--gph";
  title: string;
  body: string;
  // The visual is an inline SVG keyed by name. We pass it to the renderer
  // below — keep visual data declarative, not a string of JSX per card.
  visual: "rel" | "vec" | "txt" | "gph";
}

const FEATURES: readonly Feature[] = [
  {
    chip: "REL",
    chipClass: "as-chip--rel",
    title: "Relational · typed columns, B-tree ranges, MVCC",
    body:
      "Scalar columns with plain + null encodings, sorted indexes for O(log N + matches) range scans, and the same MVCC snapshot model every other modality inherits. No bolt-on SQL — just typed columns, in the same file, under the same transaction.",
    visual: "rel",
  },
  {
    chip: "VEC",
    chipClass: "as-chip--vec",
    title: "Vector · 8-bit HNSW with on-disk byte layout",
    body:
      "Per-dimension scalar quantization for traversal, full-precision rerank, BFS-reordered graph for cache locality. The HNSW section lives inside the same .vss file as the column it indexes — recall@10 = 1.0 across the bytes round-trip.",
    visual: "vec",
  },
  {
    chip: "TXT",
    chipClass: "as-chip--txt",
    title: "Text · BM25 with a sorted term dictionary",
    body:
      "Tokenized, BM25-scored, with AND/OR boolean matching. The term dictionary is sorted, postings are delta + varint — the whole text section embeds in the .vss file and queries stream directly from the bytes.",
    visual: "txt",
  },
  {
    chip: "GPH",
    chipClass: "as-chip--gph",
    title: "Graph · CSR adjacency + bloom-filtered reverse",
    body:
      "Forward and reverse CSR over (source, target) edges, a bloom filter over targets so cross-file reverse traversal is bounded, and depth-limited BFS that fuses with vector + text in the same plan. No separate graph DB.",
    visual: "gph",
  },
];

// --- Benchmark data ---------------------------------------------------
// Source of truth: README.md (Head-to-head vs pgvector and Qdrant, 50k×128).
// The table renders the LL column in primary tone; pgvector / qdrant
// are read-only — we don't editorialize the values, the numbers speak.

interface BenchRow {
  selectivity: string;
  matched: string;
  ll: string;
  pgvector: string;
  qdrant: string;
  strategy: string;
}

const BENCH: readonly BenchRow[] = [
  { selectivity: "0.005", matched: "245",   ll: "1.000", pgvector: "1.000", qdrant: "1.000", strategy: "pre-filter" },
  { selectivity: "0.02",  matched: "978",   ll: "1.000", pgvector: "0.077", qdrant: "1.000", strategy: "pre-filter" },
  { selectivity: "0.05",  matched: "2,447", ll: "1.000", pgvector: "0.201", qdrant: "1.000", strategy: "pre-filter" },
  { selectivity: "0.10",  matched: "4,894", ll: "1.000", pgvector: "0.285", qdrant: "1.000", strategy: "pre-filter" },
  { selectivity: "0.25",  matched: "12,236",ll: "0.977", pgvector: "0.323", qdrant: "1.000", strategy: "post-filter" },
  { selectivity: "0.50",  matched: "24,472",ll: "0.939", pgvector: "0.352", qdrant: "1.000", strategy: "post-filter" },
  { selectivity: "1.00",  matched: "48,944",ll: "0.964", pgvector: "0.403", qdrant: "1.000", strategy: "post-filter" },
];

// --- Visual renderer --------------------------------------------------
// One per modality. Every visual is 240×120, 1.6 stroke, currentColor.
// Tokens used: --as-modal-{relational,vector,text,graph} for the hue;
// the wrapper sets `color` to the modality token, and the SVG inherits.

function FeatureVisual({ kind }: { kind: Feature["visual"] }) {
  switch (kind) {
    case "rel":
      // 3×4 grid of cells with one column darker — a typed schema.
      return (
        <svg
          viewBox="0 0 240 120"
          width="100%"
          height="100%"
          style={{ display: "block" }}
          aria-hidden
        >
          {[0, 1, 2, 3].map((row) => (
            <g key={row}>
              {[0, 1, 2, 3, 4].map((col) => (
                <rect
                  key={col}
                  x={16 + col * 42}
                  y={16 + row * 24}
                  width={36}
                  height={18}
                  rx={2}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={col === 1 ? 0.85 : 0.25}
                  strokeWidth={col === 1 ? 1.6 : 1}
                />
              ))}
            </g>
          ))}
          {/* brass dot — primary key column indicator */}
          <circle cx={34} cy={25} r={2.2} fill="currentColor" stroke="none" />
        </svg>
      );

    case "vec":
      // Two clusters of dots with a query point + dashed nearest-neighbour.
      const cx = 120,
        cy = 60;
      const points: Array<[number, number, number]> = [
        [60, 40, 0.55],
        [75, 55, 0.7],
        [55, 70, 0.5],
        [90, 35, 0.65],
        [50, 50, 0.5],
        [80, 75, 0.55],
        [165, 40, 0.55],
        [180, 55, 0.7],
        [160, 70, 0.5],
        [195, 35, 0.65],
        [170, 80, 0.55],
        [190, 50, 0.5],
        [200, 75, 0.5],
        [150, 90, 0.45],
        [210, 60, 0.6],
        [175, 25, 0.5],
      ];
      return (
        <svg
          viewBox="0 0 240 120"
          width="100%"
          height="100%"
          style={{ display: "block" }}
          aria-hidden
        >
          {/* HNSW edges — a few faint lines between neighbours */}
          {points.slice(0, 6).map(([x1, y1], i) =>
            points.slice(0, 6).slice(i + 1, i + 3).map(([x2, y2], j) => (
              <line
                key={`e1-${i}-${j}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                strokeOpacity={0.18}
                strokeWidth={1}
                strokeDasharray="2 2"
              />
            ))
          )}
          {points.map(([x, y, o], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={3}
              fill="currentColor"
              fillOpacity={o}
            />
          ))}
          {/* query point — ringed */}
          <circle cx={cx} cy={cy} r={5} fill="none" stroke="currentColor" strokeWidth={1.6} />
          <circle cx={cx} cy={cy} r={1.6} fill="currentColor" />
        </svg>
      );

    case "txt":
      // A scroll / document with highlight bars and a query line.
      return (
        <svg
          viewBox="0 0 240 120"
          width="100%"
          height="100%"
          style={{ display: "block" }}
          aria-hidden
        >
          {/* doc outline */}
          <rect
            x={32}
            y={14}
            width={132}
            height={92}
            rx={3}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.55}
            strokeWidth={1.4}
          />
          {/* text lines */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line
              key={i}
              x1={42}
              x2={i === 2 ? 152 : i === 4 ? 138 : 154}
              y1={30 + i * 12}
              y2={30 + i * 12}
              stroke="currentColor"
              strokeOpacity={i === 2 || i === 4 ? 0.95 : 0.28}
              strokeWidth={i === 2 || i === 4 ? 2.4 : 1.2}
              strokeLinecap="round"
            />
          ))}
          {/* query funnel */}
          <path
            d="M180 18 L226 18 L210 56 L210 100 L196 100 L196 56 Z"
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.85}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          {/* query term tick */}
          <line
            x1={184}
            x2={222}
            y1={28}
            y2={28}
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </svg>
      );

    case "gph":
      // A small graph — nodes + edges, one path highlighted.
      const nodes: Array<[number, number, number, boolean]> = [
        [30,  30, 0.45, false],
        [70,  60, 0.55, false],
        [50,  90, 0.5,  true],
        [110, 30, 0.6,  true],
        [120, 80, 0.55, true],
        [170, 50, 0.5,  false],
        [200, 30, 0.6,  false],
        [195, 85, 0.55, false],
      ];
      const edges: Array<[number, number, boolean]> = [
        [0, 1, false], [0, 3, false], [1, 2, true],  [1, 4, true],
        [3, 4, true],  [3, 5, false], [4, 5, false], [5, 6, false],
        [5, 7, false], [4, 7, false],
      ];
      return (
        <svg
          viewBox="0 0 240 120"
          width="100%"
          height="100%"
          style={{ display: "block" }}
          aria-hidden
        >
          {edges.map(([a, b, hot], i) => {
            // `!` satisfies noUncheckedIndexedAccess: all indices are
            // hardcoded in the local arrays above and are in range.
            const [, x1, y1] = nodes[a]!;
            const [, x2, y2] = nodes[b]!;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                strokeOpacity={hot ? 0.95 : 0.22}
                strokeWidth={hot ? 1.6 : 1}
              />
            );
          })}
          {nodes.map(([x, y, o, hot], i) => (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r={hot ? 5 : 3.4}
                fill={hot ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth={hot ? 0 : 1.4}
                strokeOpacity={hot ? 1 : o + 0.3}
              />
            </g>
          ))}
        </svg>
      );
  }
}

// --- Hero backdrop ----------------------------------------------------
// A radial grid + a slow-rotating astrolabe halo behind the hero copy.
// Pure CSS keyframes (defined inline via the class on the wrapper) — no
// JS, no framer-motion.

function HeroBackdrop() {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      {/* the radial-masked grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(var(--as-line-faint) 1px, transparent 1px), linear-gradient(90deg, var(--as-line-faint) 1px, transparent 1px)",
          backgroundSize: "var(--as-space-10) var(--as-space-10)",
          maskImage:
            "radial-gradient(circle at 50% 55%, black 0%, transparent 70%)",
          WebkitMaskImage:
            "radial-gradient(circle at 50% 55%, black 0%, transparent 70%)",
          opacity: 0.55,
        }}
      />
      {/* brass halo — slow breathing pulse */}
      <div
        className="as-hero-halo"
        style={{
          position: "absolute",
          left: "50%",
          top: "58%",
          width: 720,
          height: 720,
          marginLeft: -360,
          marginTop: -360,
          background:
            "radial-gradient(circle, var(--as-accent-soft) 0%, transparent 60%)",
          opacity: 0.7,
        }}
      />
      {/* astrolabe mark — slow rotation */}
      <div
        className="as-hero-mark"
        style={{
          position: "absolute",
          left: "50%",
          top: "58%",
          marginLeft: -56,
          marginTop: -56,
          opacity: 0.9,
        }}
      >
        <Mark size={112} ring hollow />
      </div>
    </div>
  );
}

// --- Page -------------------------------------------------------------

export default function HomePage() {
  return (
    <>
      {/* Local landing-page styles — animation only; visual values are
          all --as-* tokens. <style> inside a server component is
          emitted to the head and deduped per route by Next.js. */}
      <style>{`
        @keyframes as-hero-breathe {
          0%, 100% { transform: scale(1);   opacity: 0.7; }
          50%      { transform: scale(1.08); opacity: 0.95; }
        }
        @keyframes as-hero-spin {
          to { transform: rotate(360deg); }
        }
        .as-hero-halo  { animation: as-hero-breathe 6.5s var(--as-ease-in-out) infinite; }
        .as-hero-mark  { animation: as-hero-spin 90s linear infinite; }

        /* subtle column-divider lines in the benchmark head, drawn
           from the line-faint token */
        .as-bench-eyebrow {
          font-family: var(--as-font-mono);
          font-size: var(--as-text-11);
          letter-spacing: var(--as-tracking-eyebrow);
          text-transform: uppercase;
          color: var(--as-text-tertiary);
        }
        .as-bench-num {
          font-family: var(--as-font-mono);
          font-variant-numeric: tabular-nums;
          font-size: var(--as-text-13);
        }
        .as-bench-row {
          display: grid;
          grid-template-columns: 96px 88px 1fr 1fr 1fr 1fr;
          align-items: center;
          gap: var(--as-space-5);
          padding: var(--as-space-4) var(--as-space-6);
          border-bottom: 1px solid var(--as-line-faint);
          transition: background var(--as-dur-quick) var(--as-ease-default);
        }
        .as-bench-row:hover { background: var(--as-surface-2); }
        .as-bench-row:last-child { border-bottom: 0; }
        .as-bench-head {
          background: var(--as-surface-2);
          color: var(--as-text-tertiary);
        }
        .as-bench-cell-ll { color: var(--as-text-primary); font-weight: var(--as-weight-medium); }
        .as-bench-cell-pg { color: var(--as-text-secondary); }
        .as-bench-cell-qd { color: var(--as-text-secondary); }
        .as-bench-cell-best { color: var(--as-success); }

        @media (max-width: 720px) {
          .as-bench-row {
            grid-template-columns: 80px 1fr 1fr 1fr;
          }
          .as-bench-row > .as-bench-col-matched,
          .as-bench-row > .as-bench-col-strategy { display: none; }
        }
      `}</style>

      <div
        style={{
          minHeight: "100dvh",
          background: "var(--as-bg)",
          color: "var(--as-text-primary)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* =============================================================
            W10.1 · HERO
            ============================================================= */}
        <section
          style={{
            position: "relative",
            minHeight: "100dvh",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            padding:
              "calc(var(--as-topbar-h) + var(--as-space-16)) var(--as-space-6) var(--as-space-16)",
            overflow: "hidden",
          }}
        >
          <HeroBackdrop />

          {/* top utility bar — wordmark + login link */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "var(--as-topbar-h)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 var(--as-space-8)",
              zIndex: 2,
            }}
          >
            <Link
              href="/"
              className="as-shell-brand"
              style={{ textDecoration: "none" }}
              aria-label="Astrolobe home"
            >
              <span
                className="as-mark as-mark--ring"
                aria-hidden
              />
              <span
                style={{
                  fontFamily: "var(--as-font-display)",
                  fontSize: "var(--as-text-14)",
                  fontWeight: "var(--as-weight-semibold)",
                  letterSpacing: "var(--as-tracking-snug)",
                  color: "var(--as-text-primary)",
                }}
              >
                Astrolobe
              </span>
            </Link>
            <nav
              aria-label="Marketing primary"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-6)",
              }}
            >
              <Link
                href="https://docs.astrolabe.io"
                className="as-eyebrow"
                style={{
                  textDecoration: "none",
                  color: "var(--as-text-tertiary)",
                }}
              >
                Docs
              </Link>
              <Link
                href="/login"
                className="as-eyebrow"
                style={{
                  textDecoration: "none",
                  color: "var(--as-text-tertiary)",
                }}
              >
                Sign in
              </Link>
            </nav>
          </div>

          <div
            style={{
              position: "relative",
              zIndex: 1,
              width: "100%",
              maxWidth: "var(--as-shell-max)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: "var(--as-space-8)",
            }}
          >
            <div className="as-eyebrow">
              open source · single-node first · v0
            </div>

            <h1
              style={{
                margin: 0,
                fontFamily: "var(--as-font-display)",
                fontSize: "var(--as-text-88)",
                fontWeight: "var(--as-weight-medium)",
                lineHeight: "var(--as-leading-tight)",
                letterSpacing: "var(--as-tracking-tight)",
                color: "var(--as-text-primary)",
                maxWidth: 1100,
              }}
            >
              One database for{" "}
              <span style={{ color: "var(--as-text-primary)" }}>
                relational, vector, full-text, and graph.
              </span>{" "}
              <em className="as-italic" style={{ color: "var(--as-text-secondary)" }}>
                one cost model, one WAL.
              </em>
            </h1>

            <p
              style={{
                margin: 0,
                fontSize: "var(--as-text-22)",
                lineHeight: "var(--as-leading-snug)",
                color: "var(--as-text-secondary)",
                maxWidth: 760,
                fontWeight: "var(--as-weight-regular)",
              }}
            >
              Not four systems stitched together. A single record is a row,
              a vector, a document, and a graph node at once &mdash; one
              query fuses all four, one transaction makes a write visible
              across all of them at the same instant.
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-5)",
                flexWrap: "wrap",
                justifyContent: "center",
                marginTop: "var(--as-space-4)",
              }}
            >
              <Link
                href="/signup"
                className="as-btn as-btn--primary as-btn--lg"
                style={{ textDecoration: "none" }}
              >
                Get started
                <span aria-hidden style={{ marginLeft: 2 }}>→</span>
              </Link>
              <Link
                href="https://github.com/sanjithts/Astrolobe"
                className="as-btn as-btn--secondary as-btn--lg"
                style={{ textDecoration: "none" }}
              >
                View on GitHub
              </Link>
            </div>

            <div
              style={{
                marginTop: "var(--as-space-8)",
                display: "flex",
                alignItems: "center",
                gap: "var(--as-space-4)",
                color: "var(--as-text-tertiary)",
              }}
            >
              <span className="as-eyebrow">try it in 60 seconds</span>
              <code
                style={{
                  fontFamily: "var(--as-font-mono)",
                  fontSize: "var(--as-text-12)",
                  padding: "var(--as-space-2) var(--as-space-4)",
                  background: "var(--as-code-bg)",
                  color: "var(--as-text-primary)",
                  border: "1px solid var(--as-code-border)",
                  borderRadius: "var(--as-radius-sm)",
                }}
              >
                cargo run --release -p ll-query --example wedge
              </code>
            </div>
          </div>
        </section>

        {/* =============================================================
            W10.2 · FEATURES + BENCHMARKS
            ============================================================= */}
        <section
          style={{
            padding:
              "var(--as-space-32) var(--as-space-6) var(--as-space-24)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "var(--as-shell-max)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--as-space-20)",
            }}
          >
            {/* Features block ------------------------------------------------- */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--as-space-10)",
              }}
            >
              <header
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-4)",
                  maxWidth: 760,
                }}
              >
                <div className="as-eyebrow">four modalities · one engine</div>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "var(--as-font-display)",
                    fontSize: "var(--as-text-48)",
                    fontWeight: "var(--as-weight-medium)",
                    lineHeight: "var(--as-leading-tight)",
                    letterSpacing: "var(--as-tracking-tight)",
                    color: "var(--as-text-primary)",
                  }}
                >
                  The index, the storage, the WAL, the MVCC model &mdash;
                  shared. <em className="as-italic" style={{ color: "var(--as-text-secondary)" }}>shared honestly.</em>
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontSize: "var(--as-text-18)",
                    lineHeight: "var(--as-leading-body)",
                    color: "var(--as-text-secondary)",
                    maxWidth: 720,
                  }}
                >
                  Each modality is a real, native index &mdash; not a
                  sidecar pretending to be one. They live in the same
                  <code
                    style={{
                      fontFamily: "var(--as-font-mono)",
                      fontSize: "0.9em",
                      padding: "1px 6px",
                      margin: "0 4px",
                      background: "var(--as-code-bg)",
                      border: "1px solid var(--as-code-border)",
                      borderRadius: "var(--as-radius-xs)",
                    }}
                  >
                    .vss
                  </code>
                  file under one WAL and one MVCC snapshot.
                </p>
              </header>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "var(--as-space-6)",
                }}
              >
                {FEATURES.map((f) => (
                  <article
                    key={f.chip}
                    className="as-card"
                    style={{
                      padding: 0,
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: "var(--as-space-5)",
                        right: "var(--as-space-5)",
                        zIndex: 1,
                      }}
                    >
                      <span className={`as-chip as-chip--lg ${f.chipClass}`}>
                        {f.chip}
                      </span>
                    </div>
                    <div
                      style={{
                        padding: "var(--as-space-8) var(--as-space-8) var(--as-space-6)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "var(--as-space-4)",
                      }}
                    >
                      <h3
                        style={{
                          margin: 0,
                          fontFamily: "var(--as-font-display)",
                          fontSize: "var(--as-text-22)",
                          fontWeight: "var(--as-weight-medium)",
                          letterSpacing: "var(--as-tracking-snug)",
                          lineHeight: "var(--as-leading-snug)",
                          color: "var(--as-text-primary)",
                          maxWidth: 460,
                          paddingRight: 60,
                        }}
                      >
                        {f.title}
                      </h3>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "var(--as-text-14)",
                          lineHeight: "var(--as-leading-body)",
                          color: "var(--as-text-secondary)",
                          maxWidth: 520,
                        }}
                      >
                        {f.body}
                      </p>
                    </div>
                    <div
                      style={{
                        margin: "0 var(--as-space-8) var(--as-space-6)",
                        height: 132,
                        background: "var(--as-code-bg)",
                        border: "1px solid var(--as-code-border)",
                        borderRadius: "var(--as-radius-md)",
                        padding: "var(--as-space-4)",
                        // The visual colour follows the modality hue.
                        // We use a `color` declaration so the inline SVG
                        // (which uses `currentColor`) picks it up.
                        color:
                          f.visual === "rel"
                            ? "var(--as-modal-relational)"
                            : f.visual === "vec"
                            ? "var(--as-modal-vector)"
                            : f.visual === "txt"
                            ? "var(--as-modal-text)"
                            : "var(--as-modal-graph)",
                      }}
                    >
                      <FeatureVisual kind={f.visual} />
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Benchmark block ---------------------------------------------- */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--as-space-10)",
              }}
            >
              <header
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-4)",
                  maxWidth: 760,
                }}
              >
                <div className="as-eyebrow">head-to-head · recall@10</div>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "var(--as-font-display)",
                    fontSize: "var(--as-text-48)",
                    fontWeight: "var(--as-weight-medium)",
                    lineHeight: "var(--as-leading-tight)",
                    letterSpacing: "var(--as-tracking-tight)",
                    color: "var(--as-text-primary)",
                  }}
                >
                  Filtered vector search, out of the box.{" "}
                  <em className="as-italic" style={{ color: "var(--as-text-secondary)" }}>
                    no knobs to tune.
                  </em>
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontSize: "var(--as-text-18)",
                    lineHeight: "var(--as-leading-body)",
                    color: "var(--as-text-secondary)",
                    maxWidth: 720,
                  }}
                >
                  50k vectors at 128 dimensions, k = 10, each system at
                  defaults. Recall@k on the filtered set &mdash; the
                  configuration every AI app actually runs. Numbers
                  from the project README.
                </p>
              </header>

              <div
                className="as-card"
                style={{ padding: 0, overflow: "hidden" }}
              >
                <div
                  className="as-bench-row as-bench-head"
                  style={{ borderBottom: "1px solid var(--as-line)" }}
                >
                  <span className="as-bench-eyebrow">selectivity</span>
                  <span className="as-bench-eyebrow as-bench-col-matched">
                    matched
                  </span>
                  <span className="as-bench-eyebrow">LL</span>
                  <span className="as-bench-eyebrow">pgvector</span>
                  <span className="as-bench-eyebrow">Qdrant</span>
                  <span className="as-bench-eyebrow as-bench-col-strategy">
                    strategy
                  </span>
                </div>
                {BENCH.map((r, i) => {
                  // Per-row best column — simple numeric compare on the
                  // three recall strings. "1.000" beats "0.9xx" lexically.
                  const vals = [r.ll, r.pgvector, r.qdrant];
                  const max = vals.reduce((a, b) => (a > b ? a : b));
                  const llIsBest = r.ll === max;
                  return (
                    <div
                      key={r.selectivity}
                      className="as-bench-row"
                      style={{
                        background:
                          i % 2 === 1 ? "var(--as-surface-2)" : "transparent",
                      }}
                    >
                      <span
                        className="as-bench-num"
                        style={{ color: "var(--as-text-primary)" }}
                      >
                        {r.selectivity}
                      </span>
                      <span
                        className="as-bench-num as-bench-col-matched"
                        style={{ color: "var(--as-text-tertiary)" }}
                      >
                        {r.matched}
                      </span>
                      <span
                        className={
                          "as-bench-num " +
                          (llIsBest
                            ? "as-bench-cell-best"
                            : "as-bench-cell-ll")
                        }
                      >
                        {r.ll}
                      </span>
                      <span
                        className={
                          "as-bench-num " +
                          (!llIsBest && r.pgvector === max
                            ? "as-bench-cell-best"
                            : "as-bench-cell-pg")
                        }
                      >
                        {r.pgvector}
                      </span>
                      <span
                        className={
                          "as-bench-num " +
                          (!llIsBest && r.qdrant === max
                            ? "as-bench-cell-best"
                            : "as-bench-cell-qd")
                        }
                      >
                        {r.qdrant}
                      </span>
                      <span
                        className="as-bench-num as-bench-col-strategy"
                        style={{ color: "var(--as-text-tertiary)" }}
                      >
                        {r.strategy}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: "var(--as-text-13)",
                  lineHeight: "var(--as-leading-body)",
                  color: "var(--as-text-tertiary)",
                  maxWidth: 760,
                }}
              >
                pgvector&rsquo;s default filtered query post-filters and
                collapses across the moderate selectivity range. Qdrant&rsquo;s
                filterable HNSW holds recall at default parameters. The
                LL column is the cost model picking pre-filter when the
                predicate is selective, post-filter when it isn&rsquo;t.
                Read the methodology in
                <Link
                  href="https://github.com/sanjithts/Astrolobe/blob/main/bench/BENCHMARKS.md"
                  style={{
                    color: "var(--as-text-secondary)",
                    textDecoration: "underline",
                    textUnderlineOffset: 3,
                    marginLeft: 4,
                  }}
                >
                  bench/BENCHMARKS.md
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        {/* =============================================================
            W10.3 · FOOTER + FINAL CTA
            ============================================================= */}
        <footer
          style={{
            padding:
              "var(--as-space-24) var(--as-space-6) var(--as-space-10)",
            background: "var(--as-bg)",
            borderTop: "1px solid var(--as-line)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "var(--as-shell-max)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--as-space-16)",
            }}
          >
            {/* Final CTA ---------------------------------------------------- */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "var(--as-space-6)",
                textAlign: "center",
                padding: "var(--as-space-12) 0",
              }}
            >
              <div className="as-eyebrow">ready when you are</div>
              <h2
                style={{
                  margin: 0,
                  fontFamily: "var(--as-font-display)",
                  fontSize: "var(--as-text-64)",
                  fontWeight: "var(--as-weight-medium)",
                  lineHeight: "var(--as-leading-tight)",
                  letterSpacing: "var(--as-tracking-tight)",
                  color: "var(--as-text-primary)",
                  maxWidth: 900,
                }}
              >
                Ship one engine.{" "}
                <em className="as-italic" style={{ color: "var(--as-text-secondary)" }}>
                  not four.
                </em>
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: "var(--as-text-18)",
                  lineHeight: "var(--as-leading-body)",
                  color: "var(--as-text-secondary)",
                  maxWidth: 640,
                }}
              >
                Apache 2.0. Single-node first. Distribution later,
                additively. The wedge query runs in 60 seconds from a
                fresh clone.
              </p>
              <div
                style={{
                  display: "flex",
                  gap: "var(--as-space-4)",
                  marginTop: "var(--as-space-2)",
                }}
              >
                <Link
                  href="/signup"
                  className="as-btn as-btn--primary as-btn--lg"
                  style={{ textDecoration: "none" }}
                >
                  Get started
                </Link>
                <Link
                  href="https://github.com/sanjithts/Astrolobe"
                  className="as-btn as-btn--secondary as-btn--lg"
                  style={{ textDecoration: "none" }}
                >
                  Read the spec
                </Link>
              </div>
            </div>

            {/* 4-column link grid -------------------------------------------- */}
            <nav
              aria-label="Footer"
              style={{
                display: "grid",
                gridTemplateColumns: "1.4fr repeat(4, 1fr)",
                gap: "var(--as-space-12)",
                paddingTop: "var(--as-space-12)",
                borderTop: "1px solid var(--as-line-faint)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--as-space-4)",
                }}
              >
                <Link
                  href="/"
                  className="as-shell-brand"
                  style={{ textDecoration: "none" }}
                  aria-label="Astrolobe home"
                >
                  <span className="as-mark as-mark--ring" aria-hidden />
                  <span
                    style={{
                      fontFamily: "var(--as-font-display)",
                      fontSize: "var(--as-text-16)",
                      fontWeight: "var(--as-weight-semibold)",
                      letterSpacing: "var(--as-tracking-snug)",
                      color: "var(--as-text-primary)",
                    }}
                  >
                    Astrolobe
                  </span>
                </Link>
                <p
                  style={{
                    margin: 0,
                    fontSize: "var(--as-text-13)",
                    lineHeight: "var(--as-leading-body)",
                    color: "var(--as-text-tertiary)",
                    maxWidth: 280,
                  }}
                >
                  An AI-native database. One storage substrate, one WAL,
                  one MVCC model. Open source under Apache 2.0.
                </p>
              </div>

              <FooterColumn
                heading="Product"
                links={[
                  { label: "Features",         href: "#features" },
                  { label: "Benchmarks",       href: "#benchmarks" },
                  { label: "Roadmap",          href: "https://github.com/sanjithts/Astrolobe#roadmap" },
                  { label: "Pricing",          href: "/signup" },
                ]}
              />
              <FooterColumn
                heading="Developers"
                links={[
                  { label: "Docs",             href: "https://docs.astrolabe.io" },
                  { label: "API reference",    href: "https://docs.astrolabe.io/api" },
                  { label: "GitHub",           href: "https://github.com/sanjithts/Astrolobe" },
                  { label: "TechSpec",         href: "https://github.com/sanjithts/Astrolobe/tree/main/TechSpec" },
                ]}
              />
              <FooterColumn
                heading="Resources"
                links={[
                  { label: "Wedge example",    href: "https://github.com/sanjithts/Astrolobe#try-it-in-60-seconds" },
                  { label: "Docker",           href: "https://github.com/sanjithts/Astrolobe#docker" },
                  { label: "Sign in",          href: "/login" },
                  { label: "Create account",   href: "/signup" },
                ]}
              />
              <FooterColumn
                heading="Trust"
                links={[
                  { label: "Status",           href: "https://status.astrolobe.io" },
                  { label: "Privacy",          href: "/privacy" },
                  { label: "Security",         href: "https://github.com/sanjithts/Astrolobe/security" },
                  { label: "License",          href: "https://github.com/sanjithts/Astrolobe/blob/main/LICENSE" },
                ]}
              />
            </nav>

            {/* Bottom row: copyright + version --------------------------------- */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "var(--as-space-4)",
                paddingTop: "var(--as-space-8)",
                borderTop: "1px solid var(--as-line-faint)",
                flexWrap: "wrap",
              }}
            >
              <span
                className="as-eyebrow"
                style={{ color: "var(--as-text-tertiary)" }}
              >
                © 2025 Astrolobe · Apache 2.0
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "var(--as-space-3)",
                  color: "var(--as-text-tertiary)",
                  fontFamily: "var(--as-font-mono)",
                  fontSize: "var(--as-text-11)",
                  letterSpacing: "var(--as-tracking-mono-cap)",
                  textTransform: "uppercase",
                }}
              >
                <span
                  className="as-pulse"
                  style={{ width: 6, height: 6 }}
                  aria-hidden
                />
                build 0.1.0-pre · console public · v0
              </span>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

// --- Footer column ----------------------------------------------------

interface FooterLink {
  label: string;
  href: string;
}

function FooterColumn({
  heading,
  links,
}: {
  heading: string;
  links: readonly FooterLink[];
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--as-space-3)",
        minWidth: 0,
      }}
    >
      <div
        className="as-eyebrow"
        style={{
          color: "var(--as-text-secondary)",
          marginBottom: "var(--as-space-2)",
        }}
      >
        {heading}
      </div>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: "var(--as-space-3)",
        }}
      >
        {links.map((l) => (
          <li key={l.label}>
            <Link
              href={l.href}
              style={{
                color: "var(--as-text-tertiary)",
                textDecoration: "none",
                fontSize: "var(--as-text-13)",
                lineHeight: "var(--as-leading-body)",
                transition: "color var(--as-dur-quick) var(--as-ease-default)",
              }}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

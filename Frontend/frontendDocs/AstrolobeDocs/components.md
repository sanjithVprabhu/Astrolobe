# Astrolabe · Components

> Reusable component styles. All values come from [`tokens.css`](../tokens.css);
> this file documents the classes in [`components.css`](../components.css).
> Class prefix is `as-`. Components are theme-agnostic — they inherit from
> `[data-theme="dark|light"]` on the document root.

The console screens (Stage 4) also build a few **React shells** on top of these
classes (`OrgShell`, `ClusterShell`, `AuthShell`, `Topbar`, sidebars). Those are
documented inline at the end and live in [`stage4-all-shell.jsx`](../stage4-all-shell.jsx).

---

## Table of contents

1. [Buttons](#1-buttons)
2. [Inputs](#2-inputs)
3. [Chips, pills, kbd, count](#3-chips-pills-kbd-count)
4. [Cards](#4-cards)
5. [Bubbles · the Command thread vocabulary](#5-bubbles--the-command-thread-vocabulary)
6. [KPI rows + sparkline](#6-kpi-rows--sparkline)
7. [Blocks · code, EXPLAIN, file rows, syslog, toast, divider](#7-blocks--code-explain-file-rows-syslog-toast-divider)
8. [Avatar, brand mark, pulse](#8-avatar-brand-mark-pulse)
9. [Icons](#9-icons)
10. [React shells (console scaffolds)](#10-react-shells-console-scaffolds)

---

## 1. Buttons

Variants: `primary` · `secondary` · `ghost` · `destructive` · `command`
Sizes: `sm` · `md` (default) · `lg` · `icon`
States: `:hover` · `:focus-visible` (3px brass ring) · `:active` · `:disabled` · `[data-loading]`

```html
<button class="as-btn as-btn--primary">Run query</button>
<button class="as-btn as-btn--secondary">EXPLAIN</button>
<button class="as-btn as-btn--ghost as-btn--sm">All →</button>
<button class="as-btn as-btn--destructive">Abort migration</button>
<button class="as-btn as-btn--command">RUN ↵</button>
<button class="as-btn as-btn--ghost as-btn--icon as-btn--sm" aria-label="More"><svg class="as-ico">…</svg></button>
<button class="as-btn as-btn--primary" data-loading="true">Saving</button>

<!-- joined group -->
<div class="as-btn-group">
  <button class="as-btn">Tree</button>
  <button class="as-btn">DAG</button>
  <button class="as-btn">Text</button>
</div>
```

| Class | Purpose |
|---|---|
| `.as-btn` | Base. CSS variables `--_btn-*` make subclassing local. |
| `.as-btn--primary` | Brass fill, dark ink text, semibold. **One per region.** |
| `.as-btn--secondary` | Surface-1 fill with hairline border. |
| `.as-btn--ghost` | No border, transparent fill. Default for icon-only. |
| `.as-btn--destructive` | Critical-tinted border + hover. |
| `.as-btn--command` | Mono uppercase, sharper radius. Used in the workbench/composer "Run". |
| `.as-btn--sm` / `.as-btn--lg` | Size shifts pad + font. |
| `.as-btn--icon` | Square, 32×32 (sm 26, lg 40). |
| `[data-loading="true"]` | Hides label, spins a 14px brass ring. |

Focus visibility: `0 0 0 3px var(--as-focus-ring)` plus `border-color: var(--as-accent-line)`.

---

## 2. Inputs

```html
<div class="as-field">
  <label class="as-label">Work email</label>
  <div class="as-input">
    <svg class="as-ico">…</svg>
    <input placeholder="sasha@acme.io" />
    <span class="as-input-affix">⌘K</span>
  </div>
  <div class="as-help">SSO arrives in v2. v1 customers use email + MFA.</div>
</div>
```

| Class | Purpose |
|---|---|
| `.as-field` | Stack: label, input, help. `gap: var(--as-space-3)`. |
| `.as-label` | Mono caps, eyebrow tracking, tertiary. |
| `.as-input` | 36px row, hairline, focus ring matches buttons. Slot `<input>`, `<textarea>`, leading icon, trailing affix. |
| `.as-input--lg` / `.as-input--sm` | 44px / 28px. |
| `.as-input--mono` | Geist Mono for IDs, LSNs, file paths, IP CIDRs. |
| `.as-input-affix` | Mono mini-text inside the input (e.g. `.astrolabe.cloud`, `⌘K`). |
| `.as-textarea` | Aligns to top, vertical resize, min 60px. |
| `.as-help` | 12px tertiary; add `.as-help--error` for critical. |
| `[data-state="error"]` | Critical border + critical focus ring. |

### Command composer

The centerpiece input — head (eyebrow), body (textarea), foot (actions + Run).

```html
<div class="as-composer">
  <div class="as-composer-head">orders-prod · sasha · snapshot 0x7F4B91</div>
  <div class="as-composer-body">
    <textarea placeholder="Ask Astrolabe…"></textarea>
  </div>
  <div class="as-composer-foot">
    <div class="as-composer-actions">
      <button class="as-btn as-btn--ghost as-btn--sm">Attach</button>
      <button class="as-btn as-btn--ghost as-btn--sm">Plan only</button>
    </div>
    <button class="as-btn as-btn--command">RUN ↵</button>
  </div>
</div>
```

Focus-within lifts the border to `--as-accent-line` and adds the brass focus ring.

---

## 3. Chips, pills, kbd, count

```html
<span class="as-chip">prod</span>
<span class="as-chip as-chip--accent">all · 6</span>
<span class="as-chip as-chip--success"><span class="as-chip-dot"></span> running</span>
<span class="as-chip as-chip--warn">upgrading</span>
<span class="as-chip as-chip--critical">failed</span>

<!-- modality chips, one per LL access pattern -->
<span class="as-chip as-chip--rel">REL</span>
<span class="as-chip as-chip--vec">VEC</span>
<span class="as-chip as-chip--txt">TXT</span>
<span class="as-chip as-chip--gph">GPH</span>

<!-- removable -->
<span class="as-chip as-chip--removable">
  team:Finance
  <button class="as-chip-x" aria-label="Remove">✕</button>
</span>

<!-- kbd -->
<span class="as-kbd">⌘</span><span class="as-kbd">K</span>

<!-- count -->
<span class="as-count">12</span>
```

| Class | Purpose |
|---|---|
| `.as-chip` | Mono caps, 22px tall, 2px radius (sharp — chips are data). |
| `.as-chip--lg` | 26px tall. |
| `.as-chip-dot` | 6×6 inline status dot — uses `currentColor`. |
| `.as-chip--success/warn/critical/info/accent` | Status tints. Border + soft bg via `color-mix`. |
| `.as-chip--rel/vec/txt/gph` | Modality tints. |
| `.as-chip--removable` + `.as-chip-x` | Inline ✕ with hover affordance. |
| `.as-kbd` | Mono key cap, 18px min-width, sharp radius, bottom border 2px. |
| `.as-count` | Pill mono number on `--as-surface-3`. Use in sidebar nav rows. |

---

## 4. Cards

```html
<section class="as-card">
  <header class="as-card-head">
    <div>
      <h3 class="as-card-title">Recent slow queries</h3>
      <div class="as-card-subtitle">threshold 1s · click for plan</div>
    </div>
    <button class="as-btn as-btn--ghost as-btn--sm">All →</button>
  </header>
  <div class="as-card-body">…</div>
  <footer class="as-card-foot">…</footer>
</section>
```

| Class | Purpose |
|---|---|
| `.as-card` | Surface-1, hairline, lg radius (12px). |
| `.as-card-head`, `.as-card-title`, `.as-card-subtitle` | Header with title + faint subtitle. |
| `.as-card-body` | 20px pad. |
| `.as-card-foot` | Footer on surface-2 with hairline-top. |
| `.as-card--interactive` | Adds hover affordance (line-strong border, md shadow, `translateY(-1px)`). |
| `.as-card--ghost` | Transparent — keeps the layout slot. |
| `.as-card--hitl` | **HITL approval card** — brass left rail (3px), brass-soft head, glow shadow. The brand's single highest-stakes card. |

In the console screens, a JSX `Card` helper composes the head + body and lets you pass `right` for action buttons; it falls back to these classes when used in plain HTML.

---

## 5. Bubbles · the Command thread vocabulary

The Command thread layout: `<div class="as-thread" style="display:flex;flex-direction:column;gap:16px">`.

```html
<div class="as-bubble as-bubble--user">
  <div class="as-bubble-head">
    sasha
    <span class="as-bubble-time">14:22</span>
  </div>
  SELECT * FROM documents WHERE title MATCH 'q4 close' LIMIT 10;
</div>

<div class="as-bubble as-bubble--plan">
  <div class="as-bubble-head">plan · q_8a3f12</div>
<pre>FilteredHNSWSearch
  └─ TextPostingMerge
       └─ BTreeRangeScan</pre>
</div>

<div class="as-bubble as-bubble--agent as-bubble--streaming">
  <div class="as-bubble-head">astrolabe · streaming</div>
  Found 10 candidates. Ranking by recall…
</div>

<div class="as-bubble as-bubble--error">
  <div class="as-bubble-head">error · plan rejected</div>
  RLS policy denied access to documents.body
</div>
```

| Class | Purpose |
|---|---|
| `.as-bubble` | Base — 78% max-width, hairline, lg radius, body-sized text. |
| `.as-bubble-head` | Mono eyebrow row with optional `.as-bubble-time` (right-aligned). |
| `.as-bubble--user` | Right-aligned, surface-3, mono 13px. Bottom-right corner sharpened. |
| `.as-bubble--agent` | Left-aligned default. Bottom-left corner sharpened. |
| `.as-bubble--plan` | Code surface, mono, 92% max-width. For EXPLAIN tree rendering. |
| `.as-bubble--streaming` | Adds a brass pulse dot in the head — animation `as-pulse`. |
| `.as-bubble--error` | Critical-tinted border + 8% fill. |

---

## 6. KPI rows + sparkline

```html
<div class="as-kpi-strip">
  <div class="as-kpi">
    <span class="as-kpi-label">QPS</span>
    <span class="as-kpi-value">84 <span class="as-kpi-unit">/s</span></span>
    <span class="as-kpi-delta as-kpi-delta--up">↑ 4% vs 24h</span>
  </div>
  <!-- 3 more … -->
</div>

<svg class="as-spark" viewBox="0 0 120 28">…</svg>
```

| Class | Purpose |
|---|---|
| `.as-kpi` | Stack: label (mono eyebrow) · value (36px display, tabular nums) · delta. |
| `.as-kpi-label` | Mono eyebrow. |
| `.as-kpi-value` | Display 36px, semibold-medium, `-0.018em`. `font-variant-numeric: tabular-nums` for column-alignable digits. |
| `.as-kpi-unit` | Mono 12px tertiary, inline with value. |
| `.as-kpi-delta` | Mono 12px. Variants `--up` (success), `--down` (critical), `--neutral` (tertiary). |
| `.as-kpi-strip` | 4-col grid with hairline-faint dividers. Wraps the row in a card chrome. |
| `.as-spark` | 28px-tall sparkline slot. The page renders the SVG inline; this just bounds it. |

In screens that need denser KPI variants, the JSX `KPI` helper writes its own card chrome and accepts `tone="up|down|neutral"` for the delta color.

---

## 7. Blocks · code, EXPLAIN, file rows, syslog, toast, divider

### Code block

```html
<div class="as-block-code">
  <div class="as-block-code-head">
    <span>SQL · q_8a3f12 · ANALYZE</span>
    <span>42 ms · 10 rows</span>
  </div>
<pre><span class="as-tk-com">-- snapshot 0x7F4B91 · txn read-only</span>
<span class="as-tk-kw">SELECT</span> id, title
<span class="as-tk-kw">FROM</span> documents
<span class="as-tk-kw">WHERE</span> created_at &gt; now() - <span class="as-tk-fn">interval</span> <span class="as-tk-str">'30 days'</span>
<span class="as-tk-kw">LIMIT</span> <span class="as-tk-num">10</span>;</pre>
</div>
```

Code blocks are always **dark** (in both themes — `--as-code-bg` stays dark in light). Syntax token classes are intentionally minimal, no full highlighter:

| Class | Color |
|---|---|
| `.as-tk-kw` | brass — keywords |
| `.as-tk-str` | jade — strings |
| `.as-tk-num` | violet — numbers |
| `.as-tk-com` | dim italic — comments |
| `.as-tk-fn` | slate — function names |
| `.as-tk-pun` | dim white — punctuation |

### EXPLAIN block

`.as-block-explain` shares the surface treatment of `.as-block-code`. Plan nodes use `.as-explain-node`, `.as-explain-node-label` (primary text), `.as-explain-node-cost` (mono 12px, 50% opacity).

The EXPLAIN visualizer screen uses a richer React tree (see [`stage4-all-cluster-obs.jsx`](../stage4-all-cluster-obs.jsx) → `ExplainVisualizer`), but the surface tokens are the same.

### File row

The LSM file inspector pattern.

```html
<div class="as-file-row">
  <svg class="as-ico">…</svg>
  <span class="as-file-row-name">f_812.ll</span>
  <span class="as-file-row-mono">L1</span>
  <span class="as-file-row-mono">42 MB</span>
  <span class="as-file-row-mono">12 ms</span>
  <span class="as-file-row-mono">14:22:08</span>
</div>
```

Grid columns: `20px 1fr 110px 90px 70px 80px`. Hover sets `--as-surface-2`.

### Syslog

Agent-level note line.

```html
<div class="as-syslog">
  <span class="as-syslog-time">14:22:08</span>
  <span class="as-syslog-tag as-syslog-tag--warn">warn</span>
  <span class="as-syslog-msg">embedding API latency 1840 ms</span>
</div>
```

Tag variants: `--info` (info blue) · `--warn` · `--ok` (success) · `--err` (critical).

### Toast

```html
<div class="as-toast as-toast--success">
  <svg class="as-toast-icon">…</svg>
  <div>
    <div class="as-toast-title">Snapshot complete</div>
    <div class="as-toast-body">acme-prod · 184 MB · managed bucket</div>
  </div>
</div>
```

Variants: `--success`, `--critical`, `--info`. Title is medium-weight; body is 13px secondary.

### Divider

```html
<div class="as-divider">or</div>
```

Mono eyebrow flanked by two hairlines.

---

## 8. Avatar, brand mark, pulse

```html
<div class="as-avatar">SC</div>
<div class="as-avatar as-avatar--lg as-avatar--agent">AS</div>

<span class="as-mark"></span>
<span class="as-mark as-mark--ring"></span>
<span class="as-mark as-mark--hollow"></span>
<span class="as-mark as-mark--lg as-mark--hollow"></span>

<span class="as-pulse"></span>
```

| Class | Purpose |
|---|---|
| `.as-avatar` | 28px circle, mono initials. Modifier `--lg` (36px). |
| `.as-avatar--agent` | Brass-soft fill, brass ink, brass-line border. |
| `.as-mark` | The brass dot — 14px solid, used as a brand glyph. |
| `.as-mark--ring` | Adds a brass-soft ring around it (sidebar header mark). |
| `.as-mark--hollow` | Punches a hole using `inset: 3px` of `--as-bg` — gives the "north star" feel. |
| `.as-mark--lg / --sm` | 22px / 10px. |
| `.as-pulse` | 8px brass dot with a 1.6s ease-out ring (`as-pulse-ring` keyframes). Use for `live`, `streaming`, `embedding`. |

The console SVG fallback for the wordmark is `SA.Mark` in JSX — a tiny astrolabe drawn with two dashed concentric circles and a solid brass core.

---

## 9. Icons

24×24 viewBox, stroke-only, `currentColor`. The base class:

```css
.as-ico {
  width: 16px; height: 16px;
  stroke: currentColor; stroke-width: 1.6;
  stroke-linecap: round; stroke-linejoin: round;
  fill: none;
}
.as-ico--sm { width: 14px; height: 14px; }
.as-ico--lg { width: 20px; height: 20px; }
```

In JSX, every screen pulls icons from `SA.Ico` — a single 24-viewBox set. Names available:

```
search · chev_r · chev_d · chev_u_d · check · x · copy · alert · play
arrow_r · arrow_l · plus · minus · db · cluster · thread · schema · files
branch · settings · pause · link · home · bolt · shield · key · card · graph
user · users · globe · lock · clock · bell · upload · download · pulse
layers · flow · bug · refresh · ext · more · filter · star · flag · eye · history
```

Usage:

```jsx
<Ico n="bolt" sz={14} c="" />        {/* size 14, no extra class */}
<Ico n="check" sz={12} />            {/* 12px, inherits color */}
```

---

## 10. React shells (console scaffolds)

These live in [`stage4-all-shell.jsx`](../stage4-all-shell.jsx) and are mounted on `window.SA`. Every Stage 4 screen wraps in exactly one of:

### `AuthShell`

Centered, GridBg backdrop, footer with build version + Docs/Status/Privacy. Used by **all pre-auth screens** (Sign in, Sign up, Invite, Reset).

```jsx
<AuthShell footer="Astrolabe · console build 1.0.0+a4f81 · changelog →">
  <div>{/* your auth body */}</div>
</AuthShell>
```

### `OrgShell`

The organization-scope console layout: 248px left sidebar (org nav), 56px topbar, content slot.

```jsx
<OrgShell active="dashboard" crumbs={["acme", "Dashboard"]}
          snapshot={null} live={false}>
  <PageHeader eyebrow="…" title="…" sub="…" right={…} />
  {/* content */}
</OrgShell>
```

Org sidebar groups: **Overview** (Dashboard, Clusters) · **Identity** (Members, Roles, SSO v2, Tokens) · **Finance** (Billing, Usage) · **Trust** (Audit, Compliance) · **System** (Settings).

### `ClusterShell`

The cluster-scope layout, same chrome with a richer sidebar:

```jsx
<ClusterShell active="explain" crumbs={["acme-prod", "EXPLAIN", "q_8a3f12 · ANALYZE"]}
              snapshot="0x7F4B91" live={true}>
  <PageHeader … />
  {/* content */}
</ClusterShell>
```

Cluster sidebar groups: **Cluster** (Overview, Databases) · **Query** (Workbench, EXPLAIN, Query stats, Slow queries) · **Observability** (Metrics, Logs, Tracing v2, `_system.*`) · **AI lifecycle** (Embedding pipeline, Model registry, Migration) · **Recovery** (Backups, Replication v2) · **Security** (Users, RBAC, RLS, Audit) · **Operations** (Connectivity, Compactions, Config, Maintenance, Integrations).

### `Topbar`

`crumbs` (`string[]`), optional `snapshot` (LSN hex), `live` boolean (renders a brass pulse chip). Right-side default cluster is `bell` + `?` icon buttons; `right` prop overrides.

### `PageHeader`

```jsx
<PageHeader
  eyebrow="6 clusters · 3 regions · 2 clouds"
  title="Clusters"
  sub="Filterable inventory. Bulk-tag, pause, or snapshot — destructive actions are gated on the prod tag."
  right={<>
    <button className="as-btn as-btn--ghost as-btn--sm"><Ico n="download" sz={13} /> Export</button>
    <button className="as-btn as-btn--primary as-btn--sm"><Ico n="plus" sz={13} /> Create cluster</button>
  </>}
/>
```

22/28 padded title row with hairline-faint underline. `title` is 26px display-medium, `sub` is 13px secondary clamped at 760px.

### Other JSX atoms exported on `window.SA`

| Export | Purpose |
|---|---|
| `KPI` | Bordered card-style KPI (label + value + unit + delta) — heavier than `.as-kpi` for top-of-page stats. |
| `Sparkline({ data, w, h, color })` | Inline SVG polyline. |
| `MiniBars({ data, w, h, color })` | Same, but vertical bars. |
| `Tabs({ tabs, active })` | Simple underline tabs row, inset 28px on both sides. |
| `FilterRow({ items, active })` | Chip row with leading `Filters` eyebrow and trailing `+ more`. |
| `DataTable({ cols, rows, dense })` | Sticky-header table, hairline-faint row dividers, mono-friendly. |
| `Mark` | SVG wordmark fallback (dashed astrolabe). |
| `Frame`, `GridBg` | Base 1280×800 frame + the radial-masked grid. |

---

## Compose patterns

Some recurring compositions worth knowing by name:

| Pattern | Components |
|---|---|
| **Page scaffold** (any cluster screen) | `ClusterShell` → `PageHeader` → content (2-column grid is typical, `1.4fr 1fr` or `1fr 320px` right rail) |
| **Status strip** (overview screens) | Row of `as-chip` separated by `width:1` hairline pipes |
| **KPI strip** | `display: grid; grid-template-columns: repeat(N, 1fr); gap: 12px` of `KPI` cards |
| **Detail screen with right rail** | Body in 2-col grid (`1.5fr 1fr`), rail uses cards stacked with 14px gap |
| **List screen** | `PageHeader` + filter row (24 chips + search input) + `DataTable` |
| **Wizard** | `Frame` + `GridBg` + step rail (left, 200px) + body + sticky cost rail (right, 340px) |
| **Hot card** | `as-card--hitl` for HITL approvals; for plan operators, the brass border + `--as-shadow-glow` |

The **EXPLAIN visualizer** screen (Stage 4 · 14) is the densest composition — plan-tree nodes are bespoke (not class-based), but every color, shadow, and chip on the screen is a token from this file.

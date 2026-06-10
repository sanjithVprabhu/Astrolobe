# Astrolabe · Design System

> The single source of truth for color, type, spacing, radius, shadow, motion.
> Everything else in the console (components, screens, prototypes) links these tokens.
> Never inline a hex. Never invent a token name.

All tokens are CSS custom properties prefixed `--as-*` (Astrolabe). They live in [`tokens.css`](../tokens.css) and are loaded via a single `<link>` tag in every page. Themes are selected with `data-theme="dark"` (default) or `data-theme="light"` on `<html>`.

---

## 0. Voice & posture

Astrolabe never shouts. The brand has **two register marks** repeated everywhere:

- **The eyebrow** — Geist Mono, 11px, uppercase, tracked at `0.16em`. Used as a section label above every page header and most cards. The class is `.as-eyebrow`.
- **The editorial italic clause** — Instrument Serif, italic, 400 weight. Used as the second half of a display headline, e.g.

  > One substrate. *one cost model, one WAL.*

  The class is `.as-italic`, and inside JSX it's an inline `<em>` with `font-family: var(--as-font-editorial)`.

Everything else is Geist (UI + display) or Geist Mono (system speech — record IDs, LSNs, metric units, file paths).

---

## 1. Type

### Families

| Token | Value | Used for |
|---|---|---|
| `--as-font-sans` | `"Geist", ui-sans-serif, system-ui, …` | All UI + body |
| `--as-font-mono` | `"Geist Mono", ui-monospace, …` | System speech: IDs, LSNs, units, code |
| `--as-font-display` | `"Geist"` (same family) | Display headlines (use weight 500) |
| `--as-font-editorial` | `"Instrument Serif", serif` | The italic clause |

Fonts ship from Google Fonts via [`fonts.css`](../fonts.css):

```css
@import url("https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap");
```

### Scale

Body settles at **14.5px** (`--as-text-15`). Display jumps two stops; never use a size between two tokens.

| Token | Size | Typical use |
|---|---|---|
| `--as-text-10` | 10px | super-rare micro-meta |
| `--as-text-11` | 11px | eyebrows, mono caps, kbd |
| `--as-text-12` | 12px | table cells (mono), badges |
| `--as-text-13` | 13px | dense table cells, button |
| `--as-text-14` | 14px | secondary body |
| `--as-text-15` | 14.5px | **primary body (root)** |
| `--as-text-16` | 16px | lead body |
| `--as-text-18` | 18px | subheadings |
| `--as-text-22` | 22px | h3 |
| `--as-text-28` | 28px | h2 (page titles) |
| `--as-text-36` | 36px | h1 (display sm) |
| `--as-text-48` | 48px | display md |
| `--as-text-64` | 64px | display lg |
| `--as-text-88` | 88px | hero (marketing) |

### Weights, leading, tracking

Weights: `--as-weight-light 300`, `regular 400`, `medium 500`, `semibold 600`, `bold 700`. **No 800/900** — Astrolabe never shouts.

Leading: `tight 1.05` (display) · `snug 1.18` (h1–h3) · `body 1.5` · `mono 1.45` · `loose 1.65` (long-form docs).

Tracking: `tight -0.025em` (display) · `snug -0.012em` (h1–h3) · `normal 0em` · `mono-cap 0.08em` · `eyebrow 0.16em`.

### Recipes

```css
/* Page title (h1) */
font-family: var(--as-font-display);
font-size:   var(--as-text-28);    /* 28px — h1 within a page */
font-weight: var(--as-weight-medium);
letter-spacing: -0.018em;          /* tighter than tracking-snug */
line-height: var(--as-leading-snug);
```

```css
/* Eyebrow */
font-family: var(--as-font-mono);
font-size:   var(--as-text-11);
letter-spacing: var(--as-tracking-eyebrow);   /* 0.16em */
text-transform: uppercase;
color: var(--as-text-tertiary);
```

```jsx
/* The italic clause — JSX */
<h1>
  Welcome back.{" "}
  <em style={{
    fontFamily: "var(--as-font-editorial)",
    fontStyle: "italic", fontWeight: 400,
    color: "var(--as-text-secondary)",
  }}>
    your snapshot is waiting.
  </em>
</h1>
```

---

## 2. Color

### Brand · Astrolabe brass

The accent is **brass**, identical in both themes (it's the brand). It only appears on **deliberate** affordances: the primary button, the brass dot in a selected/active state, the focus ring, the active-tab underline, the `live` chip.

| Token | Value | Use |
|---|---|---|
| `--as-accent` | `#E89B4A` | Primary button, focus ring, brass dot |
| `--as-accent-pressed` | `#D88634` | Primary button :active / :hover |
| `--as-accent-soft` | `rgba(232,155,74,0.14)` (dark) · `0.16` (light) | Soft fills, hot-operator card |
| `--as-accent-line` | `rgba(232,155,74,0.42)` (dark) · `0.55` (light) | Hairlines around accent surfaces |
| `--as-focus-ring` | `rgba(232,155,74,0.50)` (dark) · `0.45` (light) | `box-shadow: 0 0 0 3px …` |
| `--as-text-on-accent` | `#14110B` | Text/icons drawn **on** a brass surface |

### Theme · dark (default)

Carbon, never neutral black. Five surface steps so density UI has room to breathe.

| Token | Value | Use |
|---|---|---|
| `--as-bg` | `#0E0F12` | Page background (ink) |
| `--as-surface-1` | `#15171B` | Cards, threads |
| `--as-surface-2` | `#1C1F24` | Nested cards, code blocks |
| `--as-surface-3` | `#252830` | Hovered/selected rows |
| `--as-surface-inverse` | `#F6F4EE` | Inverse-treatment surfaces |
| `--as-text-primary` | `#F1EEE5` | Body text (slight warmth) |
| `--as-text-secondary` | `#A8ABB2` | Subdued text |
| `--as-text-tertiary` | `#6E7178` | Meta, captions, eyebrow |
| `--as-line` | `#24272D` | Hairline |
| `--as-line-strong` | `#353941` | Strong hairline (inputs, buttons) |
| `--as-line-faint` | `#1A1D22` | Inside-card divider |
| `--as-code-bg` | `#11141A` | Code surface ("machine speech") |
| `--as-code-border` | `#24272D` | Code border |

### Theme · light

Warm off-white (`paper`), **not** pure white.

| Token | Value | Use |
|---|---|---|
| `--as-bg` | `#F6F4EE` | Page (paper) |
| `--as-surface-1` | `#FFFFFF` | Primary card |
| `--as-surface-2` | `#FAF8F1` | Nested card |
| `--as-surface-3` | `#EFEBE0` | Hover / selected |
| `--as-text-primary` | `#14161A` | Body text |
| `--as-text-secondary` | `#4A4E54` | Subdued |
| `--as-text-tertiary` | `#82868D` | Meta |
| `--as-line` | `#E0DCCF` | Hairline |
| `--as-line-strong` | `#C9C4B4` | Strong hairline |
| `--as-line-faint` | `#ECE7DA` | Inside-card divider |
| `--as-code-bg` | `#14161A` | **Code surface stays dark** — machine speech is always dark |

### Modality hues

One per LL access pattern. Same four hues, always — chip color, plan-operator border, column-type icon, sidebar grouping.

| Pattern | RGB token | Resolved | Used in |
|---|---|---|---|
| Relational | `--as-modal-relational-rgb: 116,137,168` | slate blue | `.as-chip--rel`, REL column icons, relational plan ops |
| Vector | `--as-modal-vector-rgb: 232,155,74` | brass (same as accent) | `.as-chip--vec`, VEC column icons, HNSW operators |
| Text | `--as-modal-text-rgb: 151,119,224` | violet | `.as-chip--txt`, TXT column icons, FST operators |
| Graph | `--as-modal-graph-rgb: 86,168,138` | jade | `.as-chip--gph`, GPH edge icons, CSR operators |

The named tokens `--as-modal-relational`, `--as-modal-vector`, `--as-modal-text`, `--as-modal-graph` resolve to `rgb(var(--as-modal-*-rgb))`. Consumers wrap in `rgba()` for opacity (e.g. plan-operator soft fills at `0.07`).

### Status

| Token | Value | Use |
|---|---|---|
| `--as-success` | `#5BA877` | Done, ok, healthy |
| `--as-warn` | `#D4A02A` | Upgrading, queued, threshold |
| `--as-critical` | `#DC5A4F` | Failed, error, destructive |
| `--as-info` | `#4F7CFF` | Generic info (rare) |

---

## 3. Spacing

A **4px base scale**. Tokens are designed for `gap:`, `padding:`, `margin:`. Prefer `flex/grid + gap` over per-element margins.

| Token | px |
|---|---|
| `--as-space-0` | 0 |
| `--as-space-1` | 2 |
| `--as-space-2` | 4 |
| `--as-space-3` | 6 |
| `--as-space-4` | 8 |
| `--as-space-5` | 12 |
| `--as-space-6` | 16 |
| `--as-space-7` | 20 |
| `--as-space-8` | 24 |
| `--as-space-10` | 32 |
| `--as-space-12` | 40 |
| `--as-space-14` | 48 |
| `--as-space-16` | 64 |
| `--as-space-20` | 80 |
| `--as-space-24` | 96 |
| `--as-space-32` | 128 |

### Layout constants

| Token | Value | Use |
|---|---|---|
| `--as-shell-max` | 1280px | Marketing + docs canvas |
| `--as-prose-max` | 680px | Long-form prose width |
| `--as-doc-max` | 880px | Docs body width |
| `--as-sidebar-w` | 248px | Console sidebar width |
| `--as-topbar-h` | 56px | Console topbar height |
| `--as-composer-h` | 140px | Min height for command composer |

All console screens are **1280×800** frames (`SA.FRAME_W` / `SA.FRAME_H`).

---

## 4. Radius

Mixed vocabulary, deliberate. **Sharp for data, soft for primary UI, pill for chips.**

| Token | Value | Use |
|---|---|---|
| `--as-radius-none` | 0px | Hairline dividers |
| `--as-radius-xs` | 2px | Status chips, posting-list slots |
| `--as-radius-sm` | 4px | Tables, inputs, code blocks |
| `--as-radius-md` | 8px | Secondary buttons, cards |
| `--as-radius-lg` | 12px | Primary cards, message bubbles |
| `--as-radius-xl` | 16px | Hero cards, modal panels |
| `--as-radius-full` | 999px | Chips, avatars, switches, brass dot |

---

## 5. Shadow

Shadows are pulled toward **warm carbon**, never neutral black. Used sparingly — Astrolabe trusts hairlines.

```css
/* DARK */
--as-shadow-xs:   0 1px 0 rgba(0, 0, 0, 0.20);
--as-shadow-sm:   0 2px 6px rgba(0, 0, 0, 0.32);
--as-shadow-md:   0 8px 24px rgba(0, 0, 0, 0.40);
--as-shadow-lg:   0 24px 64px rgba(0, 0, 0, 0.55);
--as-shadow-glow: 0 0 0 1px rgba(232, 155, 74, 0.18),
                  0 6px 28px rgba(232, 155, 74, 0.18);
```

`--as-shadow-glow` is the brand's distinctive treatment for **the hot card** — the HITL approval card, the selected plan operator, the new-cluster review pane.

---

## 6. Motion

```css
--as-dur-instant:    80ms;  /* press */
--as-dur-quick:     140ms;  /* hover, focus */
--as-dur-base:      220ms;  /* default transition */
--as-dur-slow:      360ms;  /* layout reveal */
--as-dur-deliberate:600ms;  /* explanatory transitions */

--as-ease-default: cubic-bezier(0.2, 0.7, 0.2, 1);  /* default */
--as-ease-in-out:  cubic-bezier(0.4, 0, 0.2, 1);
--as-ease-out:     cubic-bezier(0.16, 1, 0.3, 1);   /* enter */
--as-ease-in:      cubic-bezier(0.7, 0, 0.84, 0);   /* exit */
```

Hover/focus = `quick`. Tab change = `base`. EXPLAIN reveal = `deliberate`. There are **two** baked animations in `components.css`:

- `as-pulse-ring` — 1.6s ease-out infinite; the brass dot ring around `live`/`streaming` chips
- `as-spin` — 0.7s linear infinite; button `data-loading` state

Decorative loops are otherwise avoided.

---

## 7. Selection & scrollbar

```css
::selection { background: var(--as-accent-soft); color: var(--as-text-primary); }

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-thumb {
  background: var(--as-scrollbar);            /* #2A2D34 dark · #D8D3C2 light */
  border-radius: var(--as-radius-full);
  border: 2px solid var(--as-bg);
}
::-webkit-scrollbar-thumb:hover { background: var(--as-scrollbar-hover); }
```

---

## 8. Baseline

```css
html, body {
  background: var(--as-bg);
  color: var(--as-text-primary);
  font-family: var(--as-font-sans);
  font-size: var(--as-text-15);
  line-height: var(--as-leading-body);
  font-feature-settings: "ss01", "ss02", "cv11";
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
```

The body opens Geist's stylistic sets `ss01`, `ss02` and character variant `cv11` for a tighter, more editorial cut. Do not override.

---

## 9. Rules of the road

1. **Never inline a hex.** If a value isn't a token yet, propose adding the token first.
2. **Never invent a token name.** Use what's in `tokens.css` or extend it deliberately.
3. **Prefer `flex/grid + gap` over per-element margins.** Robust to direct-edit reordering.
4. **Code blocks are always dark.** `--as-code-bg` stays dark in light theme — machine speech is dark in both themes.
5. **The italic clause is rare.** One per display headline. Never two in the same line.
6. **Brass is rare.** One brass affordance per visual group: primary button, focus ring, the brass dot. If everything is brass, nothing is.
7. **Four hues for modalities, four only.** No new modality colors without an architectural reason.

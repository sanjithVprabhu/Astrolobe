# Astrolabe · documentation

| | |
|---|---|
| [`design-system.md`](./design-system.md) | Type, color, spacing, radius, shadow, motion — the single source of truth |
| [`components.md`](./components.md) | Buttons, inputs, chips, cards, blocks, KPI, bubbles, shells |
| [`screens/`](./screens/README.md) | All 37 console screens with their source JSX |

## How this folder is organized

`docs/design-system.md` documents the tokens that live in [`tokens.css`](../tokens.css) and [`fonts.css`](../fonts.css). It is the answer to *"what color do I use here?"*

`docs/components.md` documents the reusable classes in [`components.css`](../components.css) (and the React shells that wrap them in Stage 4). It is the answer to *"how do I build this control?"*

`docs/screens/` has one markdown file per console screen — 37 in total. Each file embeds the actual React source for that screen so the markdown alone is enough to rebuild it. It is the answer to *"how does the EXPLAIN page work?"* or *"what does the audit log table actually contain?"*

For viewing the rendered designs themselves, open `Stage 4 - All Screens.html` in the project root — a single design canvas with all 37 artboards, plus a small Tweaks panel for theme (dark / light) and brass shade.

# Astrolobe Frontend — Scaffolding Notes

## Node & npm versions (at scaffold time)
- Node: (check with `node --version`)
- npm: (check with `npm --version`)
- npx create-next-app@latest used: 16.2.9 (Next.js 16.2.9, React 19.2.4)

## Scaffold command
```
npx create-next-app@latest frontend \
  --typescript --app --eslint --src-dir \
  --no-tailwind --import-alias "@/*" --use-npm
```

## Key decisions
- **No Tailwind**: The design system uses CSS custom properties (`--as-*`). Tailwind was explicitly excluded.
- **App Router**: Using `src/app/` directory, NOT Pages Router.
- **Eslint config**: create-next-app v16 generates flat config (`eslint.config.mjs`) extending `next/core-web-vitals` and `next/typescript`. This replaces the legacy `.eslintrc.json`.
- **Next config**: Generated as `next.config.ts` (TypeScript config).
- **React 19**: The scaffold installed React 19.2.4 (via latest create-next-app). This is forward-compatible with the plan's React 18.3+ requirement.
- **TypeScript strict**: Enabled by default in the scaffold; added `noUncheckedIndexedAccess: true` manually.

## Dirs created
- `frontend/src/components/` — empty (for UI components)
- `frontend/src/lib/` — empty (for utilities)
- `frontend/src/types/` — empty (for TypeScript types)
- `frontend/src/styles/` — empty (for design system tokens)
- `frontend/data/` — empty (for users.json; NEVER committed)

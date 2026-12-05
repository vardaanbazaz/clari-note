# Flow

State after run 1. The app is an empty shell. Update this file whenever an entry point, route or cross-file call changes.

## Entry points

| Entry | File | Purpose |
|---|---|---|
| Browser | `index.html` | Loads `/src/main.tsx` as a module. Has a `#root` element. |
| App start | `src/main.tsx` | Imports `src/index.css`, mounts `<App />` in `#root` under `StrictMode`. |
| Dev server | `npm run dev` | `vite` with `vite.config.ts` (React and Tailwind plugins). |
| Build | `npm run build` | `typecheck` (three `tsc` projects), then `vite build` to `dist/`. |
| Tests | `npm test` | `vitest run --pool=forks --maxWorkers=1`, config in `vitest.config.ts`, tests under `test/`. |
| Lint | `npm run lint` | `eslint .`, config in `eslint.config.js`. |

No routes, background jobs, servers or CLI commands exist yet.

## Order of execution

1. Browser loads `index.html`.
2. `src/main.tsx:createRoot` mounts `src/App.tsx:App`.
3. `App` renders the shell frame: header, empty sidebar, empty main area.
4. The header renders `src/ui/ThemeToggle.tsx:ThemeToggle`.

## Call graph

```
src/main.tsx
└─ src/App.tsx:App
   └─ src/ui/ThemeToggle.tsx:ThemeToggle
      ├─ src/ui/useTheme.ts:useTheme        (reads/writes localStorage, toggles the `dark` class)
      ├─ src/ui/ui/button.tsx:Button
      └─ src/ui/ui/dropdown-menu.tsx:DropdownMenu*
src/ui/ui/*.tsx ──► src/ui/cn.ts:cn
```

`badge`, `card`, `input`, `select` and `textarea` in `src/ui/ui/` are kept for later runs and not used yet.

```mermaid
flowchart TD
  A[index.html] --> B[src/main.tsx]
  B --> C[src/App.tsx:App]
  C --> D[src/ui/ThemeToggle.tsx:ThemeToggle]
  D --> E[src/ui/useTheme.ts:useTheme]
  D --> F[src/ui/ui/button.tsx and dropdown-menu.tsx]
  F --> G[src/ui/cn.ts:cn]
```

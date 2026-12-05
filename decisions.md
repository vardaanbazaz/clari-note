# Decisions

Newest first. Entries marked `inferred` were reconstructed from the old code by reading it. The "Why" on those is a guess (prefixed "Likely:"), not a recorded reason. Correct them if they are wrong.

### 2026-12-05 — Pin TypeScript to 6.0.3, not the latest 7.0.2
- **Decision:** `typescript@6.0.3`.
- **Why:** `typescript-eslint@8.74.0` (latest) declares `typescript >=4.8.4 <6.1.0`. TypeScript 7.0.2 would fail `npm install` without `legacy-peer-deps`, which this rebuild removed.
- **Alternatives considered:** TypeScript 7 with `legacy-peer-deps` (rejected: hides conflicts, the reason `.npmrc` was deleted). Dropping typescript-eslint (rejected: no TypeScript linting).
- **Tradeoff accepted:** One major version behind. Revisit when typescript-eslint supports 7.
- **Source:** `made-now`

### 2026-12-05 — Latest stable tool versions, not the versions named in PLAN.md section 4
- **Decision:** Vite 8.4.1, `@vitejs/plugin-react` 6.3.1, Tailwind 4.3.5 with `@tailwindcss/vite`, Vitest 5.1.2, ESLint 10.16.0, jsdom 31.0.1, React 19.3.1. Checked against the current docs (Context7) and npm peer ranges.
- **Why:** The task asked for the latest stable versions. All peer ranges resolve with no `legacy-peer-deps`. Node 22.23 meets Vite 8 and Vitest 5 (`>=22.12`).
- **Alternatives considered:** Vite 6, as written in the plan (rejected: two majors old).
- **Tradeoff accepted:** KanbanLight patterns were written for older majors. `@vitejs/plugin-react` 6 has no Babel, so the React Compiler would need an explicit opt-in later.
- **Source:** `made-now`

### 2026-12-05 — Install only run 1 dependencies in run 1
- **Decision:** `package.json` holds React, the Radix packages the kept UI files use, Tailwind, and the test and lint toolchain. IndexedDB, CodeMirror, Markdown, search, zip and PWA packages are added in the runs that use them.
- **Why:** Each run checks library docs before writing code (PLAN.md section 4), and run 2 spikes the CSP-sensitive ones. Installing them now would pin versions nothing exercises.
- **Alternatives considered:** Install the whole section 4 set now (rejected: unused code, untested versions, more install time on a low-RAM machine).
- **Tradeoff accepted:** `package-lock.json` changes in most runs.
- **Source:** `made-now`

### 2026-12-05 — Theme: small `useTheme` hook, no `next-themes`
- **Decision:** `src/ui/useTheme.ts` stores `light | dark | system` in `localStorage` and toggles the `dark` class. `ThemeToggle` uses it.
- **Why:** `ThemeToggle` could not compile without a replacement for `next-themes`. A hook is the smallest piece. The plan puts theme in settings (run 15) and `theme-init.js` in run 2.
- **Alternatives considered:** Delete `ThemeToggle` until run 15 (rejected: the plan says keep). Build `theme-init.js` now (rejected: belongs to the CSP spike).
- **Tradeoff accepted:** The theme is applied after first paint, so a dark-mode user sees a brief flash until `theme-init.js` lands. Stored in `localStorage`, not the settings record.
- **Source:** `made-now`

### 2026-12-05 — Relative imports, no `@/` alias
- **Decision:** Kept UI files import `../cn` and each other relatively. `tsconfig` has no `paths`.
- **Why:** One less thing to keep in sync between `tsconfig`, Vite and Vitest.
- **Alternatives considered:** `@/` alias to `src` (rejected: extra config in three places).
- **Tradeoff accepted:** Longer relative paths in deep folders.
- **Source:** `made-now`

### 2026-12-05 — ESLint flat config, `react-refresh` rule off for `src/ui/ui/`
- **Decision:** `eslint.config.js` uses `defineConfig` with `@eslint/js`, `typescript-eslint` recommended, and `react-hooks` recommended rules. The `only-export-components` rule is off for the shadcn-style `src/ui/ui/` files.
- **Why:** `button.tsx` and `badge.tsx` export a component with its `cva` variants by design. Section 5 requires `npm run lint` to pass.
- **Alternatives considered:** Leave the warnings (rejected: noise hides real warnings). Split the variants into new files (rejected: edits kept files for style only).
- **Tradeoff accepted:** Fast Refresh may do a full reload when those files change in dev.
- **Source:** `made-now`

### 2026-12-05 — Rebuild as a local-first static single-page app
- **Decision:** Replace Next.js, Supabase and server-side AI with a Vite + React SPA that stores notes in the browser. Deleted: all of `app/`, `lib/`, `scripts/`, accounts, the server route, `.env.local` handling in code. Full reasoning is in PLAN.md sections 1–7.
- **Why:** The old Supabase and Vercel projects no longer exist, so there is nothing to migrate. Local-first removes accounts, servers and secrets from the app.
- **Alternatives considered:** Fix the existing Next.js and Supabase app (rejected: its backends are gone).
- **Tradeoff accepted:** No sync between devices. Data lives only in the user's browser, so export and backup matter.
- **Source:** `made-now`

### Inferred from the code before this rebuild (`e153bd0` and earlier)

### 2026-12-05 — Next.js 15 App Router with server actions (superseded by "Rebuild as a local-first static single-page app")
- **Decision:** Next.js 15.5 App Router, with server actions in `lib/*-actions.ts` and a route handler at `app/api/summarize`.
- **Why:** Likely: the project was generated by v0.app, which scaffolds Next.js.
- **Alternatives considered:** Unknown.
- **Tradeoff accepted:** Needs a server runtime and a hosting account.
- **Source:** `inferred`

### 2026-12-05 — Supabase for auth and storage, with row level security (superseded by "Rebuild as a local-first static single-page app")
- **Decision:** `@supabase/ssr` sessions refreshed in `middleware.ts`, Postgres tables and RLS policies in `scripts/*.sql`.
- **Why:** Likely: managed auth and a database with no server code.
- **Alternatives considered:** Unknown.
- **Tradeoff accepted:** Data and accounts depended on an external project that has since been deleted.
- **Source:** `inferred`

### 2026-12-05 — Gemini summaries through the Vercel AI SDK, with usage limits (superseded by "Rebuild as a local-first static single-page app")
- **Decision:** `@ai-sdk/google` called from the server route, with per-user and global usage limits recorded in Supabase. Stripe billing was removed earlier (`e38620d`).
- **Why:** Likely: keep the Gemini key on the server and cap cost.
- **Alternatives considered:** Unknown.
- **Tradeoff accepted:** Required a server-held key and a usage ledger.
- **Source:** `inferred`

### 2026-12-05 — shadcn-style UI on Radix with Tailwind 4 and `next-themes`
- **Decision:** Radix primitives wrapped in `components/ui/*`, Tailwind 4 colour tokens in `app/globals.css`, theme switching through `next-themes`.
- **Why:** Likely: the v0.app default component set.
- **Alternatives considered:** Unknown.
- **Tradeoff accepted:** Many unused components and dependencies. The kept UI files and colour tokens carry over to the rebuild. `next-themes` does not (see the theme entry above).
- **Source:** `inferred`

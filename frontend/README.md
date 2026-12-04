# TourPass frontend

Four apps, one per audience. Each one talks only to its own portal in the API, through a client
generated from that portal's OpenAPI contract (D6).

| App                | Stack                 | Port | Host                  | API prefix        |
| ------------------ | --------------------- | ---- | --------------------- | ----------------- |
| `website`          | Next.js (App Router)  | 3000 | tourpass.com          | `/api/v1/website` |
| `client-dashboard` | React + Vite (PWA)    | 5173 | app.tourpass.com      | `/api/v1/client`  |
| `agent-dashboard`  | React + Vite          | 5174 | partners.tourpass.com | `/api/v1/agent`   |
| `admin-dashboard`  | React + Vite + Refine | 5175 | admin.tourpass.com    | `/api/v1/admin`   |

## Run it

```bash
pnpm install
pnpm dev          # turbo starts all four apps at once
```

| Command          | Does                                         |
| ---------------- | -------------------------------------------- |
| `pnpm dev`       | All four apps in watch mode                  |
| `pnpm build`     | Type-checks and builds every app             |
| `pnpm lint`      | ESLint across the workspace                  |
| `pnpm typecheck` | TypeScript with no emit                      |
| `pnpm format`    | Prettier writes; `format:check` only reports |

## Layout

```
apps/<portal>/src/features/<feature>/   The same feature names as backend/portals/<portal>/
packages/api-client/                    One generated client per portal (TP-96)
packages/shared/                        Format, i18n, hooks — no UI components
packages/ui/                            Button, input, select, pager, table …
packages/config/                        ESLint, TypeScript and Prettier for every package here
```

Rules: the frontend never decides money, permissions or status — the API calculates and checks.
A feature is used only through its `index.ts`, and never across apps; a link to another app is a
plain URL (`docs/INFRASTRUCTURE.md` §6.4).

## Conventions fixed here

- **TypeScript `strict`**, plus `noUncheckedIndexedAccess`, `noUnusedLocals` and
  `verbatimModuleSyntax`.
- **ESLint flat config** from `@tourpass/config/eslint/*`; Prettier owns formatting.
- Only `NEXT_PUBLIC_*` / `VITE_*` variables reach the browser, and nothing secret is ever put in one.

# TourPass frontend

Four portals, one per audience. Each talks only to its own portal in the API, through a client
generated from that portal's OpenAPI contract (D6).

| Portal             | Stack                 | Port | Host                  | API prefix        |
| ------------------ | --------------------- | ---- | --------------------- | ----------------- |
| `website`          | Next.js (App Router)  | 3000 | tourpass.com          | `/api/v1/website` |
| `client-dashboard` | React + Vite (PWA)    | 5173 | app.tourpass.com      | `/api/v1/client`  |
| `agent-dashboard`  | React + Vite          | 5174 | partners.tourpass.com | `/api/v1/agent`   |
| `admin-dashboard`  | React + Vite + Refine | 5175 | admin.tourpass.com    | `/api/v1/admin`   |

They are built from **two** apps: `apps/website`, and `apps/dashboards` built once per portal.
Four separate bundles on four hostnames either way — see `apps/README.md` for why.

## Run it

```bash
pnpm install
pnpm dev          # the website and all three dashboards at once
```

| Command          | Does                                                       |
| ---------------- | ---------------------------------------------------------- |
| `pnpm dev`       | All four portals in watch mode                             |
| `pnpm build`     | Type-checks, then builds the website and the three portals |
| `pnpm lint`      | ESLint across the workspace, in one pass                   |
| `pnpm typecheck` | TypeScript with no emit                                    |
| `pnpm format`    | Prettier writes; `format:check` only reports               |

One portal on its own:

```bash
pnpm --filter @tourpass/dashboards dev:admin
```

## Layout

```
apps/website/src/features/<feature>/              The same feature names as backend/portals/website/
apps/dashboards/src/platform/                     Plumbing the three portals share
apps/dashboards/src/modules/                      Domain pieces more than one portal shows
apps/dashboards/src/portals/<portal>/features/    The same feature names as backend/portals/<portal>/
packages/api-client/                              One generated client per portal (TP-96)
packages/shared/                                  Format, i18n, hooks — no UI components
packages/ui/                                      Button, input, select, pager, table …
packages/config/                                  ESLint, TypeScript, Prettier and Vite
```

Rules: the frontend never decides money, permissions or status — the API calculates and checks.
A feature is used only through its `index.ts`; a portal never imports another portal; a link to
another app is a plain URL (`docs/INFRASTRUCTURE.md` §6.4). ESLint fails the build on all three.

**Configuration is not repeated per app.** An app folder holds `package.json`, `index.html`,
`tsconfig.json`, `vite.config.ts` and `src/` — nothing else:

| What        | Where it lives                                                                                                                                  |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint      | one `eslint.config.mjs` at this root, scoped by folder in `@tourpass/config/eslint/frontend`                                                    |
| Vite        | `@tourpass/config/vite/dashboards`; the app's own `vite.config.ts` only re-exports it, and `--mode` picks the portal                            |
| TypeScript  | `@tourpass/config/tsconfig/vite.json`; the app's `tsconfig.json` is one line, because `${configDir}` resolves `@/*` against whatever extends it |
| Environment | one `.env` at this root, through Vite's `envDir`. The website keeps `apps/website/.env`, because Next has no equivalent setting                 |

The dashboards share `VITE_API_ORIGIN` and each portal appends its own prefix in
`src/platform/api-url.ts`, since the prefix is fixed per portal and only the origin changes
between machines.

## Conventions fixed here

- **TypeScript `strict`**, plus `noUncheckedIndexedAccess`, `noUnusedLocals` and
  `verbatimModuleSyntax`.
- **One ESLint flat config** for the whole workspace, from `@tourpass/config/eslint/frontend`;
  Prettier owns formatting.
- Only `NEXT_PUBLIC_*` / `VITE_*` variables reach the browser, and nothing secret is ever put in one.

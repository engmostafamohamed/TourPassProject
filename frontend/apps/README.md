# Two apps, four portals

Each audience is **deployed on its own host**, carries its own session, and sees only its own
portal's endpoints (`DECISIONS.md` D5, D6). That part has not changed. What changed is how many
folders it takes to say so (`D34`).

| Portal             | Host                  | Endpoints         | Built from                         | Stack                                            |
| ------------------ | --------------------- | ----------------- | ---------------------------------- | ------------------------------------------------ |
| `website`          | tourpass.com          | `/api/v1/website` | `apps/website`                     | Next.js — public, needs server rendering for SEO |
| `client-dashboard` | app.tourpass.com      | `/api/v1/client`  | `apps/dashboards`, `--mode client` | React + Vite, installable as a PWA               |
| `agent-dashboard`  | partners.tourpass.com | `/api/v1/agent`   | `apps/dashboards`, `--mode agent`  | React + Vite                                     |
| `admin-dashboard`  | admin.tourpass.com    | `/api/v1/admin`   | `apps/dashboards`, `--mode admin`  | React + Vite + Refine                            |

The website is Next.js and runs a server, so it stays its own app. The three signed-in dashboards
were the same Vite app three times over, so they are now **one app built three times**:

```bash
pnpm --filter @tourpass/dashboards dev:agent       # the agent dashboard, port 5174
pnpm --filter @tourpass/dashboards build           # dist/client, dist/agent, dist/admin
```

Three builds, not one bundle with three routes. Each image carries one portal's code and nothing
else, and each is deployed to its own hostname — so a stolen customer session can never reach the
admin dashboard, because it is not on the same origin.

## Inside `apps/dashboards`

The same shape as `backend/apps/api/src`, for the same reason: you should be able to guess where
something is.

```
src/
  platform/                 plumbing every portal uses: api-url, api, env, providers, i18n
  modules/                  domain pieces more than one portal shows
  portals/
    client/
      main.tsx              what index.html loads for this portal: starts React, nothing else
      router.tsx
      core/layout/          the shell this portal alone uses
      features/
        trips/
          index.ts          the only way in: what this feature lets others use
          api.ts            calls through this portal's generated client
          hooks/use-trips.ts
          pages/trips-page.tsx
          components/trip-card.tsx
    agent/
    admin/
```

**Four rules**, enforced by ESLint rather than left to memory
(`packages/config/eslint/boundaries.mjs`):

1. A feature is used only through its `index.ts` — never by reaching into its files.
2. A file inside a feature uses relative imports **inside that feature only**.
3. **A portal never imports another portal.** They are separate bundles on separate hosts; what
   two of them need moves to `src/modules` or `src/platform`.
4. An app never imports another app. A link to another app is a plain URL.

Break any of them and `pnpm lint` fails with the reason, not a style complaint.

## What lives outside the apps

| Package               | Holds                                                                    |
| --------------------- | ------------------------------------------------------------------------ |
| `packages/config`     | ESLint, TypeScript, Prettier and Vite — the configuration no app repeats |
| `packages/ui`         | Buttons, inputs, tables, dialogs — the look, with no business meaning    |
| `packages/shared`     | Money and date formatting, i18n, hooks, small utilities                  |
| `packages/api-client` | One generated client per portal, from the OpenAPI contracts (`TP-96`)    |

A rule of thumb for deciding where something goes: if it knows what a _booking_ is, it belongs to a
feature. If it would make sense in a different product, it belongs in `packages/`.

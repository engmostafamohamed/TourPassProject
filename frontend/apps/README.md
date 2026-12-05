# The four apps

One app per audience, because each is deployed on its own host, carries its own session, and sees
only its own portal's endpoints (`DECISIONS.md` D5, D6). They are built and released separately;
they are **run together** with one command — `pnpm dev` here, or `docker compose up` at the
repository root.

| App                | Host                  | Endpoints         | Stack                                            |
| ------------------ | --------------------- | ----------------- | ------------------------------------------------ |
| `website`          | tourpass.com          | `/api/v1/website` | Next.js — public, needs server rendering for SEO |
| `client-dashboard` | app.tourpass.com      | `/api/v1/client`  | React + Vite, installable as a PWA               |
| `agent-dashboard`  | partners.tourpass.com | `/api/v1/agent`   | React + Vite                                     |
| `admin-dashboard`  | admin.tourpass.com    | `/api/v1/admin`   | React + Vite + Refine                            |

The folder name matches the backend portal exactly: `apps/admin-dashboard` ↔
`backend/apps/api/src/portals/admin-dashboard`. Same feature names on both sides, so a screen and
its endpoints are always found in the same place.

## Where a feature lives

Everything one screen area needs sits in one folder, and nothing else reaches inside it:

```
apps/admin-dashboard/src/
  core/                     the shell this app alone uses: layout, providers, router
  features/
    bookings/
      index.ts              the only way in: what this feature lets others use
      api.ts                calls through this portal's generated client
      hooks/use-bookings.ts
      pages/bookings-list.tsx
      components/booking-row.tsx
    programmes/
    team/
```

**Three rules**, enforced by ESLint in `TP-86` rather than left to memory:

1. A feature is used only through its `index.ts` — never by reaching into its files.
2. A feature never imports from another app. A link to another app is a plain URL.
3. Anything two apps need is not copied: it moves to `packages/`.

## What lives outside the apps

| Package               | Holds                                                                 |
| --------------------- | --------------------------------------------------------------------- |
| `packages/ui`         | Buttons, inputs, tables, dialogs — the look, with no business meaning |
| `packages/shared`     | Money and date formatting, i18n, hooks, small utilities               |
| `packages/api-client` | One generated client per portal, from the OpenAPI contracts (`TP-96`) |

A rule of thumb for deciding where something goes: if it knows what a _booking_ is, it belongs to a
feature. If it would make sense in a different product, it belongs in `packages/`.

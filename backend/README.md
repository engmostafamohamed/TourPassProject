# TourPass backend

NestJS as a modular monolith. One codebase runs as two processes: the **API** (`src/main.ts`) and the
**worker** (`src/worker.ts`).

## Run it

```bash
pnpm install
cp .env.example .env     # fill in the values; never commit .env
pnpm dev                 # turbo runs every app in watch mode
curl http://localhost:4000/api/v1
```

| Command          | Does                                         |
| ---------------- | -------------------------------------------- |
| `pnpm dev`       | Starts the API in watch mode                 |
| `pnpm build`     | Builds every package and app                 |
| `pnpm lint`      | ESLint across the workspace                  |
| `pnpm typecheck` | TypeScript with no emit                      |
| `pnpm format`    | Prettier writes; `format:check` only reports |

## Layout

```
apps/api/            The API and the worker from the same code
  src/portals/       HTTP only: controllers, DTOs, guards        (no Prisma, no business rules)
  src/modules/       Domain modules: business rules, own their tables
  src/platform/      Config, database, events, jobs, auth, storage, mail, logger, health
packages/shared/     Money, time, errors, events, crypto, i18n   (no NestJS, no database)
packages/config/     ESLint, TypeScript and Prettier for every package here
```

The rules these folders must keep are in [`docs/INFRASTRUCTURE.md`](../docs/INFRASTRUCTURE.md) §6.4.
They are enforced in CI by `dependency-cruiser` in `TP-86`.

## Conventions fixed here

- **TypeScript `strict`**, plus `noUncheckedIndexedAccess` and `noImplicitOverride`.
  `strictPropertyInitialization` is off for the Nest app only: Nest assigns constructor parameter
  properties and decorated fields at runtime.
- **ESLint flat config** from `@tourpass/config/eslint/*`; Prettier owns formatting.
- Both workspaces are independent. The only link to `frontend/` is one OpenAPI contract per portal
  in `apps/api/openapi/` (`TP-96`).

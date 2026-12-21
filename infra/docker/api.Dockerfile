# One image, two processes: the API by default, the worker by overriding the command.
# Build from the repository root:  docker build -f infra/docker/api.Dockerfile .

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

# ---- deps -------------------------------------------------------------------
# Only the manifests are copied first, so a source change does not reinstall
# every package. --frozen-lockfile makes the install reproducible.
FROM base AS deps
COPY backend/package.json backend/pnpm-lock.yaml backend/pnpm-workspace.yaml ./
COPY backend/apps/api/package.json ./apps/api/
COPY backend/packages/config/package.json ./packages/config/
COPY backend/packages/shared/package.json ./packages/shared/
RUN pnpm install --frozen-lockfile

# ---- dev --------------------------------------------------------------------
# Used by compose.dev.yml. The source is bind-mounted over /app at run time;
# node_modules stays the container's own, because the host's are Windows builds.
FROM deps AS dev
ENV NODE_ENV=development
COPY backend/ ./
# `pnpm dev` goes through turbo, which builds @tourpass/shared before the API
# watches, and keeps watching it. The worker overrides this with `pnpm dev:worker`.
CMD ["pnpm", "dev"]

# ---- build ------------------------------------------------------------------
FROM deps AS build
COPY backend/ ./
RUN pnpm build

# ---- migrate ----------------------------------------------------------------
# The migration runner, built as its own target and run as a one-off container before the new
# API starts (D16). It is not the runtime image and must not be: `prisma` is a devDependency, so
# `pnpm deploy --prod` below strips the CLI out, and the runtime image cannot migrate anything.
#
# A separate target rather than adding the CLI to the runtime image, because the two run as
# different database users on purpose: this one owns the schema, the API's user has no schema
# rights at all, so a compromised API cannot drop a table (D16). The image is large and
# short-lived — it runs once per deploy and is removed.
FROM build AS migrate
WORKDIR /app/apps/api
# DATABASE_URL is supplied at run time and is the **migration** user's, not the app's.
#
# `db:deploy` and not `prisma migrate deploy` alone: since TP-92 it is both halves of bringing
# the database up to date — the Prisma migrations, then pg-boss's own schema and the queues. The
# API and the worker refuse to start without the second half, so a deploy that ran only the
# first would replace the containers with containers that exit.
CMD ["pnpm", "db:deploy"]

# ---- runtime ----------------------------------------------------------------
# pnpm deploy resolves the workspace links into one self-contained folder,
# with production dependencies only.
#
# --legacy: since pnpm 10, deploy expects the workspace to inject its packages.
# Turning injection on would change how every developer's install works, for a gain
# only this image needs, so the flag stays here instead.
FROM build AS prune
RUN pnpm deploy --legacy --filter=@tourpass/api --prod /out

FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=4000
COPY --from=prune --chown=node:node /out ./
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]

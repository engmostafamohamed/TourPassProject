# The public site (Next.js). Build from the repository root:
#   docker build -f infra/docker/website.Dockerfile .

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

# ---- deps -------------------------------------------------------------------
FROM base AS deps
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
COPY frontend/apps/website/package.json ./apps/website/
COPY frontend/apps/client-dashboard/package.json ./apps/client-dashboard/
COPY frontend/apps/agent-dashboard/package.json ./apps/agent-dashboard/
COPY frontend/apps/admin-dashboard/package.json ./apps/admin-dashboard/
COPY frontend/packages/config/package.json ./packages/config/
COPY frontend/packages/shared/package.json ./packages/shared/
COPY frontend/packages/ui/package.json ./packages/ui/
COPY frontend/packages/api-client/package.json ./packages/api-client/
RUN pnpm install --frozen-lockfile

# ---- dev --------------------------------------------------------------------
FROM deps AS dev
ENV NODE_ENV=development
COPY frontend/ ./
CMD ["pnpm", "--filter", "@tourpass/website", "dev"]

# ---- build ------------------------------------------------------------------
# `output: standalone` in next.config.ts makes Next emit a server with only the
# files it actually needs, so the runtime stage carries no node_modules of its own.
FROM deps AS build
COPY frontend/ ./
RUN pnpm --filter @tourpass/website build

# ---- runtime ----------------------------------------------------------------
FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/website/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/website/.next/static ./apps/website/.next/static
COPY --from=build --chown=node:node /app/apps/website/public ./apps/website/public
USER node
EXPOSE 3000
CMD ["node", "apps/website/server.js"]

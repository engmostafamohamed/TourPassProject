# One image for any of the three dashboards; pick it with a build argument:
#   docker build -f infra/docker/dashboard.Dockerfile --build-arg APP=client-dashboard .
#
# They are signed-in apps with no SEO needs, so the result is static files served by Caddy
# (INFRASTRUCTURE.md §2): nothing runs on the server but a file server.

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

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
ARG APP=client-dashboard
# ARG is build-time only, so the chosen app is carried into the image as ENV
# for the command below to read when the container starts.
ENV APP=${APP}
ENV NODE_ENV=development
COPY frontend/ ./
# --host makes Vite listen on every interface, or the port would not reach the host.
CMD pnpm --filter "@tourpass/${APP}" dev -- --host

# ---- build ------------------------------------------------------------------
FROM deps AS build
ARG APP=client-dashboard
COPY frontend/ ./
RUN pnpm --filter "@tourpass/${APP}" build && cp -r "apps/${APP}/dist" /dist

# ---- runtime ----------------------------------------------------------------
FROM caddy:2-alpine AS runtime
COPY infra/caddy/dashboard.Caddyfile /etc/caddy/Caddyfile
COPY --from=build /dist /srv
EXPOSE 80

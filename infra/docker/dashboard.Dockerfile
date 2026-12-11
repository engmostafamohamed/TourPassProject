# One image for any of the three dashboards; pick it with a build argument:
#   docker build -f infra/docker/dashboard.Dockerfile --build-arg PORTAL=client .
#
# The three live in one app, frontend/apps/dashboards, and are built one portal at a time
# with --mode, so an image carries that portal's code and no other (D34).
#
# They are signed-in apps with no SEO needs, so the result is static files served by Caddy
# (INFRASTRUCTURE.md §2): nothing runs on the server but a file server.

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
COPY frontend/apps/website/package.json ./apps/website/
COPY frontend/apps/dashboards/package.json ./apps/dashboards/
COPY frontend/packages/config/package.json ./packages/config/
COPY frontend/packages/shared/package.json ./packages/shared/
COPY frontend/packages/ui/package.json ./packages/ui/
COPY frontend/packages/api-client/package.json ./packages/api-client/
RUN pnpm install --frozen-lockfile

# ---- dev --------------------------------------------------------------------
FROM deps AS dev
ARG PORTAL=client
# ARG is build-time only, so the chosen portal is carried into the image as ENV
# for the command below to read when the container starts.
ENV PORTAL=${PORTAL}
ENV NODE_ENV=development
COPY frontend/ ./
# --host makes Vite listen on every interface; without it Vite binds localhost inside the
# container and the published port reaches nothing. No `--` before the flag: pnpm passes it
# to the script on its own, and a `--` is handed to Vite as an argument, which swallows it.
CMD pnpm --filter "@tourpass/dashboards" "dev:${PORTAL}" --host

# ---- build ------------------------------------------------------------------
FROM deps AS build
ARG PORTAL=client
COPY frontend/ ./
# One portal, not all three: the image must not carry the other two.
# Through the package's own scripts, never `exec vite` — a direct vite call misses
# apps/dashboards/vite.config.ts, and builds a shell with its %PORTAL% unreplaced.
RUN pnpm --filter "@tourpass/dashboards" typecheck \
 && pnpm --filter "@tourpass/dashboards" "build:${PORTAL}" \
 && cp -r "apps/dashboards/dist/${PORTAL}" /dist

# ---- runtime ----------------------------------------------------------------
FROM caddy:2-alpine AS runtime
COPY infra/caddy/dashboard.Caddyfile /etc/caddy/Caddyfile
COPY --from=build /dist /srv
EXPOSE 80

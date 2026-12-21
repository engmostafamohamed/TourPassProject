#!/usr/bin/env bash
#
# Deploy one commit to this server. Run on the server, by the deploy workflow or by hand:
#
#   ./deploy.sh staging 3f9a1c2
#   ./deploy.sh production v1.0.0
#
# The order is the whole point, and it comes from D16: pull everything first, **migrate before
# the new containers start**, and only then replace them. A migration that runs alongside the
# old code would have the old code reading a schema it was not written for; a migration that
# runs after would have the new code reading a schema that is not there yet.
#
# Nothing here builds. The images are the ones CI already built and tested, pulled by tag, so
# the server cannot produce a build the pipeline never saw (TP-85).

set -euo pipefail

ENVIRONMENT="${1:?usage: deploy.sh <staging|production> <image-tag>}"
IMAGE_TAG="${2:?usage: deploy.sh <staging|production> <image-tag>}"

cd "$(dirname "$0")/../compose"

ENV_FILE=".env.${ENVIRONMENT}"
[[ -f "$ENV_FILE" ]] || { echo "No $ENV_FILE on this server. Copy it from ${ENV_FILE}.example and fill it in." >&2; exit 1; }

compose() { docker compose -f compose.prod.yml --env-file "$ENV_FILE" "$@"; }

# What is running now, so a failure can go back to it. Read before anything changes.
PREVIOUS_TAG="$(compose config | awk '/image:.*\/api:/ {sub(/.*:/, "", $2); print $2; exit}')"
echo "==> Deploying $IMAGE_TAG to $ENVIRONMENT (currently $PREVIOUS_TAG)"
echo "$PREVIOUS_TAG" > .last-deployed-tag

export IMAGE_TAG

# 1. Pull first. A registry that is slow or unreachable should fail before anything has
#    stopped, not halfway through the restart.
echo "==> Pulling images"
compose pull --quiet

# 2. The database has to be up for the migration, and it is not replaced by a deploy.
echo "==> Making sure the database is up"
compose up -d postgres
compose exec -T postgres sh -c 'until pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"; do sleep 1; done'

# 3. Migrate, as the schema owner, before the new code runs (D16).
#
#    MIGRATION_DATABASE_URL is a different user from DATABASE_URL: that one owns the schema,
#    the API's has no schema rights, so a compromised API cannot drop a table. The split is
#    only meaningful if the two really are different users — see infra/README.md.
#
#    Since TP-92 this container does two things, not one: the Prisma migrations, then pg-boss's
#    own schema and the queues. The API and the worker refuse to start without the second half,
#    so if this step fails, step 4 below replaces the containers with containers that exit —
#    which is why `set -e` at the top of this script matters more than it looks.
echo "==> Applying migrations and creating the queues"
docker compose -f compose.prod.yml --env-file "$ENV_FILE" --profile migrate run --rm migrate

# 4. Replace the rest. Caddy keeps serving throughout; `--no-deps` stops compose restarting
#    the database underneath a migration that has just finished.
echo "==> Starting $IMAGE_TAG"
compose up -d --no-deps api worker website client-dashboard agent-dashboard admin-dashboard
compose up -d caddy

# 5. Ask the thing itself whether it is alive, rather than believing that `up -d` returning 0
#    means the application started. It does not: it means the container was created.
echo "==> Checking health"
if ! "$(dirname "$0")/healthcheck.sh" "$ENVIRONMENT"; then
	echo "==> Unhealthy after deploy. Rolling back to $PREVIOUS_TAG" >&2
	"$(dirname "$0")/rollback.sh" "$ENVIRONMENT"
	exit 1
fi

# 6. Only once it is known good: reclaim the disk the old images hold. Before this point the
#    old images are the way back.
docker image prune -f --filter 'until=168h' >/dev/null

echo "==> $IMAGE_TAG is live on $ENVIRONMENT"

#!/usr/bin/env bash
#
# Put the previous build back. Run on the server:
#
#   ./rollback.sh staging            # the tag deploy.sh recorded
#   ./rollback.sh staging 3f9a1c2    # a specific one
#
# `deploy.sh` calls this by itself when the health check fails, so an unhealthy deploy does not
# stay up waiting for somebody to notice.
#
# **It rolls back the code and not the database, and that is a limitation worth stating plainly
# rather than hiding.** `prisma migrate deploy` applies migrations forward only; there is no
# down migration in this project. So a release whose migration dropped or rewrote a column
# cannot be undone by this script — the old code will meet the new schema. The rule that keeps
# that from happening is to write migrations that the previous version can still run against:
# add a column before using it, stop reading one before dropping it, never both in one release.
# A migration that cannot be written that way needs a restore from backup (D23, still open), and
# that is a decision made by a person, not by a script.

set -euo pipefail

ENVIRONMENT="${1:?usage: rollback.sh <staging|production> [image-tag]}"

cd "$(dirname "$0")/../compose"
ENV_FILE=".env.${ENVIRONMENT}"

TARGET_TAG="${2:-$(cat .last-deployed-tag 2>/dev/null || true)}"
[[ -n "$TARGET_TAG" ]] || { echo "No tag to roll back to: pass one, or deploy once so .last-deployed-tag exists." >&2; exit 1; }

echo "==> Rolling $ENVIRONMENT back to $TARGET_TAG"

export IMAGE_TAG="$TARGET_TAG"
docker compose -f compose.prod.yml --env-file "$ENV_FILE" up -d --no-deps \
	api worker website client-dashboard agent-dashboard admin-dashboard

# Report what the rollback actually achieved. A rollback that is itself unhealthy is the worst
# state to be in silently, and the exit code is how the deploy workflow learns it is in it.
if "$(dirname "$0")/healthcheck.sh" "$ENVIRONMENT"; then
	echo "==> $TARGET_TAG is live again on $ENVIRONMENT"
else
	echo "==> $ENVIRONMENT is unhealthy on $TARGET_TAG as well. This needs a person." >&2
	exit 1
fi

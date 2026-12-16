#!/usr/bin/env bash
#
# Is this environment actually serving? Run on the server:
#
#   ./healthcheck.sh staging
#
# `deploy.sh` calls this before it declares a deploy good, and rolls back if it fails. It is
# separate so the same question can be asked at any time, by a monitor or by hand.
#
# It asks the API through Caddy, on the real hostname, over HTTPS — not the container on the
# Docker network. A container that answers while the certificate is wrong, the proxy is
# misconfigured or DNS points elsewhere is not a serving environment, and checking the inside
# would report success for every one of those.

set -euo pipefail

ENVIRONMENT="${1:?usage: healthcheck.sh <staging|production>}"
ATTEMPTS="${ATTEMPTS:-30}"

cd "$(dirname "$0")/../compose"
# shellcheck disable=SC1090
source <(grep -E '^SITE_DOMAIN=' ".env.${ENVIRONMENT}")

ask() { curl --silent --show-error --max-time 5 "$@"; }

echo "==> Waiting for https://api.${SITE_DOMAIN}/health"
for attempt in $(seq 1 "$ATTEMPTS"); do
	# /health answers 200 while every component it can reach answers, and 503 as soon as one
	# does not. `--fail` is what turns that status into this script's exit code (D41).
	if body="$(ask --fail "https://api.${SITE_DOMAIN}/health" 2>/dev/null)"; then
		echo "    $body"
		break
	fi
	if [[ "$attempt" -eq "$ATTEMPTS" ]]; then
		echo "    still not healthy after ${ATTEMPTS} attempts" >&2
		ask "https://api.${SITE_DOMAIN}/health" >&2 || true
		exit 1
	fi
	sleep 2
done

# The four apps, because an API that answers while a dashboard serves nothing is a half-deploy,
# and a deploy that reports success for it would hide exactly the failure TP-85 exists to catch.
failed=0
for host in "${SITE_DOMAIN}" "app.${SITE_DOMAIN}" "partners.${SITE_DOMAIN}" "admin.${SITE_DOMAIN}"; do
	code="$(ask --output /dev/null --write-out '%{http_code}' "https://${host}/" || echo 000)"
	printf '    %-40s %s\n' "$host" "$code"
	[[ "$code" == "200" ]] || failed=1
done

# The documentation pages must not be reachable in production: the admin document is a map of
# the whole back office (TP-439). The API decides this from NODE_ENV; this is the check that
# the environment really is what it claims.
if [[ "$ENVIRONMENT" == "production" ]]; then
	code="$(ask --output /dev/null --write-out '%{http_code}' "https://api.${SITE_DOMAIN}/api/docs/admin" || echo 000)"
	printf '    %-40s %s (must be 404)\n' "api docs" "$code"
	[[ "$code" == "404" ]] || failed=1
fi

exit "$failed"

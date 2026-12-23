#!/usr/bin/env bash
#
# Fails when the version this repository says it has released carries no tag of its own.
#
# release-please creates the tag itself when it succeeds, so this is for when it does not. On
# 2026-12-17 its pull request could not be opened at all, the release branch was merged by hand,
# and the repository then sat half-released: CHANGELOG.md said 1.0.0 and the manifest was bumped,
# while no v1.0.0 tag existed and deploy.yml -- which fires on a `v*` tag -- never ran for
# production. Nothing anywhere said so. Merging a release pull request by hand does not finish a
# release, and this is what says that out loud (TP-456).
#
# Needs the tags and the history: run it on a checkout made with `fetch-depth: 0`.

set -euo pipefail

cd "$(dirname "$0")/../.."

version="$(node -p "require('./.release-please-manifest.json')['.']")"
tag="v${version}"

if ! git rev-parse -q --verify "refs/tags/${tag}" >/dev/null; then
  echo "The repository says it has released ${version} and there is no ${tag} tag." >&2
  echo "Nothing has been deployed to production for it: deploy.yml fires on a v* tag." >&2
  echo "Either release-please could not finish, or a release pull request was merged by hand." >&2
  exit 1
fi

# A tag on a commit this branch has never seen is as good as no tag: the release it names was
# built from something else. This is the check CLAUDE.md calls the only cheap way to know.
if ! git merge-base --is-ancestor "${tag}^{commit}" HEAD; then
  echo "${tag} exists but points at a commit that is not in this branch's history." >&2
  echo "Whatever was released as ${version} is not what this branch holds." >&2
  exit 1
fi

echo "Released ${version}, tagged ${tag} at $(git rev-parse --short "${tag}^{commit}")."

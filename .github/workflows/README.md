# Workflows

| Workflow | Runs on | Does |
|---|---|---|
| `backend-ci` | pull requests touching `backend/`, and `main` | install with a frozen lockfile, lint, typecheck, build, format check |
| `frontend-ci` | pull requests touching `frontend/`, and `main` | the same four checks for the four apps and their packages |
| `contract-check` | pull requests touching the API or the generated client | regenerates the OpenAPI file per portal and fails if it differs from what is committed (D6) |

Node 22 everywhere. `TP-84` pins the runtime image to the same major, so what CI proves is what runs.

## Two things these files cannot do

**Blocking a merge is a repository setting, not a file.** Turn the three checks into required status
checks: Settings → Branches → add a rule for `main` → *Require status checks to pass* → select
`backend-ci / check`, `frontend-ci / check` and `contract-check / check`. Until that is on, a red run
is visible but not blocking.

**Deploying is not here yet.** The staging deploy belongs to `TP-85`, and when it is written it must
apply Prisma migrations **as its own step, before the new containers start**, using a database user
that may change the schema while the application's user has none (`DECISIONS.md` D16).

## What is still to come

| Added by | What |
|---|---|
| `TP-85` | `deploy-staging.yml`: migrations, then a rolling restart on merge to `main` |
| `TP-86` | the module boundary check (`dependency-cruiser`) inside `backend-ci` |
| `TP-87` | commit message linting and the release-please workflow |
| `TP-88` | a Postgres service container, so integration tests run against a real database |
| `TP-96` | the generator that makes `contract-check` do real work |

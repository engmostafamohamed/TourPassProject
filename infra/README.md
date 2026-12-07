# Running TourPass

## First time

```bash
cp .env.example .env             # from the repository root
docker compose up --build
```

`.env` is never committed, so your machine's ports and the amount of the stack you start stay
yours. It is also what makes the bare command below start everything: it sets `COMPOSE_PROFILES=all`.

## One command, or one tier

```bash
docker compose up                      # everything: nine containers
docker compose --profile backend up    # database, storage, mail, API and worker
docker compose --profile frontend up   # the website and the three dashboards
```

A `--profile` on the command line always wins over `COMPOSE_PROFILES` in `.env`, so the three forms
work whatever your file says. Stop with `docker compose down`, or `down -v` to throw the database
away too.

The frontend profile runs on its own: the four apps start and render, and the calls they make
answer only when the backend profile is up as well.

| What | Where | Profile |
|---|---|---|
| API | http://localhost:4000/api/v1 | `backend` — the worker runs beside it with no port of its own |
| Website | http://localhost:3000 | `frontend` — Next.js |
| Client dashboard | http://localhost:5173 | `frontend` |
| Agent dashboard | http://localhost:5174 | `frontend` |
| Admin dashboard | http://localhost:5175 | `frontend` |
| PostgreSQL | localhost:5432 | `backend` — user, password and database are all `tourpass` |
| MinIO | http://localhost:9001 | `backend` — S3-compatible storage; stands in for Cloudflare R2 |
| Mailpit | http://localhost:8025 | `backend` — catches every outgoing email; nothing leaves your machine |

**A port already taken?** Change only that one in `.env`.

**The apps on the host instead of in containers:**

```bash
docker compose --profile backend up postgres minio mailpit
pnpm -C backend dev
pnpm -C frontend dev
```

## Is it actually working?

`postman/tourpass.postman_collection.json` asks every part of a running stack the one question that
proves it is alive: the API answers with its name and version, each of the four apps serves its
page, and Mailpit and MinIO are reachable. Import it into Postman with
`postman/tourpass.postman_environment.json`, or run it from a terminal:

```bash
npx newman run infra/postman/tourpass.postman_collection.json \
  -e infra/postman/tourpass.postman_environment.json
```

The environment carries the default ports. **If you overrode a port in `.env`, change the matching
value in the environment**, or pass it on the command line:

```bash
npx newman run infra/postman/tourpass.postman_collection.json \
  -e infra/postman/tourpass.postman_environment.json --env-var apiUrl=http://localhost:4100
```

The website check asserts that the constant exported by `frontend/packages/shared` reaches the
rendered HTML, so a broken workspace link fails here rather than in a browser. The API has one
endpoint today; the five portal prefixes get their requests when `TP-96` generates the OpenAPI
contract per portal.

## What is mounted, and what that costs

Only `src` folders are bind-mounted, so editing code reloads immediately. `node_modules` stays
inside the container, because the host's packages are Windows builds and would not run on Linux.
The honest cost: **adding a dependency or changing a config file needs `docker compose up --build`
again.**

## The images

| Dockerfile | Produces | Runs in production |
|---|---|---|
| `docker/api.Dockerfile` | a Node server, ~61 MB | two processes from one image: the API, and the worker by overriding the command |
| `docker/website.Dockerfile` | a Next standalone server, ~69 MB | server rendering, which the public site needs for SEO |
| `docker/dashboard.Dockerfile` | static files behind Caddy, ~24 MB | **no Node at all** — one file builds any of the three dashboards through `--build-arg APP=` |

Each has a `dev` stage for compose and a `runtime` stage for the registry. The runtime images run as
a non-root user and carry no build tools.

```bash
docker build -f infra/docker/api.Dockerfile --target runtime -t tourpass/api .
docker build -f infra/docker/dashboard.Dockerfile --target runtime --build-arg APP=admin-dashboard .
```

## From here to a server

`docker-build.yml` builds all five images on every pull request and pushes them to
`ghcr.io/<owner>/tourpassproject/<image>` on merge to `main`, tagged with the commit. The server
then pulls that exact tag rather than building its own copy.

Still to come: `compose/compose.prod.yml`, `caddy/Caddyfile` for the real hostnames and HTTPS, the
backup scripts and the deploy script — all of it `TP-85`, which also adds the migration step that
D16 requires **before** the new containers start.

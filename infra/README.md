# Running TourPass

## One command

```bash
docker compose up --build        # from the repository root
```

That starts nine containers: PostgreSQL, MinIO, Mailpit, the API, the worker, the website and the
three dashboards. Stop them with `docker compose down`, or `down -v` to throw the database away too.

| What | Where | Notes |
|---|---|---|
| API | http://localhost:4000/api/v1 | the worker runs beside it with no port of its own |
| Website | http://localhost:3000 | Next.js |
| Client dashboard | http://localhost:5173 | |
| Agent dashboard | http://localhost:5174 | |
| Admin dashboard | http://localhost:5175 | |
| PostgreSQL | localhost:5432 | user, password and database are all `tourpass` |
| MinIO | http://localhost:9001 | S3-compatible storage; stands in for Cloudflare R2 |
| Mailpit | http://localhost:8025 | catches every outgoing email; nothing leaves your machine |

**A port already taken?** Copy `.env.example` to `.env` and change only that one. `.env` is never
committed, so your machine's ports stay yours.

**Only the services, with the apps on the host:**

```bash
docker compose up postgres minio mailpit
pnpm -C backend dev
pnpm -C frontend dev
```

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

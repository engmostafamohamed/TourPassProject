# TourPass

A tour-booking business in Egypt, built from a complete working prototype into a production
product. The prototype lives in [`design/`](design/) and is reference only: every layout, rule and
edge case is read from it, and none of its code ships.

## Run it

```bash
cp .env.example .env        # once. The bare `up` below reads COMPOSE_PROFILES from it
docker compose up -d --build
```

Nine containers: PostgreSQL, MinIO, Mailpit, the API, the worker, the website and three
dashboards. The first build takes a few minutes; afterwards `docker compose up -d` is seconds.

### Open it

| | Default | What you should see today |
|---|---|---|
| **Website** | http://localhost:3000 | A heading and the API URL |
| **Client dashboard** | http://localhost:5173 | A heading and the API URL |
| **Agent dashboard** | http://localhost:5174 | A heading and the API URL |
| **Admin dashboard** | http://localhost:5175 | A heading and the API URL |
| API | http://localhost:4000/api/v1 | `{"name":"tourpass-api","version":"0.0.0"}` |
| Mailpit — every email the stack sends | http://localhost:8025 | An empty inbox |
| MinIO — file storage | http://localhost:9001 | Sign in with `tourpass` / `tourpass123` |

> **The four apps are near-empty on purpose.** The foundations are built — workspaces, CI,
> Docker, module boundaries, the 55-table schema, the seed — and no screen or endpoint exists
> yet. [`docs/structure/BUILT.md`](docs/structure/BUILT.md) has the honest count.
>
> To see the product as it is meant to look, run the prototype: `npx serve design`.

### If a port is already taken

Change only that one in `.env`, and the address above changes with it:

```bash
API_PORT=4100        # then the API is at http://localhost:4100/api/v1
WEBSITE_PORT=3100    # then the website is at http://localhost:3100
POSTGRES_PORT=5433   # a Windows PostgreSQL service often already owns 5432
```

`.env` is never committed, so your machine's ports stay yours.

### Load the data

The containers bring up an empty database. The migrations and the seed run from the host, because
the Prisma CLI reads `backend/.env`:

```bash
cp backend/.env.example backend/.env   # once. DATABASE_URL and SESSION_SECRET
pnpm -C backend db:deploy              # apply the migrations
pnpm -C backend db:seed                # load the prototype's data
```

You should end with **20 tables holding 710 rows** — 12 programmes, 73 bookings, 25 customers and
116 add-ons, the prototype's own counts, plus the 6 permissions and 10 role grants `TP-104`
added. `pnpm -C backend db:studio` opens them in a browser.

If you moved `POSTGRES_PORT`, move it in `backend/.env` too: that file points at the host port, not
at the container network.

### One tier at a time

```bash
docker compose --profile backend up -d     # database, storage, mail, API and worker
docker compose --profile frontend up -d    # the website and the three dashboards
```

The frontend profile runs on its own: the apps start and render, and the calls they make answer
only when the backend profile is up as well.

### Everyday commands

| | |
|---|---|
| `docker compose ps` | What is running |
| `docker compose logs -f api` | Follow one service |
| `docker compose down` | Stop. `down -v` also throws the database away |
| `docker compose up -d --build` | After changing a dependency or a config file |

### Check a running stack

```bash
npx newman run infra/postman/tourpass.postman_collection.json \
  -e infra/postman/tourpass.postman_environment.json
```

Fourteen assertions: the API answers with its name and version, each of the four apps serves its
page, Mailpit and MinIO are reachable. **If you changed a port**, pass it:

```bash
npx newman run infra/postman/tourpass.postman_collection.json \
  -e infra/postman/tourpass.postman_environment.json \
  --env-var apiUrl=http://localhost:4100 --env-var websiteUrl=http://localhost:3100
```

[`infra/README.md`](infra/README.md) covers the profiles, what is mounted and what that costs,
and the three images.

## Without Docker

Two independent workspaces, each with its own `package.json` and lockfile. Node 22 and pnpm 11.

```bash
cp backend/.env.example backend/.env    # once, if you have not already
docker compose --profile backend up postgres minio mailpit

pnpm -C backend install && pnpm -C backend dev
pnpm -C frontend install && pnpm -C frontend dev
```

| Command | In |
|---|---|
| `pnpm lint` · `pnpm typecheck` · `pnpm build` · `pnpm test` | either workspace |
| `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:deploy` · `pnpm db:seed` · `pnpm db:studio` | `backend` |

## The layout

```
backend/     NestJS modular monolith: portals/ is HTTP only, modules/ own the tables,
             platform/ is the plumbing. PostgreSQL through Prisma.
frontend/    Two apps serving four portals: website (Next.js), and dashboards (Vite),
             built once per portal. Over four shared packages: config, ui, shared
             and api-client.
infra/       Dockerfiles, compose, Caddy and the Postman collection.
docs/        The architecture, the plan, the diagrams, the backlog and the decisions.
design/      The prototype. Reference only. `npx serve design`
seed/        The prototype's data, which the seed script loads.
```

Each portal is its own build on its own hostname, because the staff, agent and customer
sessions must not share an origin. What they share is source, through `frontend/packages/`.

## Where to read next

| | |
|---|---|
| [`docs/PLAN.md`](docs/PLAN.md) | what to build next, in order |
| [`docs/INFRASTRUCTURE.md`](docs/INFRASTRUCTURE.md) | the stack, the quality attributes, the naming conventions and the full file tree |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | every feature of the six versions and the rule it carries |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | the decision register — read it before building an affected part |
| [`docs/SDLC.md`](docs/SDLC.md) | how we work: Scrum, Jira, testing, Git and the Definition of Done |
| [`docs/diagrams/`](docs/diagrams/) | 30 diagrams and the 101 use cases |

## The rules that do not bend

- **Secrets live only in server environment variables.** Never in database rows a client reads, in
  frontend code, or in anything named `NEXT_PUBLIC_*` or `VITE_*`.
- **The frontend never decides money, permissions or status.** The API calculates every price and
  checks every permission.
- **Business rules come from the prototype, not from guesses**, and are ported as tested functions
  before the screen that uses them. Prices must match `test/golden/prototype-quotes.json`.
- **Portals hold HTTP only**; each domain module owns its tables and is reached through its
  `index.ts`.
- **Every text a traveller reads exists in English and Arabic.** Arabic pages are `dir="rtl"`.
- **Passports and payout details are encrypted**, staging never holds real personal data, and we
  follow Egypt's Personal Data Protection Law (No. 151 of 2020).

Jira project `TP` is the record of what is done and what is next; git history is the evidence.

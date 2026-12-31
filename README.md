# TourPass

A tour-booking business in Egypt, built from a complete working prototype into a production
product. The prototype lives in [`design/`](design/) and is reference only: every layout, rule and
edge case is read from it, and none of its code ships.

## Run it

```bash
cp .env.example .env                   # once. The bare `up` below reads COMPOSE_PROFILES from it
cp backend/.env.example backend/.env   # once. The Prisma CLI reads this one from the host
docker compose up -d --build           # nine services, plus two that run once and exit
pnpm -C backend db:seed                # the prototype's data
```

Nine containers: PostgreSQL, MinIO, Mailpit, the API, the worker, the website and three
dashboards. The first build takes a few minutes; afterwards `docker compose up -d` is seconds.

**Two of them are the only `.env` files you have to make.** There are three `.env.example` files
in the repository and the third is for the frontend, which does not need it here:
`compose.dev.yml` passes the API's address to the website and the three dashboards itself. You
make `frontend/.env` only when you run a frontend app **outside** Docker and point it at an API
that is not on `localhost:4000` — see _Without Docker_ below.

One file per workspace, and no more: `.env` at the root for Docker, `backend/.env` for the API
and the worker, `frontend/.env` for all four frontend apps. The website used to keep a fourth of
its own, because Next reads env files from the directory it is invoked in and does not walk up;
`apps/website/scripts/next.mjs` points it at the frontend root instead, the way
`packages/config/vite/dashboards.ts` already pointed Vite there.

Two more services run once and exit. `migrate` runs `pnpm db:deploy` before the API starts —
the migrations and the queues pg-boss keeps its jobs in (`TP-92`); the API and the worker refuse
to start without both, which is how you find out a deploy skipped the step (`D46`). It runs on
every `up` because it is idempotent. `createbucket` makes the storage bucket and opens it for
anonymous reads (`TP-452`) — the API's own credentials deliberately may not create a bucket. If
you run the API from the host with `pnpm dev` instead, run `pnpm -C backend db:deploy` yourself.

Two things that will happen to you:

- **`pnpm install --frozen-lockfile` can time out** during the first build — it is fetching a
  few thousand packages. It is a network timeout and not a broken lockfile. Run the same command
  again; the layers that succeeded are cached and it picks up where it stopped.
- **The database starts empty**, which is why `pnpm db:seed` is part of starting the stack
  rather than an optional extra. Without it the website renders with nothing in it.

### Open it

|                                       | Default                                | What you should see today                             |
| ------------------------------------- | -------------------------------------- | ----------------------------------------------------- |
| **Website**                           | http://localhost:3000                  | The home page, and a working booking flow — see below |
| **Client dashboard**                  | http://localhost:5173                  | Sign in, and a customer’s own trip — see below        |
| **Agent dashboard**                   | http://localhost:5174                  | A heading and the API URL                             |
| **Admin dashboard**                   | http://localhost:5175                  | A heading and the API URL                             |
| API                                   | http://localhost:4000/api/v1           | `{"name":"tourpass-api","version":"1.2.0"}`           |
| **API documentation**                 | http://localhost:4000/api/docs/website | Swagger UI, one page per portal                       |
| Mailpit — every email the stack sends | http://localhost:8025                  | An empty inbox                                        |
| MinIO — file storage                  | http://localhost:9001                  | Sign in with `tourpass` / `tourpass123`               |

**The website works end to end.** Six routes, and they book and pay for a real trip:

| Route                  |                                                                             |
| ---------------------- | --------------------------------------------------------------------------- |
| `/`                    | The home page: deals, cities, places, featured trips                        |
| `/destinations`        | Ten cities, each with how many trips visit it                               |
| `/programs`            | Browse and filter the catalogue                                             |
| `/programs/<slug>`     | One trip: itinerary, price, terms, guide, reviews, dates                    |
| `/book/<slug>`         | **The four steps** — date and travellers, add-ons, who is coming, then pay  |
| `/book/payment-return` | Where the payment provider sends the browser back; it polls for the webhook |

Every one of them also answers in Arabic, right to left, under `/ar` (`TP-39`): the routes above
are really `/[locale]/…`, and `/` is the English one.

**The client dashboard has screens now** — `/sign-in`, `/forgot-password`, `/reset-password` and
`/trips/:ref`, the address every confirmation email links to. The agent and admin dashboards are
still a heading and a URL: `v1.0.0`'s scope is the website, the customer dashboard and the admin
dashboard, and there is **no agent portal** in it at all.

> To see the whole product as it is meant to look, including the parts not built yet, run the
> prototype: `npx serve design`. [`docs/structure/BUILT.md`](docs/structure/BUILT.md) has the
> honest count of what exists.

### If a port is already taken

Change only that one in `.env`, and the address above changes with it:

```bash
API_PORT=4100        # then the API is at http://localhost:4100/api/v1
WEBSITE_PORT=3100    # then the website is at http://localhost:3100
POSTGRES_PORT=5433   # a Windows PostgreSQL service often already owns 5432
```

`.env` is never committed, so your machine's ports stay yours.

### Load the data

The `pnpm` line above, in more detail. It runs **from the host, not in a container**, because
the Prisma CLI reads `backend/.env` — so `DATABASE_URL` there must name the port the database is
published on. If you changed `POSTGRES_PORT`, change it in `backend/.env` too, or the seed fills
a database nothing is reading.

```bash
pnpm -C backend db:deploy              # the migrations and the queues — compose does this too
pnpm -C backend db:seed                # load the prototype's data
```

The seed checks itself: it prints the four headline counts and ends with `Seeded. Every count
matches the prototype.` You should end with **26 tables holding 1,383 rows** — 12 programmes, 73
bookings, 25 customers and 116 add-ons, the prototype's own counts, plus each add-on's cities and
event nights (`TP-43`), the 487 stored departures, the 15 photographs (`TP-452`), the five
portable vouchers (`TP-46`), and the permissions and role grants `TP-104` added. Four tables are
not in that figure because the seed does not own them: Prisma's own `_prisma_migrations`, the two
the sweeps empty (`idempotency_keys`, `sign_in_attempts`), and `invoice_counters`, which must
never go backwards (`D56`).
`pnpm -C backend db:studio` opens them in a browser.

Run it again any time: the seed clears what it owns and rewrites it, so it is also how you put the
database back after clicking through a booking by hand.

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

|                                |                                               |
| ------------------------------ | --------------------------------------------- |
| `docker compose ps`            | What is running                               |
| `docker compose logs -f api`   | Follow one service                            |
| `docker compose down`          | Stop. `down -v` also throws the database away |
| `docker compose up -d --build` | After changing a dependency or a config file  |

### Check a running stack

```bash
npx newman run infra/postman/tourpass.postman_collection.json \
  -e infra/postman/tourpass.postman_environment.json
```

The collection holds two things. **The smoke test** — Backend, Frontend and Dev services — is
what CI runs: the API answers with its name and version, each of the four apps serves its page,
and Mailpit and MinIO are reachable.

**The API itself** is in the `Website API` and `Client API` folders: every endpoint of those two
portals, in the order you would use them. Run one on its own:

```bash
npx newman run infra/postman/tourpass.postman_collection.json \
  -e infra/postman/tourpass.postman_environment.json --folder "Website API"
```

It browses the catalogue, prices a trip, **books it, then presses the button again with the same
`Idempotency-Key`** and checks the same booking comes back rather than a second one. That writes
rows: put the database back with `pnpm -C backend db:seed`.

The contract itself is not this collection — it is `backend/apps/api/openapi/*.json`, served as
Swagger UI at `/api/docs/<portal>`. This is for poking at a running stack by hand.

**If you changed a port**, pass it:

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
docker compose up -d postgres minio mailpit

pnpm -C backend install && pnpm -C backend dev
pnpm -C frontend install && pnpm -C frontend dev
```

The API then listens on `backend/.env`'s `PORT`, 4000 by default, and both frontends fall back to
exactly that — so there is nothing else to configure. **If your API is anywhere else**, say
because you left it in Docker on a moved `API_PORT`, that fallback is wrong and these are the two
files that fix it:

```bash
cp frontend/.env.example frontend/.env   # the website and the three dashboards, one file
```

```bash
VITE_API_ORIGIN=http://localhost:4100                     # the three dashboards
NEXT_PUBLIC_API_URL=http://localhost:4100/api/v1/website   # the website
```

The dashboards take an **origin** and append their own portal prefix; the website takes the
**whole base URL**, because its prefix never varies. Neither file holds a secret: `VITE_*` and
`NEXT_PUBLIC_*` are readable in the browser by design.

| Command                                                                                       | In               |
| --------------------------------------------------------------------------------------------- | ---------------- |
| `pnpm lint` · `pnpm typecheck` · `pnpm build` · `pnpm test`                                   | either workspace |
| `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:deploy` · `pnpm db:seed` · `pnpm db:studio` | `backend`        |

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

|                                                    |                                                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------------------- |
| [`docs/PLAN.md`](docs/PLAN.md)                     | what to build next, in order                                                     |
| [`docs/INFRASTRUCTURE.md`](docs/INFRASTRUCTURE.md) | the stack, the quality attributes, the naming conventions and the full file tree |
| [`docs/ROADMAP.md`](docs/ROADMAP.md)               | every feature of the six versions and the rule it carries                        |
| [`docs/DECISIONS.md`](docs/DECISIONS.md)           | the decision register — read it before building an affected part                 |
| [`docs/SDLC.md`](docs/SDLC.md)                     | how we work: Scrum, Jira, testing, Git and the Definition of Done                |
| [`docs/diagrams/`](docs/diagrams/)                 | 30 diagrams and the 101 use cases                                                |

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

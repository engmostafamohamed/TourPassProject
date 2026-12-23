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
| MinIO | http://localhost:9001 | `backend` — S3-compatible storage; stands in for Cloudflare R2. The `tourpass` bucket is created by `createbucket`, a one-shot service, which also makes it readable without a signature so a browser can fetch a photograph |
| Mailpit | http://localhost:8025 | `backend` — catches every outgoing email; nothing leaves your machine |

**A port already taken?** Change only that one in `.env`.

**The apps on the host instead of in containers:**

```bash
docker compose --profile backend up postgres minio mailpit createbucket
pnpm -C backend dev
pnpm -C frontend dev
```

`backend/.env` needs the four `STORAGE_*` variables for the API and `pnpm db:seed` to use the
bucket; `backend/.env.example` has the local values. Without them nothing breaks — the API
starts, `/health` reports storage `skipped`, the seed says it stored no photographs and the
pages show the tint they wore before photographs existed (`TP-452`).

## The database

The container holds it; the migrations and the seed are run from the host, because the Prisma CLI
reads `backend/.env`:

```bash
cp backend/.env.example backend/.env     # once — DATABASE_URL and SESSION_SECRET
pnpm -C backend db:deploy                # apply the migrations
pnpm -C backend db:seed                  # load the prototype's data
pnpm -C backend db:studio                # browse the tables in a browser
```

`DATABASE_URL` points at the host port, `postgresql://tourpass:tourpass@localhost:5432/tourpass` —
change the port here too if you moved `POSTGRES_PORT`.

A seeded database holds **20 tables with 710 rows**. The counts that matter:

```
programmes 12 · bookings 73 · customers 25 · addons 116
booking_travellers 231 · payments 75 · roles 9 · permissions 6
```

To look at it by hand, **name the container**:

```bash
docker compose ps postgres                              # its real name
docker exec -it <that name> psql -U tourpass -d tourpass
```

### Two stacks at once, and only one has your data

Compose takes the project name from the **folder**, so `docker compose up` at the repository root
creates containers named `tourpassproject-*`. Running the inner file directly —
`docker compose -f infra/compose/compose.dev.yml up` — reads the `name: tourpass` inside it and
creates a **second, separate project**: its own containers, its own volume, its own empty database.

Both can run at the same time, and then `docker exec` on the wrong one shows an empty database
while yours is untouched. That has already cost one false alarm about wiped data. Always run
compose from the repository root, and check with:

```bash
docker ps --format '{{.Names}}\t{{.Ports}}' | grep postgres
```

If a stale `tourpass-postgres-1` is listed beside your `tourpassproject-postgres-1`, remove it:
`docker rm -f tourpass-postgres-1`.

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
endpoint today. `TP-96` has landed, so `backend/apps/api/openapi/<portal>.json` exists for each of
the four portals and `contract-check` fails on drift. They hold no paths yet, which is correct: an
endpoint writes itself into its own portal's contract when it is built.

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
| `docker/dashboard.Dockerfile` | static files behind Caddy, ~24 MB | **no Node at all** — one file builds any of the three dashboards through `--build-arg PORTAL=` |

Each has a `dev` stage for compose and a `runtime` stage for the registry. The runtime images run as
a non-root user and carry no build tools.

```bash
docker build -f infra/docker/api.Dockerfile --target runtime -t tourpass/api .
docker build -f infra/docker/dashboard.Dockerfile --target runtime --build-arg PORTAL=admin .
```

The argument is `PORTAL`, and its values are `client`, `agent` and `admin`. **Docker ignores a
build argument the Dockerfile does not declare, and says nothing**, so a wrong name such as
`--build-arg APP=admin` does not fail — it builds the client dashboard and tags it as admin.
To see which portal an image really holds:

```bash
docker run --rm --entrypoint sh <image> -c 'head -12 /srv/index.html'
```

## A server (`TP-85`)

`docker-build.yml` builds **six** images on every pull request and pushes them to
`ghcr.io/<owner>/tourpassproject/<image>` on merge to `main`, tagged with the commit. The server
pulls that exact tag and never builds, so it cannot run a build the pipeline never saw. The sixth
is `api-migrate`: the same Dockerfile at its `migrate` target, carrying the Prisma CLI, which the
runtime image deliberately does not — `prisma` is a devDependency and `pnpm deploy --prod` strips
it out.

| Environment | Deployed from | By |
|---|---|---|
| staging | every merge to `main` | `deploy.yml`, automatically |
| production | a release tag `v*` | `deploy.yml`, after the environment's approval |

Both run `infra/scripts/deploy.sh <environment> <tag>` on the server, which is also what you run by
hand. The order is from `D16` and is the whole point: **pull everything, migrate, then replace the
containers.** A migration beside the old code has the old code reading a schema it was not written
for; a migration after it has the new code reading a schema that is not there yet.

```bash
./infra/scripts/deploy.sh staging 3f9a1c2     # a commit
./infra/scripts/deploy.sh production v1.0.0   # a release tag
./infra/scripts/healthcheck.sh staging        # ask whether it is serving, any time
./infra/scripts/rollback.sh staging           # put the previous tag back
```

`deploy.sh` calls `healthcheck.sh` itself and rolls back when it fails, so an unhealthy deploy does
not sit there waiting to be noticed. The health check asks the **public hostname over HTTPS**, not
the container: a container that answers while the certificate is wrong or DNS points elsewhere is
not a serving environment.

**Rollback puts the code back, not the database.** `prisma migrate deploy` only goes forward and
this project has no down migrations. So write every migration so the previous release can still
run against it — add a column before using it, stop reading one before dropping it, never both in
the same release. A migration that cannot be written that way needs a restore from backup, which is
`D23` and still open.

### What has to exist before the first deploy

None of this is code, and nobody but the owner can do it.

1. **A VPS.** 2 vCPU and 4 GB is enough for staging; Docker and Compose installed, ports 80, 443
   and 22 open. Everything else listens on the Docker network only — `compose.prod.yml` publishes
   no port but Caddy's, so there is no route from the internet to the database.
2. **DNS**, five records pointing at it: the apex (or `staging`), then `app`, `partners`, `admin`
   and `api`.
3. **The certificate decision.** Caddy issues and renews Let's Encrypt certificates by itself, but
   only if it can answer the challenge. **Behind Cloudflare's orange cloud it cannot** — Cloudflare
   terminates TLS and answers instead, and the certificate never issues. Two ways round it:
   - **Grey cloud (DNS only)** for these records. Caddy gets real certificates and everything works
     as written. Simplest, and the right choice for staging.
   - **Orange cloud** with a Cloudflare Origin certificate, set with a `tls` directive in the
     Caddyfile, and Cloudflare's SSL mode on *Full (strict)*. Keeps Cloudflare's caching and DDoS
     protection, and is the production shape.
4. **The repository on the server**, for `infra/` only — no application source and no build:

   ```bash
   git clone --filter=blob:none --no-checkout <repo> /srv/tourpass && cd /srv/tourpass
   git checkout main -- infra/
   ```

5. **`.env.staging`**, copied from `.env.staging.example` and filled in, `chmod 600`, owned by root.
   It is the only place the secrets exist.
6. **Two database users**, because `D16`'s split is decoration unless they really are two. Run once,
   as the superuser:

   ```sql
   CREATE USER tourpass_owner WITH PASSWORD '...';   -- migrations only
   CREATE USER tourpass_app   WITH PASSWORD '...';   -- the API and the worker
   ALTER SCHEMA public OWNER TO tourpass_owner;
   REVOKE CREATE ON SCHEMA public FROM tourpass_app; -- no DDL: it cannot drop a table
   GRANT USAGE ON SCHEMA public TO tourpass_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE tourpass_owner IN SCHEMA public
     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tourpass_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE tourpass_owner IN SCHEMA public
     GRANT USAGE, SELECT ON SEQUENCES TO tourpass_app;

   -- the job queue lives in its own schema, never in public (D46)
   CREATE SCHEMA IF NOT EXISTS pgboss AUTHORIZATION tourpass_owner;
   GRANT USAGE ON SCHEMA pgboss TO tourpass_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE tourpass_owner IN SCHEMA pgboss
     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tourpass_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE tourpass_owner IN SCHEMA pgboss
     GRANT USAGE, SELECT ON SEQUENCES TO tourpass_app;
   ```

   `MIGRATION_DATABASE_URL` is the owner; `DATABASE_URL` is the app. **Without the four `pgboss`
   lines the API and the worker will not start**: they run pg-boss with `migrate: false`, so a
   missing or unreadable queue schema is refused at boot rather than found out when the first job
   is dropped. `pnpm db:deploy` installs the queue tables as the owner; the schema itself has to
   exist first, and `CREATE SCHEMA IF NOT EXISTS` is what pg-boss would run anyway, so running it
   here costs nothing.
7. **Five GitHub secrets** on the `staging` environment, and again on `production`: `DEPLOY_HOST`,
   `DEPLOY_USER`, `DEPLOY_PATH`, `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS` from
   `ssh-keyscan <host>`. The host key is pinned rather than trusted on first use: a fresh runner
   trusting whatever answers is how a deploy reaches the wrong machine.
8. **Three more DNS records, for email** (`D15`): SPF, DKIM and DMARC on the sending domain.
   Without them booking confirmations land in spam, which looks like "the email never arrived" and
   is the hardest kind of launch bug to recognise. Add the domain to Resend the day the domain
   exists, not the day the first email is written — Resend allows 72 hours of propagation before it
   marks a domain failed. **These records must be DNS-only too**, for the same reason as item 3: a
   proxied record does not resolve to what the verification check reads. Staging needs none of
   this — it sends to Mailpit and can reach nobody, which is deliberate (`D15`).

   Then **four variables** (`TP-103`). Production: `MAIL_TRANSPORT=resend`, `MAIL_FROM` and the
   `RESEND_API_KEY` from the account. Staging: `MAIL_TRANSPORT=smtp`, `SMTP_URL=smtp://mailpit:1025`
   and **`COMPOSE_PROFILES=mail`**, which is what starts the Mailpit service in
   `compose.prod.yml` — that one line is the only difference between the two files besides the
   credentials, so "the two environments differ by the env file and nothing else" stays true.
   Nothing is blocked while all four are blank: both processes start, every message is still
   written to `outbox_messages`, and the dispatcher claims nothing rather than spending its four
   attempts.

   **Read staging's inbox through an SSH tunnel**, never over the internet: Mailpit has no
   password and its inbox is every message the product has sent, so its page is published on the
   loopback only.

   ```bash
   ssh -L 8025:127.0.0.1:8025 <deploy-user>@<staging-host>
   # then open http://localhost:8025 in your own browser
   ```

   And **two more variables** (`TP-53`). `PUBLIC_APP_URL` is the address a customer's own trip
   lives at — every link inside every email is built from it, so an email outlives the deploy that
   sent it and a wrong value here is a dead link in somebody's inbox for ever. It has no
   production default and the API refuses to start on a localhost value outside development.

   `RESEND_WEBHOOK_SECRET` is Resend's signing secret for delivery callbacks, created in the
   Resend dashboard under **Webhooks** after adding an endpoint at
   `https://api.<domain>/api/v1/webhooks/resend` subscribed to **`email.bounced`**. It starts
   `whsec_`. Nothing is blocked while it is blank — but the endpoint then **refuses every
   callback**, which is the safe refusal: a forged bounce would mark a real customer's address
   dead and silence every email they are owed. Subscribe to the bounce only; opens and clicks are
   tracking nobody asked for (Law 151 of 2020), and the endpoint ignores them anyway.

   Staging needs the webhook only if somebody wants to watch one arrive — Mailpit bounces nothing.
9. **An R2 bucket and a token for it** (`TP-452`), one per environment. Created by hand in the
   Cloudflare dashboard, because the API's credentials are deliberately not allowed to create a
   bucket: a process that can make one can make one nobody is watching. Give the token **object
   read and write on that bucket only**, then fill in the four `STORAGE_*` variables plus
   `STORAGE_PUBLIC_URL`, which is the bucket's public address or a custom domain in front of it —
   never the endpoint the API writes through. Nothing is blocked without it: all five blank and
   the API starts, `/health` reports storage `skipped`, and the catalogue answers no photograph.

### Three things the API needed before it could sit behind a proxy

Found while writing this, each one invisible until something is in front of the API:

- **CORS did not exist.** The dashboards are separate hosts, so every call they make to `api.` is
  cross-origin *with a cookie*, which a browser refuses unless the server names the origin. Nothing
  had noticed because no dashboard had ever called the API. `ALLOWED_ORIGINS` now says who may, and
  an empty value means same-origin only — never "everyone", which with credentials would let any
  site on the internet act as a signed-in customer.
- **`req.ip` was the proxy's address.** Express reports the socket unless told otherwise, so every
  `customer_sessions.ip` would have recorded Caddy, and `D19`'s per-IP limit would have treated the
  whole internet as one address — five failures by anyone locking out everyone.
  `TRUST_PROXY_HOPS=1` fixes it, and Caddy verifies Cloudflare's own ranges before writing the
  address, so the value is not a header a visitor sent.
- **Every dashboard would have called `http://localhost:4000`.** `VITE_*` is replaced when the
  bundle is built and CI builds with no value set, so each image shipped with the fallback written
  into it — a customer's browser calling their own machine. The origin is now derived from the
  hostname at run time, so one image serves every environment and the bytes on production are the
  bytes CI tested.

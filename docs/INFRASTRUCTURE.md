# Infrastructure and Project Structure

A reusable template for any medium or large web product with a public site, an admin dashboard, an API, payments and scheduled jobs. It is based on the **TourPass** design (Modular Monolith, TypeScript, NestJS + Next.js). Every section uses TourPass as the example, and the appendix holds its full file tree.

**Contents**
1. [Using this file in a new project](#1-using-this-file-in-a-new-project)
2. [Stack and infrastructure](#2-stack-and-infrastructure)
3. [Quality attributes](#3-quality-attributes)
4. [Database properties](#4-database-properties)
5. [Versioning](#5-versioning)
6. [Project structure template](#6-project-structure-template)
7. [Appendix: TourPass full structure](#7-appendix-tourpass-full-structure)

---

## 1. Using this file in a new project

1. **Copy the structure template** from section 6: separate `backend/` and `frontend/` workspaces, plus `infra/`, `docs/` and `.github/`.
2. **List the portals (one per audience) and their features.** Each portal has its own sign-in and its own app. In TourPass: `website`, `client-dashboard`, `agent-dashboard` and `admin-dashboard`, plus `webhooks` for providers. For each portal, list its features (screens or areas such as `bookings`, `trips` or `commissions`).
3. **For each portal, create** `backend/apps/api/src/portals/<portal>/` with one folder per feature, and the matching frontend portal with `features/<feature>/` using the same names: `apps/website/src/features/` for the public site, `apps/dashboards/src/portals/<portal>/features/` for the three signed-in portals.
4. **List the domain modules (business areas).** Ask: what does the system own and change the state of? In TourPass: `catalog`, `booking`, `pricing`, `payments` and so on. For each module, create:
   - a backend folder: `backend/apps/api/src/modules/<module>/`
   - a schema file: `backend/apps/api/prisma/schema/<module>.prisma`
   - an events file, if it publishes events: `backend/packages/shared/src/events/<module>.events.ts`
5. **Start at the "Launch" stage** of the infrastructure (section 2) and apply the "From day one" list (end of section 3).
6. **Check the database properties** (section 4) when you design each table.
7. **Write down the targets** before launch: SLOs, RPO and RTO (sections 3 and 4).

---

## 2. Stack and infrastructure

### Stack

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript everywhere | One language for frontend and backend, explicit types |
| Backend | NestJS as a Modular Monolith | Modules and dependency injection fit SOLID; one deployable unit |
| Database | PostgreSQL + Prisma | Strong relations and transactions, numbered migrations |
| Background jobs | pg-boss (queue inside Postgres) | No extra service such as Redis at the start |
| Website | Next.js (App Router) | SEO, server rendering, RTL support |
| Client and agent dashboards | React + Vite (the client dashboard is an installable PWA) | Signed-in apps with no SEO needs; static files are cheap to serve |
| Admin dashboard | React + Vite + Refine | Refine provides tables, forms and permissions |
| Frontend/backend contract | One OpenAPI file per portal → generated client (orval) | Each app sees only its own portal's endpoints; the frontend never imports backend code |
| UI | Tailwind + shadcn/ui | Components shared by web and admin |
| Tests | Vitest, Playwright, Testcontainers | Unit, end-to-end, and integration on a real Postgres |
| Package management | pnpm workspaces + Turborepo (one per side) | Builds and tests only what changed |

### Infrastructure

| Part | Choice | Notes |
|---|---|---|
| Local development | Docker Compose: Postgres, MinIO, Mailpit | Same environment for every developer with one command; Mailpit catches outgoing email |
| Environments | local → staging → production | Staging mirrors production; payments run in test mode there |
| Server | One VPS + Docker Compose to start | Cheap and simple; grow through the stages below |
| Reverse proxy and load balancer | Caddy | Automatic HTTPS, request distribution, health checks; also serves the three dashboards as static files |
| Domains | `tourpass.com` (website), `app.` (client dashboard), `partners.` (agent dashboard), `admin.` (admin dashboard), `api.` (API) | The customer session cookie is shared on `.tourpass.com` by the website and the client dashboard; agent and staff cookies stay on their own host |
| CDN, DNS and protection | Cloudflare | Fast images and pages, WAF, DDoS protection |
| File storage | S3-compatible (Cloudflare R2, MinIO locally) | Images and documents live off the app servers |
| Email | Transactional provider (Resend, Brevo or Amazon SES) | Confirmations, reminders, invoices |
| CI/CD | GitHub Actions | `backend-ci`, `frontend-ci` and `contract-check` on every PR; deploy to staging on merge, to production on a release tag |
| Monitoring | Sentry, an uptime monitor, central logs and metrics | Find problems before customers do |
| Secrets | Server environment variables and GitHub Secrets | Never in code, never in database rows |

### Growth stages

| Stage | Setup | Move on when |
|---|---|---|
| **Launch** | One server: Caddy (also serving the three dashboards), website, api, worker, Postgres. Cloudflare in front, off-site backups | CPU stays above 70%, response times rise, or one hour of downtime becomes a serious loss |
| **Growth** | Two instances of each service behind a load balancer, managed Postgres with a standby, PgBouncer | Database connections run out, or reports slow down core operations |
| **Scale** | Autoscaling, read replicas, Redis for caching and live messaging | — |

```
                        Users
                          │
             Cloudflare: CDN + WAF + DDoS
                          │
      Load balancer (Caddy or cloud LB), any instance serves any user
         ┌────────────────┼─────────────────────┐
    website ×2     dashboards (static)        api ×2 ───────┐
                  client · agent · admin        │           │
                                            PgBouncer   worker ×2 (pg-boss)
                                                │           │
                                     PostgreSQL primary ◄───┘
                                                │  replication
                                     PostgreSQL standby (failover)

     S3/R2: images and documents      Sentry + logs + metrics + alerts
```

---

## 3. Quality attributes

Users never see these as features, but they decide whether the system is fast, survives load, stays up, and can be fixed.

> **Rule:** design from day one so that scaling is possible, but do not build the scaling setup before you need it.

### 3.1 Scalability

| Property | What it is | Example (TourPass) |
|---|---|---|
| **Load balancing** | A balancer spreads requests across several instances and drops a failing one | Caddy spreads traffic over two or more `api` and `website` instances and checks `/health` every few seconds |
| **Sessions in the database** | Any instance can serve any request, because the session is a row, not process memory | A deploy or a failed instance never signs anyone out (D13) |
| **Horizontal scaling** | Add instances instead of a bigger server | `api`, `worker` and `website` are separate containers, each scaled on its own |
| **A portal as its own process** | Run one portal from the same codebase as a separate process | Later, the admin API can run alone and be reachable only from the office or a VPN, with no rewrite |
| **Jobs that run once** | A job runs once no matter how many instances exist | All jobs go through pg-boss, never `setInterval` inside each instance, or payment reminders go out several times |
| **Live messages across instances** | WebSockets on several instances need a shared publish channel | Postgres `LISTEN/NOTIFY` first, Redis later |

> **Project decision (D13):** the server keeps no session state in memory. A session is a row in PostgreSQL, read by primary key on each request, and a scheduled job deletes expired rows. Consequences:
> - The load balancer needs **no sticky sessions**: any instance serves any request.
> - A deploy or a failed instance **signs nobody out**, including a traveller part-way through a booking.
> - Uploaded files are stored in S3/R2 so every instance can serve them.

### 3.2 Availability and reliability

| Property | What it is | Example (TourPass) |
|---|---|---|
| **High availability** | No single point whose failure stops everything | At least two instances of each service, and a database standby |
| **Health checks** | An endpoint that says whether the service is healthy | `/health` checks the database and storage and returns the version |
| **Auto restart** | A failed service restarts on its own | `restart: unless-stopped` in Docker; the balancer takes it out meanwhile |
| **Graceful shutdown** | On stop, the service finishes in-flight requests | A booking or payment webhook is never cut off during a deploy |
| **Zero-downtime deploy** | Releasing without taking the site down | Rolling deploy: start the new instance → check `/health` → stop the old one |

### 3.3 Resilience

| Pattern | What it is | Example (TourPass) |
|---|---|---|
| **Timeouts** | A maximum wait for any external system | If Paymob does not answer within 10 seconds, show a clear message instead of a hanging page |
| **Retries + exponential backoff** | Retry with growing gaps | Emails and webhooks retry after 1, 5, then 30 minutes |
| **Dead-letter queue** | A place for jobs that failed every attempt | Staff see them; nothing fails silently |
| **Circuit breaker** | After repeated failures, stop trying for a while | If Claude is down, the AI chat button is hidden for a while |
| **Bulkhead** | Isolate parts so a slow one cannot starve the rest | AI requests get their own concurrency limit, separate from booking |
| **Graceful degradation** | A secondary feature failing does not stop the core one | Analytics or chat failing never blocks booking and payment |

### 3.4 Performance

| Property | Example (TourPass) |
|---|---|
| **CDN** | Images and static files served from the point nearest the visitor |
| **Layered caching** | (1) CDN for images, (2) Next.js ISR for programme pages, (3) in-memory cache for settings and exchange rates. **Invalidate** on publish through `api/revalidate` |
| **Pagination** | Every list is paged |
| **No N+1 queries** | Never load a list and then query each item on its own |
| **Images** | Several sizes, WebP, lazy loading |
| **Compression and HTTP/2** | Enabled by Caddy |
| **Core Web Vitals** | Load speed and layout stability for better Google ranking |
| **Load testing** | k6 load tests before peak season (for Egyptian tourism: October to April) |

### 3.5 Protection against load and abuse

| Property | Example (TourPass) |
|---|---|
| **Rate limiting** | Per-IP and per-user limits on sign-in, OTP, booking and AI. **Where each is counted is `D19`, decided 2026-12-16:** per address in a PostgreSQL table, because Cloudflare sees the IP and the address is in the request body; per IP at Cloudflare, with `@nestjs/throttler` as the layer that works in development and CI where Cloudflare is not in front of anything. Sign-in is five failures in fifteen minutes, locked fifteen, cleared on success, `429` with `Retry-After` |
| **The visitor's real address** | Caddy trusts Cloudflare's published ranges and only then writes `X-Forwarded-For`; the API trusts exactly one hop (`TRUST_PROXY_HOPS=1`). Both halves are needed: Express reports the socket unless told otherwise, so without this every session row records the proxy and a per-IP limit treats the whole internet as one address — five failures by anyone locking out everyone (`TP-85`) |
| **Who may call the API from a browser** | `ALLOWED_ORIGINS`, a list, empty by default. The three dashboards are separate hosts, so every call they make carries a cookie cross-origin; `origin: true` with credentials would let any site act as a signed-in customer, so an unset value means same-origin only rather than everyone (`TP-85`). The **website** is on the list too, since `TP-40`: its pages render on the server, but the contact form posts from the browser, and an origin left off is a form that fails only in a browser |
| **WAF and DDoS protection** | Cloudflare in front of everything |
| **Budget for paid services** | Daily AI usage limits per visitor and for the whole platform |
| **Backpressure** | Slow sending down when the queue fills, e.g. WhatsApp campaigns |

### 3.6 Observability

| Pillar | Tool | What we watch |
|---|---|---|
| **Logs** | Central JSON logs with a request id, no passwords or card data | Follow one request across every service |
| **Metrics** | Prometheus + Grafana or a hosted service | Rate, errors, duration (RED), and business signals: bookings per hour, payment failure rate, queue length |
| **Tracing** | OpenTelemetry | Where time goes in a slow request |
| **Errors** | Sentry | Every error with its context |
| **Uptime and alerts** | External monitor and alerts | Staff are paged when the site is down or payment failures rise |
| **SLOs** | Written targets | e.g. 99.9% availability, booking API p95 under 500 ms |

### 3.7 Deployability and operations

| Property | Example (TourPass) |
|---|---|
| **Config in environment variables** | `env.schema.ts` validates them at startup; the app refuses to start if one is missing |
| **Environment parity** | local, staging and production use the same Docker images and settings. Staging and production differ by their `.env` file and nothing else: one `compose.prod.yml` and one `Caddyfile`, with `SITE_DOMAIN` deciding the hostnames |
| **Immutable images** | The same image moves from staging to production without a rebuild. **Six images, not five** — `api-migrate` is the same Dockerfile at its `migrate` target, because `prisma` is a devDependency and the runtime image cannot migrate anything; the two also run as different database users on purpose (`D16`) |
| **Deploy order** | Pull, **migrate, then replace the containers** (`D16`). A migration beside the old code has the old code reading a schema it was not written for; after it, the new code reads a schema that is not there yet |
| **Rollback** | Back to the previous release with one command: `infra/scripts/rollback.sh`, which `deploy.sh` calls by itself when the health check fails. **It rolls back the code and not the database:** `prisma migrate deploy` only goes forward and there are no down migrations, so every migration is written so the previous release can still run against it — add a column before using it, stop reading one before dropping it, never both in one release |
| **Feature flags** | Turn a feature on for some users, or off at once, without a deploy |
| **Runbooks** | Written steps for deploy, restore and incidents in `docs/runbooks/` |

### From day one vs later

**From day one (cheap, and it makes scaling easy later):**
1. Health checks and graceful shutdown.
2. Timeouts and retries on every external system.
3. Database indexes and pagination.
4. CDN and caching.
5. Logs, Sentry and uptime monitoring.
6. Backups with a tested restore.
7. Idempotency and row locks where it matters.
8. Rate limiting.
9. Config in environment variables.
10. Scheduled jobs in a queue (pg-boss).

**Later, only when needed:** Kubernetes, microservices, Redis, read replicas, multiple regions, Elasticsearch.

---

## 4. Database properties

### 4.1 Integrity

| Property | What it is | Example (TourPass) |
|---|---|---|
| **ACID transactions** | Several operations succeed together or fail together | Holding seats and creating the booking in one transaction |
| **Primary and foreign keys** | Every row has an id; relations are enforced | A booking cannot point to a deleted programme |
| **Unique constraints** | A value that must not repeat | Booking `ref`, voucher code, `(programme_id, start_date)` for a departure, `(booking_id, kind)` for a reminder, `provider_event_id` for payment events |
| **Check constraints** | A rule on a value | `seats_sold <= seats`, rating between 1 and 5, amounts ≥ 0 |
| **NOT NULL** | Required fields are required in the database itself, not only in code | |
| **Correct data types** | Never a type that is "close enough" | Money as `integer` minor units plus a currency column (never `float`), moments as `timestamptz`, trip dates as `date`, ids as `uuid`, statuses as `enum` |
| **Normalization** | Each fact lives in one place (3NF) | City is a table; programmes reference it |
| **Deliberate denormalization** | Copy data on purpose, only for a clear reason | Price and policy snapshot inside the booking; reports in read models |

### 4.2 Concurrency

| Property | What it is | Example (TourPass) |
|---|---|---|
| **Isolation level** | How far transactions are isolated from each other | Postgres default (Read Committed) plus explicit locks where needed |
| **Pessimistic locking** | Lock the row while changing it | `SELECT … FOR UPDATE` on the departure so the last seat is never sold twice |
| **Optimistic locking** | A `version` column; the update fails if the row changed | Two staff edit the same programme: the second gets `409 VERSION_CONFLICT` |
| **Idempotency keys** | A table that stores the result of a request by its key | Pressing "Pay" twice runs once |
| **Short transactions** | Never call an external system inside a transaction | Save the booking, commit, then call Paymob |
| **Deadlock avoidance** | Always lock rows in the same order | |

### 4.3 Performance

| Property | What it is | Example (TourPass) |
|---|---|---|
| **Indexes** | On columns used to filter, sort, join, and on foreign keys | `bookings(departure_id, status)`, `programmes(slug)`, `payments(provider_ref)` |
| **Composite and partial indexes** | An index on several columns, or on a subset of rows | `waitlist(departure_id) WHERE status = 'waiting'` |
| **GIN indexes** | Search inside `jsonb` and text | Searching translated programme titles |
| **No over-indexing** | Every index slows down writes | Add an index after seeing a real slow query |
| **Query analysis** | `EXPLAIN ANALYZE` and `pg_stat_statements` | Review the 10 slowest queries every week |
| **Connection pooling** | A small set of connections reused | PgBouncer once there is more than one API instance |
| **Keyset pagination** | Next page after the last id, instead of a large `OFFSET` | Audit log and site visits |
| **Partitioning** | Split huge tables by month | `visits`, `audit_log`, `payment_events` |
| **Materialized views** | Precomputed report results refreshed by a job | Sales and profitability reports |
| **Full-text search** | Text search inside Postgres | `tsvector` and `pg_trgm` for English and Arabic search, before considering Elasticsearch |
| **Maintenance** | `autovacuum`, `ANALYZE`, bloat monitoring | |

### 4.4 Availability and recovery

| Property | What it is | Example (TourPass) |
|---|---|---|
| **Replication** | A synchronized copy of the database | primary → standby for availability; a read replica for reports later |
| **Automatic failover** | Switch to the standby when the primary fails | Managed Postgres service |
| **Backups** | Daily full backup + WAL archiving | Off-site and encrypted |
| **Point-in-time recovery** | Restore to an exact moment | One minute before an accidental delete |
| **RPO and RTO** | Maximum data you may lose, and maximum time to recover | e.g. RPO = 15 minutes, RTO = 1 hour |
| **Restore drills** | Actually restore the backup every month on a test server | A backup that was never restored cannot be trusted |

### 4.5 Migrations

| Property | Example (TourPass) |
|---|---|
| **Numbered and in git** | `prisma/migrations/<timestamp>_<name>/migration.sql` |
| **Never edit an applied migration** | Any fix is a new migration |
| **Backward compatible** | Expand → migrate → contract: add the new column, move the data, drop the old one in a later release |
| **Indexes without locking the table** | `CREATE INDEX CONCURRENTLY` on large tables |
| **Tested in CI** | Applied to an empty database and to a copy of staging |
| **The queue is part of the schema** | `pnpm db:deploy` is `prisma migrate deploy` **and** `scripts/deploy-queues.mts`: pg-boss's own schema and every queue, as the same owner, in the same step. The API and the worker run with `migrate: false` and refuse to start until it has run (`D46`) |

### 4.6 Security and privacy

| Property | Example (TourPass) |
|---|---|
| **Least privilege** | One user for the app (read/write data only), one for migrations (schema changes), one read-only user for reports. The app's user also needs `USAGE` and row access on the `pgboss` schema, which is four more lines of SQL in `infra/README.md` §6 (`D46`) |
| **Encryption in transit** | TLS between the app and the database |
| **Encryption at rest** | Disk encryption, plus app-level encryption of sensitive columns: passport numbers and agent payout details |
| **No secrets in tables** | Payment and AI keys live in environment variables only |
| **No real data outside production** | Staging uses anonymized data; never real passports |
| **Retention and deletion** | A retention period for each kind of data, and deletion or anonymization of personal data on request (Egypt's Personal Data Protection Law No. 151 of 2020) |
| **Audit trail** | Who changed what and when, in `audit_log` |

### 4.7 Design and organization

| Property | Example (TourPass) |
|---|---|
| **Each module owns its tables** | One schema file per module, e.g. `prisma/schema/booking.prisma`; later possibly separate Postgres schemas such as `booking.bookings` |
| **Consistent naming** | Tables and columns in `snake_case` in the database; Prisma maps them to `camelCase` in code |
| **Standard columns** | `id`, `created_at`, `updated_at` on every table; `version` where several people edit |
| **Careful soft delete** | `deleted_at` for business records only, with a partial unique index `WHERE deleted_at IS NULL`; personal data is truly deleted on request |
| **Ledger pattern** | Points, wallet and payments: every movement is a new row; balances are never updated in place |
| **Time** | Store and compute in UTC (`timestamptz`); Cairo time is applied only when rendering, never when deciding. Trip dates stay `date`, so a departure on 12 March is 12 March everywhere. Every rule measured in hours — cut-off, hold, reminder, free-cancellation window — carries a test across both Egyptian daylight-saving transitions (D12) |
| **Money** | Amount + currency + the exchange rate used at the time |
| **Translated text** | A `jsonb` column shaped `{ en, ar, … }` |
| **Events with the data** | Events are published in the same transaction (pg-boss lives in Postgres), so no event is lost and none is sent for unsaved work |
| **Seed data** | Reference data (cities, roles) kept separate from demo data |

### 4.8 What we monitor in the database
Connections, slow queries, locks and deadlocks, replication lag, disk usage, cache hit ratio, bloat, and backup success.

---

## 5. Versioning

| Kind | How | Why |
|---|---|---|
| **Code releases** | SemVer (`1.4.2`), a git tag per release, CHANGELOG from Conventional Commits (`feat:`, `fix:`) via release-please | Know what is in production; roll back to a previous release |
| **API** | In the URL: `/api/v1/…` | A breaking change goes to `v2` while `v1` keeps working for a while; vital once mobile apps exist |
| **Database** | Numbered migrations (section 4.5) | Every environment has the same shape |
| **Content** | A full snapshot on every publish (`ProgrammeRevision`) | Restore an earlier version of a programme |
| **Snapshot at transaction time** | The booking stores price and policy as they were | Changing the price tomorrow does not change existing bookings |
| **No overwriting others' edits** | `version` column (section 4.2) | One staff member never wipes out a colleague's edit |

Extras: Docker images are tagged with the version and git sha, `/health` returns the version, and mobile apps ask the API for the minimum supported version.

---

## 6. Project structure template

### 6.1 Overall shape
The frontend and backend are separate projects inside one repository. Each has its own `package.json`, lockfile and `packages/shared`.

The code is organized on two axes:
- **Portals:** one per audience (`website`, `client-dashboard`, `agent-dashboard`, `admin-dashboard`). A portal owns everything a user of that audience touches: its routes, its sign-in and its screens. The backend portal holds only the HTTP layer; the frontend app with the same name holds the UI. Both list the same **features**.
- **Domain modules:** one per business area (`catalog`, `booking`, `pricing`, `payments` …), in the backend only. They hold the business rules and own the tables. Every portal uses them, so a rule such as cancellation or seat locking is written once.

The only link between frontend and backend is one OpenAPI contract per portal in `backend/apps/api/openapi/`.

```
<project>/
├─ backend/                              ← standalone workspace
│  ├─ package.json  pnpm-workspace.yaml  pnpm-lock.yaml  turbo.json  .env.example
│  ├─ apps/
│  │  └─ api/                            ← NestJS: API and worker from the same code
│  │     ├─ openapi/<portal>.json        ← one contract per portal (generated, committed)
│  │     ├─ prisma/
│  │     │  ├─ schema/<module>.prisma
│  │     │  ├─ migrations/
│  │     │  └─ seed/
│  │     ├─ scripts/
│  │     ├─ src/
│  │     │  ├─ main.ts  worker.ts  app.module.ts  worker.module.ts
│  │     │  ├─ portals/<portal>/<feature>/   ← HTTP only: controllers, DTOs, guards
│  │     │  ├─ modules/<module>/             ← business rules and tables
│  │     │  └─ platform/                     ← NestJS plumbing: config, database, events,
│  │     │                                      jobs, http, auth, storage, mail, logger, health
│  │     └─ test/
│  └─ packages/
│     ├─ shared/                         ← money, time, errors, events, crypto, i18n (no NestJS, no DB)
│     └─ config/
│
├─ frontend/                             ← standalone workspace
│  ├─ package.json  pnpm-workspace.yaml  pnpm-lock.yaml  turbo.json
│  ├─ apps/
│  │  └─ <portal>/                       ← one app per portal, same name as the backend portal
│  │     └─ src/
│  │        ├─ app/ or router.tsx        ← routes only (app/ in Next.js, router.tsx in Vite)
│  │        ├─ core/                     ← layout, providers, API client, i18n
│  │        └─ features/<feature>/       ← same feature names as the backend portal
│  └─ packages/
│     ├─ api-client/                     ← one generated client per portal
│     ├─ shared/                         ← format, i18n, hooks, utils, types
│     ├─ ui/
│     └─ config/
│
├─ infra/  docs/  .github/workflows/
└─ package.json  commitlint.config.cjs  release-please-config.json  CHANGELOG.md
```

**One request through the layers** (a manager cancels a booking):
```
admin-dashboard app → POST /api/v1/admin/bookings/:ref/cancel
  → portals/admin-dashboard/bookings/booking-actions.controller.ts   (guard: bookings at Full)
    → modules/booking (index.ts) → cancel-booking.command.ts → cancellation-policy.ts
      → modules/payments (index.ts) → refund-payment.command.ts

The client dashboard's "Cancel trip" calls the same command from
portals/client-dashboard/trips/cancellation.controller.ts.
```

### 6.2 Backend templates

**Portal**
```
backend/apps/api/src/portals/<portal>/
├─ <portal>.module.ts                    ← imports the domain modules this portal uses
├─ <audience>-session.guard.ts           ← who may enter (none for website, which is public)
└─ <feature>/
   ├─ <feature>.controller.ts            ← /api/v1/<portal-prefix>/<feature>/…
   ├─ <feature>.presenter.ts             ← optional: shapes module results for this audience
   └─ dto/
      ├─ <action>.dto.ts                 ← request bodies
      ├─ <name>.query.dto.ts             ← query strings (filters, paging)
      └─ <name>.response.dto.ts          ← responses
```

**Domain module**
```
backend/apps/api/src/modules/<module>/
├─ <module>.module.ts                    ← binds the ports to other modules' services
├─ index.ts                              ← the only public API
├─ permissions.ts                        ← this module's permissions (e.g. bookings.refund)
├─ listeners.ts                          ← events it reacts to
├─ domain/                               ← pure rules: no NestJS, no database
│  ├─ <entity>.ts
│  └─ <entity>.spec.ts
├─ application/
│  ├─ ports.ts                           ← what it needs from outside
│  ├─ commands/<action>.command.ts       ← operations that change data
│  └─ queries/<name>.query.ts            ← read-only operations
├─ infrastructure/
│  ├─ prisma-<entity>.repository.ts
│  └─ <provider>.client.ts               ← connection to an external system
└─ jobs/<name>.job.ts                    ← scheduled or background jobs
```

| Portal | Route prefix | Sign-in | Frontend app | Host |
|---|---|---|---|---|
| `website` | `/api/v1/website` | None (rate-limited) | `frontend/apps/website` (Next.js) | tourpass.com |
| `client-dashboard` | `/api/v1/client` | Customer session (email link or OTP) | `frontend/apps/dashboards` → `src/portals/client` (Vite PWA) | app.tourpass.com |
| `agent-dashboard` | `/api/v1/agent` | Agent session + 2FA | `frontend/apps/dashboards` → `src/portals/agent` (Vite) | partners.tourpass.com |
| `admin-dashboard` | `/api/v1/admin` | Staff session + 2FA + a permission per route | `frontend/apps/dashboards` → `src/portals/admin` (Vite + Refine) | admin.tourpass.com |
| `webhooks` | `/api/v1/webhooks` | Provider signature (HMAC) | None | api.tourpass.com |

### 6.3 Frontend templates
```
frontend/apps/dashboards/src/portals/<portal>/features/<feature>/   (website: apps/website/src/features/<feature>/)
├─ index.ts                              ← the only public API
├─ api.ts                                ← calls through this portal's generated client
├─ schemas.ts                            ← UX-only validation (from the generated zod)
├─ hooks/use-<x>.ts
├─ pages/<x>-page.tsx                    ← admin-dashboard: <x>-list / -show / -edit / -create
├─ components/<x>.tsx
└─ resources.ts                          ← admin-dashboard only: menu placement and permission
```
- **website** (Next.js): `src/app/` holds thin routes; each `page.tsx` renders one page from a feature.
- **client-dashboard** and **agent-dashboard** (Vite): `src/router.tsx` maps each route to a feature page.
- **admin-dashboard** (Vite + Refine): `src/resources.ts` collects every feature's `resources.ts` into the menu.

### 6.4 Rules
1. **Portals hold HTTP only:** controllers, DTOs, guards and presenters. No Prisma and no business rules.
2. **Portals and modules use a module only through its `index.ts`.** Enforced by `dependency-cruiser` in the backend and ESLint in the frontend; CI fails on a violation.
3. **Each domain module owns its tables.** All modules share one database, but no module writes to another module's tables.
4. **A rule lives in exactly one module.** When two portals need the same action (a customer cancels, a manager cancels), both call the same command.
5. **Direct calls** when the answer is needed now (booking asks pricing for a quote). **Events** for reactions (after payment, the invoice is issued and the email is sent).
6. **No circular dependencies:** if module A calls B, B publishes an event instead of calling A. Modules never import portals.
7. **`domain/` uses no framework**, so business rules are tested alone and fast.
8. **`platform/`, `core/` and both `packages/shared` hold no business logic.**
9. **The frontend never decides money, permissions or status.** The backend always calculates and checks.
10. **One OpenAPI contract per portal.** Each frontend app imports only its own portal's client, so the website cannot even see admin endpoints.
11. **Same names on both sides:** `portals/<portal>/<feature>/` in the backend matches `apps/<portal>/src/features/<feature>/` in the frontend.
12. **A feature uses another feature only through its `index.ts`, and never across apps.** A link to another app (e.g. "Book" in the client dashboard opens the website booking page) is a plain URL.

**Reading the contract.** Three ways, all of the same documents:

| | |
|---|---|
| In a browser | `/api/docs/<portal>`, one Swagger UI page per portal, with the raw document at `/api/docs/<portal>/json`. **Not served in production** — the admin document is a map of the whole back office |
| In the repository | `backend/apps/api/openapi/<portal>.json`, generated by `pnpm openapi:generate` and committed, which is what `contract-check` compares against |
| In an API client or an assistant | Import the document by URL (with scheduled import, so it follows the code) or from the committed file. `.mcp.json` registers the Apidog MCP server over the website file, which gives an assistant three read-only tools and no way to change anything |

The documents carry a **relative** `servers` URL (`/api/v1/<portal>`), so a client that sends requests needs its own base URL — `http://localhost:4000` in development.

Each operation carries its parameters, its request body, whichever `2xx` it answers with as a named schema plus an example, and the failures it can return: `422` and `500` everywhere, and `401`, `404` or `409` where each can happen, every one of them a `ProblemDetails`. All of it is generated from the zod schemas that validate the request — `ApiQueriesFrom` for a query, `ApiParamFrom` for a path parameter, `ApiBodyFrom` for a body — so nothing can be added to an endpoint and left out of its contract; a parameter with no `.describe()`, a request body with no schema and a success with no shape each fail `openapi.contract.spec.ts`.

**Every failure answers the same body, and there is one shape for naming an input** (`D51`). A `ProblemDetails` carries `code`, `status`, `title`, `requestId` and `details`; `details` is an open bag of safe extra facts — the seats left, `retryAfterSeconds`, a fresh quote id — with exactly one reserved key:

```json
{
  "code": "VALIDATION_FAILED",
  "status": 422,
  "title": "The request did not match what this endpoint accepts.",
  "requestId": "062d8789-…",
  "details": { "fields": [{ "path": "lead.email", "reason": "invalid_format", "message": "Invalid email address" }] }
}
```

`details.fields` is **always a list** and is the only place a field is named — a conflict about one field is a list of one, so `EMAIL_TAKEN` and a validation failure read the same way. `path` is a dotted path into the request body, so a form finds its control; `reason` is a stable name to branch on; `message` is English for the developer, never for a traveller. `FieldProblem` is a named model in all four contracts, so a generated client gets `fields?: FieldProblem[]`. Six shapes had grown before `TP-454`, including a bare `details.field: "email"`; `field-problem-shape.spec.ts` reads the source and fails if one of them comes back.

**An API client caches the document, and a stale cache looks exactly like a correct answer.** The Apidog MCP server kept a copy from before the paths were corrected and went on serving `/website/programmes` while the file on disk said `/programmes` — the mistake is invisible, because what comes back is a valid contract, just not this one. Its `refresh_project_oas_*` tool clears it. **After `pnpm openapi:generate` changes a contract, refresh the client that reads it**, and check a path you know changed rather than that an answer arrived.

### 6.5 Naming conventions

| What | Convention | Example |
|---|---|---|
| Folders and files | kebab-case | `client-dashboard/`, `booking-actions.controller.ts` |
| Portals | `website`, `<audience>-dashboard`, `webhooks` | `agent-dashboard` |
| Features and modules | kebab-case nouns; plural for collections | `bookings`, `deals-vouchers`, `trip-builder` |
| File role suffix | `.module` `.controller` `.guard` `.decorator` `.presenter` `.gateway` `.dto` `.command` `.query` `.repository` `.client` `.job` `.events` | `cancel-booking.command.ts` |
| Tests | `.spec.ts` next to the file; `.int-spec.ts` (integration); `.e2e-spec.ts` (backend end-to-end); `tests/e2e/<flow>.spec.ts` (frontend) | `cancellation-policy.spec.ts` |
| Classes | PascalCase + role suffix | `AdminBookingsController`, `CancelBookingCommand`, `PrismaBookingRepository`, `CreateBookingDto` |
| Domain events | PascalCase, past tense | `BookingConfirmed`, `PaymentRefunded` |
| Functions and variables | camelCase; booleans start with `is`, `has` or `can` | `holdSeats()`, `isGuaranteed` |
| Constants | UPPER_SNAKE | `MAX_PAX` |
| React components | PascalCase in a kebab-case file | `BookingWizard` in `booking-wizard.tsx` |
| Hooks | `use` + PascalCase in `use-<name>.ts` | `useQuote` in `use-quote.ts` |
| Frontend pages | `<name>-page.tsx`; admin: `<name>-list.tsx`, `-show.tsx`, `-edit.tsx`, `-create.tsx` | `trip-cancel-page.tsx`, `bookings-list.tsx` |
| API routes | `/api/v1/<portal-prefix>/<feature>`; plural kebab-case nouns; actions as sub-resources | `POST /api/v1/client/trips/:ref/cancel` |
| JSON fields | camelCase | `balanceDueOn` |
| Database | Tables snake_case plural, columns snake_case; Prisma models PascalCase singular with `@@map` | `booking_travellers` ↔ `BookingTraveller` |
| Permissions | `<section>.<action>` | `bookings.refund` |
| Error codes | UPPER_SNAKE | `DEPARTURE_FULL` |
| Environment variables | UPPER_SNAKE with a provider prefix | `PAYMOB_HMAC_SECRET` |
| Git | Branches `feat/<KEY>-<topic>` and `fix/<KEY>-<topic>` with the Jira issue key; Conventional Commits with the portal or module as scope and the key at the end (see docs/SDLC.md §7) | `feat/TP-123-payout-batches`, `feat(admin-dashboard): add payout batches (TP-123)` |

---

## 7. Appendix: TourPass full structure

A complete instance of the template: 4 portals with 61 features (plus webhooks), 23 domain modules and 4 frontend apps, **2,208 files** in total.

- `x.ts +spec` means two files: `x.ts` and `x.spec.ts`.
- `← feature: Page` next to `app/` files names the feature and the page the route renders.

```text
tourpass/
├─ backend/                                                    # Standalone project: a workspace with its own package.json and lockfile
│  ├─ package.json                                             # scripts: dev, build, test, db:migrate, db:seed
│  ├─ pnpm-workspace.yaml                                      # apps/* and packages/*
│  ├─ pnpm-lock.yaml
│  ├─ turbo.json
│  ├─ .env.example                                             # Variable names only, no secret values
│  ├─ README.md
│  ├─ apps/
│  │  └─ api/                                                  # NestJS: the API and the worker from the same code
│  │     ├─ package.json
│  │     ├─ nest-cli.json
│  │     ├─ tsconfig.json
│  │     ├─ tsconfig.build.json
│  │     ├─ tsconfig.tools.json                                # Typechecks what src/ does not ship: scripts/ and test/
│  │     ├─ prisma.config.ts
│  │     ├─ eslint.config.mjs
│  │     ├─ .dependency-cruiser.cjs                            # Portals and modules import modules only through index.ts; portals never import Prisma
│  │     ├─ vitest.config.mts                                  # unit tests
│  │     ├─ vitest.integration.config.mts                      # Integration tests on a real Postgres: the app on a real port, run by pnpm test:int
│  │     ├─ openapi/
│  │     │  ├─ website.json                                    # Contract for the website app; generated from code and committed to git
│  │     │  ├─ client.json                                     # Contract for the client dashboard
│  │     │  ├─ agent.json                                      # Contract for the agent dashboard
│  │     │  └─ admin.json                                      # Contract for the admin dashboard
│  │     ├─ scripts/
│  │     │  ├─ generate-openapi.mts                            # Writes one contract per portal into openapi/; .mts so Node runs it from source (D29)
│  │     │  ├─ generate-golden-quotes.mts                      # Asks the prototype for every price in test/golden/ (D17); never calculates one itself
│  │     │  ├─ golden/
│  │     │  │  ├─ prototype.mts                                # Loads design/tp-store.js in Node behind a small fake browser, so its own pxQuote answers
│  │     │  │  └─ cases.mts                                    # The programmes and traveller mixes to ask about; the seed configures no pricing rule, so these do
│  │     │  ├─ deploy-queues.mts                               # Installs pg-boss's schema and creates every queue, as the schema owner (D16, D46)
│  │     │  └─ create-owner.ts                                 # First owner account, no default passwords
│  │     ├─ prisma/
│  │     │  ├─ schema/                                         # One schema file per module
│  │     │  │  ├─ _base.prisma                                 # generator and datasource
│  │     │  │  ├─ catalog.prisma
│  │     │  │  ├─ availability.prisma
│  │     │  │  ├─ pricing.prisma
│  │     │  │  ├─ promotions.prisma
│  │     │  │  ├─ booking.prisma
│  │     │  │  ├─ payments.prisma
│  │     │  │  ├─ invoicing.prisma
│  │     │  │  ├─ customers.prisma
│  │     │  │  ├─ reviews.prisma
│  │     │  │  ├─ agents.prisma
│  │     │  │  ├─ loyalty.prisma
│  │     │  │  ├─ messaging.prisma
│  │     │  │  ├─ ai.prisma
│  │     │  │  ├─ notifications.prisma
│  │     │  │  ├─ whatsapp.prisma
│  │     │  │  ├─ marketing.prisma
│  │     │  │  ├─ analytics.prisma
│  │     │  │  ├─ reporting.prisma
│  │     │  │  ├─ iam.prisma
│  │     │  │  ├─ audit.prisma
│  │     │  │  ├─ settings.prisma
│  │     │  │  ├─ cms.prisma
│  │     │  │  ├─ media.prisma
│  │     │  │  └─ platform.prisma                              # IdempotencyKey
│  │     │  ├─ migrations/                                     # Database versioning
│  │     │  │  ├─ migration_lock.toml
│  │     │  │  └─ 20261206000401_init/                         # The 55 MVP tables; later versions add their own migrations
│  │     │  │     └─ migration.sql
│  │     │  └─ seed/                                           # A command, not part of the API: ES modules where the app is CommonJS
│  │     │     ├─ seed.mts                                     # Reads seed/*.json from the repo root and writes them through Prisma
│  │     │     ├─ mapping.mts                                  # The prototype vocabulary translated to the schema enums, one fold per comment
│  │     │     ├─ duration.mts                                 # "8 hours" is one day, not eight — the unit the first seed ignored (TP-33)
│  │     │     ├─ photos.mts                                   # Which photograph belongs to which city and place, copied from the prototype, plus the alt text in both languages (TP-452)
│  │     │     ├─ content-copy.mts                             # The six written pages' words, out of design/tour-strings.js, as [key, en, ar]. Owned here the way photos.mts owns the photo maps: tour-strings.js is a browser module and cannot be imported, and the admin edits the rows rather than the file. +spec reads the prototype as text and fails when one of these strings is no longer in it (TP-38)
│  │     │     ├─ content-copy.spec.mts                        # Reads design/tour-strings.js as text and asserts every ported string is still in it, that the four legal pages carry no copy, and that each page with copy has a kicker and a title (TP-38)
│  │     │     ├─ photos.spec.mts                              # Reads design/tour-photos.js and asserts our copy of its two maps still equals it
│  │     │     ├─ jpeg-size.mts                                # How wide and how tall, read from the file: a hand-typed size is a layout jump nobody sees coming (TP-452)
│  │     │     ├─ jpeg-size.spec.mts
│  │     │     ├─ duration.spec.mts
│  │     │     ├─ prototype.mts                                # The shape of the two JSON files, as they actually are
│  │     │     ├─ tsconfig.json                                # The script is ESM and imports .ts by name; the app cannot share this
│  │     │     ├─ merge-programmes.ts                          # Merges catalog, meta and extra into one programme
│  │     │     ├─ map-catalog.ts
│  │     │     └─ map-demo-db.ts
│  │     ├─ src/
│  │     │  ├─ generated/                                      # `pnpm db:generate` writes the Prisma client here; never committed, never edited
│  │     │  ├─ main.ts                                         # Starts the API on /api/v1
│  │     │  ├─ worker.ts                                       # Starts the background jobs with the same modules, without an HTTP server
│  │     │  ├─ app.module.ts
│  │     │  ├─ app.module.spec.ts                              # The graph resolves: an injected class written as `import type` breaks DI and passes every other check (TP-35)
│  │     │  ├─ app.setup.ts                                    # The prefix and the error shape, from one place, so an integration test boots the app main.ts boots (TP-319)
│  │     │  ├─ worker.module.ts
│  │     │  ├─ worker.module.spec.ts                           # Every sweep queues.ts declares has a handler in this graph: one that does not is a table nobody empties (TP-92)
│  │     │  ├─ platform/                                       # NestJS technical plumbing, no business logic
│  │     │  │  ├─ config/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ config.module.ts
│  │     │  │  │  ├─ env.schema.ts +spec                       # Validates environment variables at startup; the process stops if one is missing. Its spec also asserts that a blank line in .env.example means the same as no line at all (TP-93)
│  │     │  │  │  ├─ env-list.spec.ts                          # Reads env.schema.ts against turbo.json: turbo hands a task only the variables its env list names, so a setting the schema knows and the list does not never reaches the process (TP-458)
│  │     │  │  │  ├─ allowed-origins.spec.ts                   # Reads both compose files and .env.example: every app that calls the API from a browser is in ALLOWED_ORIGINS, or a browser alone refuses the answer while every test and curl passes (TP-40)
│  │     │  │  │  └─ config.service.ts                         # The only reader of process.env in the codebase
│  │     │  │  ├─ database/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ database.module.ts
│  │     │  │  │  ├─ translated-column.spec.ts                 # Reads the source: nobody writes a second reader for a jsonb { en, ar } column, after four had grown and two disagreed (TP-49)
│  │     │  │  │  ├─ prisma.service.ts
│  │     │  │  │  ├─ transaction.ts                            # One transaction across several modules
│  │     │  │  │  ├─ prisma-errors.ts                          # The one reader of a Prisma error: is this a unique-index violation, and which index was it. Eight copies had grown across five modules and platform/idempotency, each written by somebody looking at the error in front of them, and Prisma 7 reports the shape through a driver adapter rather than through meta.target (TP-57)
│  │     │  │  │  └─ version-conflict.ts                       # The refusal a stale save earns, for whichever table carries a version. It was written inside update-programme.command.ts first; departures is the second table with one, and a copy of it there would be two sentences for one event (TP-57)
│  │     │  │  ├─ events/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ events.module.ts
│  │     │  │  │  ├─ event-bus.ts +spec                        # Publishes events inside the same transaction through pg-boss; takes one it cannot be called without (D2)
│  │     │  │  │  └─ on-event.decorator.ts                     # @OnEvent('BookingConfirmed'): @Job on the event's queue, typed so a misspelling does not compile
│  │     │  │  ├─ jobs/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ jobs.module.ts                            # JobsModule enqueues; JobConsumerModule provides the runner and only the worker imports it (D46)
│  │     │  │  │  ├─ pg-boss.service.ts +spec                  # Runs with migrate: false and creates no queue: both are the deploy step's (D16)
│  │     │  │  │  ├─ job-runner.ts +spec                       # Finds every @Job in the worker's graph and subscribes it; refuses an undeclared queue
│  │     │  │  │  ├─ job.decorator.ts +spec                    # @Job('name', { cron }); the cron is UTC (D12)
│  │     │  │  │  └─ queues.ts +spec                           # Every queue the product has, and what a job does when it fails (D46)
│  │     │  │  ├─ http/
│  │     │  │  │  ├─ versioning.ts                             # /api/v1
│  │     │  │  │  ├─ problem-details.filter.ts                 # Turns a DomainError into one standard error response
│  │     │  │  │  ├─ zod-validation.pipe.ts +spec              # It also names a single parameter: for a bare-string schema zod's path is empty, so the name comes from Nest's ArgumentMetadata (TP-49, D51)
│  │     │  │  │  ├─ request-bytes.ts                          # Reads a raw request body up to a limit and stops one byte past it, so an over-long upload is refused by name instead of being read into memory whole (TP-56)
│  │     │  │  │  ├─ translated.schema.ts                      # Text in both languages: the one shape every title and name takes. Here and not in a portal, because two portals answer with it and one model id means one definition (TP-49)
│  │     │  │  │  ├─ field-problem-shape.spec.ts               # Reads the source: nobody brings back a second shape for which input was wrong (TP-454, D51)
│  │     │  │  │  ├─ zod-openapi.ts +spec                      # The contract, written from the schemas the request is checked against
│  │     │  │  │  ├─ pagination.decorator.ts
│  │     │  │  │  ├─ rate-limit.module.ts                      # One named throttler for the per-IP layer; in production that layer is Cloudflare (D19)
│  │     │  │  │  ├─ ip-rate-limit.guard.ts                    # Refuses in this API's own words, so a 429 is a ProblemDetails like every other refusal (TP-93)
│  │     │  │  │  ├─ request-id.middleware.ts
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ cors.ts                                   # Accepts the frontend domains only
│  │     │  │  │  └─ openapi.setup.ts                          # Swagger: one document per portal, and the page that serves it +spec
│  │     │  │  ├─ idempotency/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ idempotency.module.ts
│  │     │  │  │  ├─ idempotency.service.ts                    # The key row is inserted before the work runs, so the primary key is the lock (TP-41)
│  │     │  │  │  ├─ idempotency-key.ts +spec                  # What a usable key is: 8 to 200 characters, and the header it arrives in
│  │     │  │  │  ├─ idempotency.interceptor.ts                # Stops the same request from running twice, for any route that asks
│  │     │  │  │  ├─ idempotent.decorator.ts                   # @Idempotent('scope'): the metadata, the interceptor and the documented header in one line (TP-93)
│  │     │  │  │  └─ expire-idempotency-keys.job.ts            # Hourly: deletes the keys whose 24 hours are up (TP-92)
│  │     │  │  ├─ auth/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ current-actor.ts                          # Who is making the request: staff with their section levels, customer, agent, or anonymous
│  │     │  │  │  ├─ require-permission.guard.ts               # @RequirePermission(code); refuses on level, never on a role name (D37)
│  │     │  │  │  ├─ require-actor.guard.ts                    # @RequireActor('customer'): the whole check on portals with no permission grid
│  │     │  │  │  ├─ auth.module.ts
│  │     │  │  │  ├─ session-cookie.ts
│  │     │  │  │  ├─ session.service.ts                        # Starts, reads, revokes and expires the rows behind the cookies (D13)
│  │     │  │  │  ├─ session.middleware.ts                     # Puts the actor on every request before any guard asks
│  │     │  │  │  ├─ portal-audience.ts                        # Which cookie a path's portal uses; read from req.originalUrl, never req.path (TP-48)
│  │     │  │  │  ├─ current-actor.decorator.ts                # @CustomerId() and @StaffId(): the signed-in actor's id, from the session and never from the request. Each throws on the wrong kind of actor, so a route that forgets its guard fails closed (TP-54)
│  │     │  │  │  ├─ role-levels.ts +spec                      # A role's grants reduced to one level per section. Lifted out of session.service.ts by TP-54, because the menu and the guard must not hold two copies of it
│  │     │  │  │  ├─ session.middleware.spec.ts
│  │     │  │  │  ├─ expire-sessions.job.ts                    # Daily: deletes the session rows nobody can use any more (D13)
│  │     │  │  │  └─ csrf.middleware.ts
│  │     │  │  ├─ crypto/                                      # What the application hashes and encrypts itself
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ password-hash.ts +spec                    # argon2id, for customers and staff alike (D29)
│  │     │  │  │  ├─ secret-box.ts +spec                       # AES-256-GCM over node:crypto, for a secret the application has to read back. Built by TP-54, because totp_secret_encrypted had promised it since TP-88 with nothing doing it
│  │     │  │  │  └─ secret-box.service.ts                     # The injectable over SECRET_ENCRYPTION_KEY. Not inert when the key is missing: storing a TOTP secret in the clear is not a degraded mode
│  │     │  │  ├─ storage/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ storage.module.ts                         # Not global: a module that stores or serves a file says so by importing this (TP-452)
│  │     │  │  │  ├─ storage.settings.ts                       # The bucket read off the environment. No imports at all, so the seed can load it too
│  │     │  │  │  └─ s3.client.ts +spec                        # put, head and the public URL. R2 in production, MinIO locally — one client, because both speak S3 (TP-452)
│  │     │  │  ├─ mail/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ mail.module.ts                            # Chooses the transport from configuration and provides undefined when there is none, which is the state CI runs in (TP-103)
│  │     │  │  │  ├─ mail.client.ts                            # The port: to, subject, html, text in, a provider message id out. No provider vocabulary, the same rule as PaymentGateway
│  │     │  │  │  ├─ mail.settings.ts +spec                    # The transport read off the environment. No imports at all, so a script can load it
│  │     │  │  │  ├─ resend.mail.client.ts +spec               # Production (D15). One fetch POST, which is why the resend package is declined (D29)
│  │     │  │  │  ├─ smtp.mail.client.ts +spec                 # Development, CI and staging, where Mailpit accepts everything and delivers nothing so staging cannot reach a real person (D15)
│  │     │  │  │  └─ webhook-signature.ts +spec                # Svix's scheme, which Resend signs with. Hand-rolled over node:crypto, and checked against Svix's own published test vector (TP-53)
│  │     │  │  ├─ logger/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ logger.module.ts
│  │     │  │  │  ├─ pino.config.ts                            # Keeps passwords and card data out of the logs
│  │     │  │  │  ├─ pino.config.spec.ts
│  │     │  │  │  ├─ pino.logger.ts                            # Nest's LoggerService, writing through pino, so the framework's own lines are redacted too
│  │     │  │  │  └─ request-context.ts                        # AsyncLocalStorage carrying the request id to every log line, across awaits
│  │     │  │  ├─ health/
│  │     │  │  │  ├─ index.ts
│  │     │  │  │  ├─ health.controller.ts                      # /health: database, storage and version number
│  │     │  │  │  ├─ health.controller.spec.ts
│  │     │  │  │  └─ released-version.spec.ts                  # BACKEND_VERSION equals the released version and keeps the comment release-please finds the line by, both read as text (TP-456)
│  │     │  │  └─ observability/
│  │     │  │     ├─ index.ts
│  │     │  │     └─ sentry.ts
│  │     │  ├─ portals/                                        # One module per dashboard: HTTP only (controllers, DTOs, guards). Calls domain modules through index.ts; no Prisma, no business rules
│  │     │  │  ├─ website/                                     # /api/v1/website/...: public pages and booking, no sign-in, rate-limited
│  │     │  │  │  ├─ website.module.ts                         # Imports only the domain modules this portal uses
│  │     │  │  │  ├─ shared/
│  │     │  │  │  │  └─ photo.schema.ts                        # A photograph: the whole address, the alt text, and the stored size so a page reserves the space (TP-452)
│  │     │  │  │  ├─ home/
│  │     │  │  │  │  ├─ home.controller.ts                     # GET /home: the section order staff set in the admin (UC-S22)
│  │     │  │  │  │  ├─ deals.controller.ts                    # GET /deals: every live deal, priced before and after (TP-440)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ deal.response.dto.ts                # As zod; the contract is generated from it, so the two cannot drift
│  │     │  │  │  ├─ programmes/
│  │     │  │  │  │  ├─ programmes.controller.ts               # GET /programmes (filters), GET /programmes/:slug
│  │     │  │  │  │  ├─ departures.controller.ts               # GET /programmes/:slug/departures
│  │     │  │  │  │  ├─ reviews.controller.ts                  # GET /programmes/:slug/reviews
│  │     │  │  │  │  ├─ quote.controller.ts                    # GET /programmes/:slug/quote: the price for a date and a group (TP-36)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ programme-list.query.dto.ts         # The ten filters, each one described where it is enforced
│  │     │  │  │  │     ├─ programme.response.dto.ts           # The list and one programme, as zod, tied to the catalogue's own types
│  │     │  │  │  │     ├─ departure-list.query.dto.ts         # limit, as an object so the contract is derived and not written twice
│  │     │  │  │  │     ├─ departures.response.dto.ts
│  │     │  │  │  │     ├─ review-list.query.dto.ts            # limit and offset, and nothing a visitor could widen (TP-37)
│  │     │  │  │  │     ├─ review.response.dto.ts
│  │     │  │  │  │     ├─ quote.query.dto.ts                  # Date and head counts; never a price, a discount or a total (D7)
│  │     │  │  │  │     └─ quote.response.dto.ts
│  │     │  │  │  ├─ destinations/
│  │     │  │  │  │  ├─ cities.controller.ts                   # GET /cities, with how many programmes visit each (TP-440). One controller per base path: a Nest class takes one prefix, so one destinations.controller.ts could not have served both /cities and /places
│  │     │  │  │  │  ├─ places.controller.ts                   # GET /places, all of them or one city's (TP-440)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ place-list.query.dto.ts             # city, as an object so the contract is derived from it
│  │     │  │  │  │     ├─ city.response.dto.ts                # As zod, tied to the catalogue's own type by a compile-time check
│  │     │  │  │  │     └─ place.response.dto.ts
│  │     │  │  │  ├─ content/
│  │     │  │  │  │  ├─ content.controller.ts                  # GET /pages/:slug is built (TP-38). /posts and /posts/:slug wait on the journal having an article to read — cms.prisma has a Post table and no row has ever been written to it, and the editor is UC-S22. /texts and /settings are not planned here any more: settings is its own controller and a page's texts arrive with the page
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ page.param.dto.ts                   # The slug, as an enum of the ten pages this product has. Not a free string: a page is a thing the product knows about, so an unknown one is a malformed request (422) rather than a page that is missing (404), and the contract then lists them (TP-38)
│  │     │  │  │  │     ├─ page.response.dto.ts
│  │     │  │  │  │     └─ post.response.dto.ts
│  │     │  │  │  ├─ booking/
│  │     │  │  │  │  ├─ quotes.controller.ts                   # POST /quotes: stores the quote a booking is made against (TP-369). Pricing a page is a read — see programmes/quote.controller.ts
│  │     │  │  │  │  ├─ bookings.controller.ts                 # POST /bookings (Idempotency-Key), GET /bookings/:ref/status
│  │     │  │  │  │  ├─ waitlist.controller.ts                 # POST /waitlist: puts somebody on the list for a date this party cannot book (UC-B07). Rate-limited per IP, because it is the one public endpoint whose whole purpose is to store an address the product will email. GET /waitlist/offers/:token reads the offer an email's link carries, and is deliberately not rate-limited: a hotel's shared address would spend everybody's allowance on the one route that must work (TP-78)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ quote.body.dto.ts                   # What POST /quotes accepts: who, when, which extras and which code, and nothing about money (D7)
│  │     │  │  │  │     ├─ stored-quote.response.dto.ts        # The quote's id, when it stops being honoured, and the price it holds
│  │     │  │  │  │     ├─ create-booking.dto.ts
│  │     │  │  │  │     ├─ booking-status.response.dto.ts
│  │     │  │  │  │     ├─ join-waitlist.body.dto.ts           # Name, email, an optional phone, the party and the language. Planned as join-waitlist.dto.ts; the convention splits a request body from a response
│  │     │  │  │  │     ├─ waitlist-entry.response.dto.ts      # The entry's id and the date waited for, and deliberately no position in the queue: TP-78 offers a freed seat to whoever still fits, so a number here would be a promise nothing keeps
│  │     │  │  │  │     ├─ waitlist-offer.response.dto.ts      # WaitlistOffer: the trip, the date, how many seats and when the hold lapses. No name and no address on it — the link can be forwarded, and this answers to whoever holds the token (TP-78)
│  │     │  │  │  │     └─ voucher-code.dto.ts                 # A code as a visitor types it, for all three endpoints that take one. TP-46 dropped the planned codes.controller.ts with it: validating a code on its own would answer "yes" and leave the page to guess what it was worth, while the quote answers both in one request and is the only thing allowed to decide the amount
│  │     │  │  │  ├─ checkout/
│  │     │  │  │  │  ├─ checkout.controller.ts                 # POST /bookings/:ref/payments (deposit or full), GET /payments/:id/status
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ create-payment.dto.ts
│  │     │  │  │  │     └─ payment-status.response.dto.ts
│  │     │  │  │  ├─ ai-chat/
│  │     │  │  │  │  ├─ ai-chat.controller.ts                  # POST /ai/chats, POST /ai/chats/:id/messages, POST /ai/explore
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ ask.dto.ts
│  │     │  │  │  │     └─ chat.response.dto.ts
│  │     │  │  │  ├─ support-chat/
│  │     │  │  │  │  ├─ support-chat.controller.ts             # POST /support/threads and messages for visitors
│  │     │  │  │  │  ├─ support-chat.gateway.ts                # WebSocket for live chat
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ start-thread.dto.ts
│  │     │  │  │  │     └─ message.dto.ts
│  │     │  │  │  ├─ contact/
│  │     │  │  │  │  ├─ contact.controller.ts                  # POST /contact. Rate-limited per IP as well as per address: it is a public route whose whole purpose is to store an address (TP-40)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ enquiry.body.dto.ts                 # Renamed from contact.dto.ts: this plan predates the read/write split, and a request body is a .body.dto.ts everywhere else (TP-40, as TP-369 corrected the quote's two)
│  │     │  │  │  │     └─ enquiry.response.dto.ts             # The id and nothing else. Nothing reads an enquiry back, so there is nothing else to say
│  │     │  │  │  ├─ newsletter/
│  │     │  │  │  │  ├─ newsletter.controller.ts               # POST /newsletter, /newsletter/confirm, /newsletter/unsubscribe
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ subscribe.dto.ts
│  │     │  │  │  ├─ search/
│  │     │  │  │  │  └─ search.controller.ts                   # GET /search
│  │     │  │  │  ├─ referral/
│  │     │  │  │  │  └─ referral.controller.ts                 # GET /a/:code records the agent click
│  │     │  │  │  └─ analytics/
│  │     │  │  │     ├─ collect.controller.ts                  # POST /collect, rate-limited, no personal data
│  │     │  │  │     └─ dto/
│  │     │  │  │        └─ collect.dto.ts
│  │     │  │  ├─ client-dashboard/                            # /api/v1/client/...: signed-in customers
│  │     │  │  │  ├─ client-dashboard.module.ts
│  │     │  │  │  ├─ auth/
│  │     │  │  │  │  ├─ auth.controller.ts                     # POST /auth/register, /auth/sign-in, /auth/sign-out, /auth/password-reset, /auth/password-reset/confirm, GET /auth/me (D38: no link, no OTP)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ sign-in.body.dto.ts
│  │     │  │  │  │     ├─ register.body.dto.ts
│  │     │  │  │  │     ├─ request-password-reset.body.dto.ts  # UC-B16: one address, and the same 204 whatever it is (TP-425)
│  │     │  │  │  │     ├─ reset-password.body.dto.ts          # UC-B16: the address, the six digits and the new password (TP-425)
│  │     │  │  │  │     └─ customer.response.dto.ts
│  │     │  │  │  ├─ home/
│  │     │  │  │  │  └─ home.controller.ts                     # GET /home: next trip, amount due, notifications, points
│  │     │  │  │  ├─ trips/
│  │     │  │  │  │  ├─ trips.controller.ts                    # GET /trips, GET /trips/:ref
│  │     │  │  │  │  ├─ trip-changes.controller.ts             # POST /trips/:ref/change-requests
│  │     │  │  │  │  ├─ cancellation.controller.ts             # GET /trips/:ref/cancellation-preview, POST /trips/:ref/cancel
│  │     │  │  │  │  ├─ documents.controller.ts                # GET /trips/:ref/documents, POST upload links
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ trip.response.dto.ts
│  │     │  │  │  │     ├─ change-request.dto.ts
│  │     │  │  │  │     ├─ cancellation-preview.response.dto.ts  # CancellationPreview: the refund, the reason, and why cancelling is not offered when it is not (TP-52)
│  │     │  │  │  │     └─ cancel-trip.dto.ts                  # CancelledTrip: what the cancellation did — seats released, refund decided, refund actually sent, and the credit note's number (TP-52)
│  │     │  │  │  ├─ payments/
│  │     │  │  │  │  ├─ payments.controller.ts                 # POST /trips/:ref/payments (balance), GET /cards, DELETE /cards/:id. The balance route carries no body at all: there is nothing to choose, so there is no figure for a browser to name (D58, TP-50)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ pay-balance.dto.ts                  # BalancePayment: the checkout address and the amount, and deliberately not the website's kind and reference (TP-50)
│  │     │  │  │  │     └─ saved-card.response.dto.ts
│  │     │  │  │  ├─ invoices/
│  │     │  │  │  │  ├─ invoices.controller.ts                 # GET /invoices, GET /invoices/:number, GET /invoices/:number/pdf. No @ApiProduces: it applies to the operation, so it published a contract saying a 404 here is a PDF (TP-51)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ invoice.response.dto.ts             # InvoiceSummary with its credit notes nested, and Invoice with its lines (TP-51)
│  │     │  │  │  ├─ trip-builder/
│  │     │  │  │  │  ├─ trip-builder.controller.ts             # POST /trip-builder/quote, POST /trip-builder/drafts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ custom-trip.dto.ts
│  │     │  │  │  ├─ deals/
│  │     │  │  │  │  └─ deals.controller.ts                    # GET /deals, GET /vouchers
│  │     │  │  │  ├─ loyalty/
│  │     │  │  │  │  └─ loyalty.controller.ts                  # GET /loyalty, POST /rewards/:id/redeem
│  │     │  │  │  ├─ wallet/
│  │     │  │  │  │  └─ wallet.controller.ts                   # GET /wallet
│  │     │  │  │  ├─ reviews/
│  │     │  │  │  │  ├─ reviews.controller.ts                  # POST /trips/:ref/review
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ review.dto.ts
│  │     │  │  │  ├─ messages/
│  │     │  │  │  │  ├─ messages.controller.ts                 # GET and POST /threads, /threads/:id/messages
│  │     │  │  │  │  ├─ messages.gateway.ts                    # Live replies from the team
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ message.dto.ts
│  │     │  │  │  ├─ notifications/
│  │     │  │  │  │  └─ notifications.controller.ts            # GET /notifications, POST /notifications/read
│  │     │  │  │  └─ profile/
│  │     │  │  │     ├─ profile.controller.ts                  # GET and PATCH /profile, consent, travel documents
│  │     │  │  │     ├─ privacy.controller.ts                  # POST /privacy/export, POST /privacy/delete
│  │     │  │  │     ├─ sessions.controller.ts                 # GET /sessions, DELETE /sessions (sign out of other devices)
│  │     │  │  │     └─ dto/
│  │     │  │  │        ├─ profile.dto.ts
│  │     │  │  │        ├─ consent.dto.ts
│  │     │  │  │        ├─ document.dto.ts
│  │     │  │  │        └─ session.response.dto.ts
│  │     │  │  ├─ agent-dashboard/                             # /api/v1/agent/...: travel agents and affiliates
│  │     │  │  │  ├─ agent-dashboard.module.ts
│  │     │  │  │  ├─ auth/
│  │     │  │  │  │  ├─ auth.controller.ts                     # Sign-in, 2FA, forgot and reset password
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ sign-in.dto.ts
│  │     │  │  │  │     └─ two-factor.dto.ts
│  │     │  │  │  ├─ application/
│  │     │  │  │  │  ├─ application.controller.ts              # POST /applications (public), GET /applications/:id/status, KYC upload links
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ application.dto.ts
│  │     │  │  │  ├─ home/
│  │     │  │  │  │  └─ home.controller.ts                     # GET /home: clicks, bookings, earnings
│  │     │  │  │  ├─ links/
│  │     │  │  │  │  └─ links.controller.ts                    # GET and POST /links
│  │     │  │  │  ├─ coupons/
│  │     │  │  │  │  ├─ coupons.controller.ts                  # GET, POST and PATCH /coupons
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ coupon.dto.ts
│  │     │  │  │  ├─ bookings/
│  │     │  │  │  │  └─ bookings.controller.ts                 # GET /bookings: bookings the agent referred
│  │     │  │  │  ├─ commissions/
│  │     │  │  │  │  └─ commissions.controller.ts              # GET /commissions
│  │     │  │  │  ├─ payouts/
│  │     │  │  │  │  ├─ payouts.controller.ts                  # GET /payouts, POST /payouts (request)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ payout-request.dto.ts
│  │     │  │  │  ├─ notices/
│  │     │  │  │  │  └─ notices.controller.ts                  # GET /notices
│  │     │  │  │  ├─ messages/
│  │     │  │  │  │  └─ messages.controller.ts                 # GET and POST /threads
│  │     │  │  │  └─ profile/
│  │     │  │  │     ├─ profile.controller.ts                  # Profile and payout details
│  │     │  │  │     └─ dto/
│  │     │  │  │        └─ profile.dto.ts
│  │     │  │  ├─ admin-dashboard/                             # /api/v1/admin/...: staff; every route checks a permission
│  │     │  │  │  ├─ admin-dashboard.module.ts
│  │     │  │  │  ├─ shared/
│  │     │  │  │  │  └─ levels.dto.ts                          # The grid, as sixteen optional properties rather than a record: OpenAPI 3.0 has no propertyNames, so a record published a model no client could read (TP-54). One named SectionLevel and one GridLevel, or orval writes a model per section per schema (TP-72)
│  │     │  │  │  ├─ auth/
│  │     │  │  │  │  ├─ auth.controller.ts                     # Sign-in, 2FA, invite, reset password
│  │     │  │  │  │  ├─ invite.controller.ts                   # The one route in this portal nobody is signed in for: opening and accepting an invitation, both rate-limited per IP (TP-72)
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ sign-in.body.dto.ts                 # Renamed from sign-in.dto.ts (TP-54): the convention's suffix for a request body
│  │     │  │  │  │     ├─ two-factor.body.dto.ts              # Renamed from two-factor.dto.ts (TP-54)
│  │     │  │  │  │     ├─ started-sign-in.response.dto.ts     # What step one answers: a challenge, not a session (TP-54)
│  │     │  │  │  │     ├─ staff.response.dto.ts               # Who is signed in and the sections their role reaches (TP-54)
│  │     │  │  │  │     └─ staff.response.dto.spec.ts          # The levels object holds the sixteen sections and no others
│  │     │  │  │  ├─ overview/
│  │     │  │  │  │  └─ overview.controller.ts                 # KPIs, today's departures, balances due, alerts
│  │     │  │  │  ├─ bookings/
│  │     │  │  │  │  ├─ bookings.controller.ts                 # List, filters, CSV export, detail, create (phone or WhatsApp)
│  │     │  │  │  │  ├─ booking-actions.controller.ts          # Cancel, change date, assign guide, notes, resend confirmation
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ list-bookings.query.dto.ts
│  │     │  │  │  │     ├─ booking.response.dto.ts
│  │     │  │  │  │     ├─ create-booking.dto.ts
│  │     │  │  │  │     ├─ cancel-booking.dto.ts
│  │     │  │  │  │     └─ change-date.dto.ts
│  │     │  │  │  ├─ programmes/
│  │     │  │  │  │  ├─ programmes.controller.ts               # GET /programmes, GET /programmes/types, GET /programmes/:id, POST, PATCH (TP-55). `types` is declared before `:id`, or the literal reaches the parameter route and is refused as a uuid. AuditInterceptor is deliberately not applied: both writes record their own row inside their own transaction, with before and after (D65)
│  │     │  │  │  │  ├─ publishing.controller.ts               # POST :id/publish, now or at a time (TP-59). 200 and not Nest's 201: the answer describes the programme's new state and there is no address to hand back. Its own controller, because what a programme says and whether the world can see it are decided by different people - programmes.edit against programmes.publish. UC-S07's checklist read and UC-S08's revisions join it here
│  │     │  │  │  │  ├─ departures.controller.ts               # The schedule, a date's seats, price, status and guide, and the waitlist behind a date (UC-S04, TP-57). It carries no @Controller prefix on purpose: it answers for two resources, and a departure and its waitlist are addressed by the departure's own id rather than under the programme that owns it
│  │     │  │  │  │  ├─ pricing.controller.ts                  # GET /programmes/:id/pricing, POST :id/pricing/preview, PUT :id/pricing (UC-S05, TP-58). Its own controller rather than three more routes on programmes.controller.ts, which already answers nine: the programme record and what it charges are different surfaces, and the preview is not about the record at all. The preview is a POST because the form is a body and not a query string, with @HttpCode(200) because nothing is created
│  │     │  │  │  │  ├─ route.controller.ts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ upsert-programme.dto.ts             # NewProgramme and SaveProgramme, each with its own BilingualText: a named schema cannot be shared between a request and a response, because an input schema drops additionalProperties and the contract builder refuses two shapes with one id (TP-55)
│  │     │  │  │  │     ├─ itinerary.dto.ts                    # The day as it is sent and as it is read back, from one definition: dayFields is generic over its text schema, so the request side gets BilingualText and the response side Translated without the shape being written twice (TP-56)
│  │     │  │  │  │     ├─ policies.dto.ts                     # The policy block, the same way
│  │     │  │  │  │     ├─ photos.dto.ts                       # The gallery, and the alt text an upload carries in its query string. Its schema deliberately has no id: a named schema comes back from zod as a $ref, and ApiQueriesFrom then publishes an operation with no parameters at all (TP-75)
│  │     │  │  │  │     ├─ publish-programme.dto.ts            # The body names a time and never a status: a caller who could name one could ask for archived, which is UC-S09, or for draft, which withdraws a live page with no record - and either would skip the checklist (D73)
│  │     │  │  │  │     ├─ schedule.dto.ts                     # The schedule as it is sent and as it is read back, from one factory. scheduleFields() is called twice because a named schema cannot be shared between a request and a response (TP-55), so the same fields publish ScheduleEdits and ProgrammeSchedule (TP-57)
│  │     │  │  │  │     ├─ departures.dto.ts                   # A date as the admin reads it and as it is saved, the guides a date may be given, and a waiting party. DepartureStatus, GuideOption and WaitlistStatus are named schemas: an inline union generates one model file per field, which is how 91 models came out of two concepts (TP-57, TP-72)
│  │     │  │  │  │     ├─ pricing.dto.ts                      # The pricing tab as it is sent and as it is read back, from field factories called twice (TP-58). Planned as pricing-rules.dto.ts and renamed: it carries the five rules, the deal and the three payment terms, of which the rules are one. The deals screen's own DTO is deals-vouchers/dto/deal.dto.ts and is a different surface
│  │     │  │  │  │     └─ programme.response.dto.ts           # The list, one programme and the kinds, as zod, tied to the catalogue's own types by a compile-time check (TP-55)
│  │     │  │  │  ├─ deals-vouchers/
│  │     │  │  │  │  ├─ deals.controller.ts
│  │     │  │  │  │  ├─ vouchers.controller.ts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ deal.dto.ts
│  │     │  │  │  │     └─ voucher.dto.ts
│  │     │  │  │  ├─ customers/
│  │     │  │  │  │  ├─ customers.controller.ts                # List, 360 view, block, merge
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ customer.response.dto.ts
│  │     │  │  │  ├─ places/
│  │     │  │  │  │  ├─ cities.controller.ts
│  │     │  │  │  │  ├─ places.controller.ts
│  │     │  │  │  │  ├─ guides.controller.ts
│  │     │  │  │  │  ├─ addons.controller.ts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ city.dto.ts
│  │     │  │  │  │     ├─ place.dto.ts
│  │     │  │  │  │     ├─ guide.dto.ts
│  │     │  │  │  │     └─ addon.dto.ts
│  │     │  │  │  ├─ payments/
│  │     │  │  │  │  ├─ payments.controller.ts                 # List, detail, manual payment, refund
│  │     │  │  │  │  ├─ exchange-rates.controller.ts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ manual-payment.dto.ts
│  │     │  │  │  │     └─ refund.dto.ts
│  │     │  │  │  ├─ invoices/
│  │     │  │  │  │  └─ invoices.controller.ts                 # List, detail, credit note, PDF
│  │     │  │  │  ├─ reports/
│  │     │  │  │  │  ├─ reports.controller.ts                  # Sales, profitability, add-ons, agents, discounts, CSV
│  │     │  │  │  │  ├─ expenses.controller.ts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ report.query.dto.ts
│  │     │  │  │  │     └─ expense.dto.ts
│  │     │  │  │  ├─ reviews/
│  │     │  │  │  │  └─ reviews.controller.ts                  # Reply, hide, feature
│  │     │  │  │  ├─ inbox/
│  │     │  │  │  │  ├─ inbox.controller.ts                    # Threads, assign, reply, close
│  │     │  │  │  │  └─ inbox.gateway.ts                       # Live updates
│  │     │  │  │  ├─ ai-chats/
│  │     │  │  │  │  ├─ ai-chats.controller.ts                 # List, detail, usage
│  │     │  │  │  │  └─ ai-builder.controller.ts               # Drafts a programme with AI
│  │     │  │  │  ├─ broadcasts/
│  │     │  │  │  │  ├─ broadcasts.controller.ts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     └─ broadcast.dto.ts
│  │     │  │  │  ├─ loyalty/
│  │     │  │  │  │  └─ loyalty.controller.ts                  # Tiers, rewards, points adjustments
│  │     │  │  │  ├─ visitors/
│  │     │  │  │  │  └─ visitors.controller.ts                 # Overview, live, sessions, funnel
│  │     │  │  │  ├─ campaigns/
│  │     │  │  │  │  └─ campaigns.controller.ts                # UTM campaigns, ad spend, subscribers
│  │     │  │  │  ├─ whatsapp/
│  │     │  │  │  │  ├─ whatsapp.controller.ts                 # Connection, templates, campaigns
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ template.dto.ts
│  │     │  │  │  │     └─ campaign.dto.ts
│  │     │  │  │  ├─ agents/
│  │     │  │  │  │  ├─ applications.controller.ts
│  │     │  │  │  │  ├─ agents.controller.ts
│  │     │  │  │  │  ├─ commissions.controller.ts
│  │     │  │  │  │  ├─ payouts.controller.ts                  # Requests, batches, export for the bank
│  │     │  │  │  │  ├─ fraud.controller.ts
│  │     │  │  │  │  ├─ notices.controller.ts
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ review-application.dto.ts
│  │     │  │  │  │     ├─ commission-adjustment.dto.ts
│  │     │  │  │  │     └─ payout-batch.dto.ts
│  │     │  │  │  ├─ team/                                     # The folder is the section's own name: menuFor builds every menu entry as /<section>, and this one is team (TP-72)
│  │     │  │  │  │  ├─ staff.controller.ts                    # List, invite, edit, disable. GET /staff and POST /staff/invite, because a staff member is the resource and team is the section
│  │     │  │  │  │  ├─ roles.controller.ts                    # Every role and what each section can be granted, and PUT /roles/:id/permissions
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ invite.body.dto.ts                  # Planned as invite-staff.dto.ts. Carries the acceptance body too, which is the other half of one invitation (TP-72)
│  │     │  │  │  │     ├─ update-staff.body.dto.ts
│  │     │  │  │  │     ├─ staff-list.response.dto.ts
│  │     │  │  │  │     └─ role-list.response.dto.ts           # Planned as role.dto.ts
│  │     │  │  │  ├─ settings/
│  │     │  │  │  │  └─ settings.controller.ts                 # Company, booking and payments, languages, feature switches
│  │     │  │  │  ├─ content/
│  │     │  │  │  │  ├─ content.controller.ts                  # Website pages, home layout, texts, journal
│  │     │  │  │  │  └─ dto/
│  │     │  │  │  │     ├─ page.dto.ts
│  │     │  │  │  │     └─ post.dto.ts
│  │     │  │  │  ├─ media/
│  │     │  │  │  │  └─ media.controller.ts                    # Library, upload links, alt text
│  │     │  │  │  └─ audit-log/
│  │     │  │  │     ├─ audit-log.controller.ts                # GET /audit-log, guarded by settings.audit. The resource is the log, which is why the route is audit-log while the module is audit (TP-75)
│  │     │  │  │     └─ dto/
│  │     │  │  │        ├─ audit-log.query.dto.ts              # The nine filters, each with the sentence the contract publishes; action and entity are validated against the writer's own patterns (TP-75)
│  │     │  │  │        └─ audit-log.response.dto.ts           # AuditRow and AuditPage. No total and no page count: audit_log is written to while it is read (TP-75)
│  │     │  │  └─ webhooks/                                    # /api/v1/webhooks/...: signed calls from providers
│  │     │  │     ├─ webhooks.module.ts
│  │     │  │     ├─ paymob/
│  │     │  │     │  └─ paymob-webhook.controller.ts           # Verifies the HMAC, stores the PaymentEvent, hands over to payments
│  │     │  │     ├─ resend/
│  │     │  │     │  └─ resend-webhook.controller.ts           # Verifies the Svix signature, then records a bounce. 200 to anything it verified, or the provider retries for ever (TP-53)
│  │     │  │     └─ whatsapp/
│  │     │  │        └─ whatsapp-webhook.controller.ts         # GET to verify, POST for events
│  │     │  └─ modules/                                        # 23 domain modules: business rules and table ownership, shared by every portal
│  │     │     ├─ catalog/
│  │     │     │  ├─ catalog.module.ts
│  │     │     │  ├─ index.ts                                  # The module's only public API
│  │     │     │  ├─ permissions.ts                            # Not built, and deliberately: TP-461 made packages/shared/src/access/catalog.ts the one list, because one list is what stops two modules claiming a code. programmes.view and programmes.edit since TP-55, programmes.publish since TP-59 - at full, which is the owner and the manager alone in the prototype's own grid, because UC-S06 is "As a manager" where UC-S02 is not (D73)
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ programme.ts +spec                     # draft → scheduled → published → archived. TP-55 built the list, the starting status and "may this be edited at all"; TP-59 added PROGRAMME_MOVES. published → draft is refused because withdrawing is UC-S09's archived, and archived → published because an archived programme passes the checklist again first; a status moving to itself is not in the table and is allowed by name, so re-publishing works and a double archive does not (D73). +spec asserts the list equals the Prisma enum, the guard booking.spec.ts has carried since TP-370
│  │     │     │  │  ├─ programme-basics.ts +spec              # What the basics screen refuses before anything is written: an English title, nights that are the days or one fewer, and a reminder no later than the balance (TP-55). One FieldProblem at a time, in D51's one shape
│  │     │     │  │  ├─ itinerary.ts +spec                     # Planned as programme-day.ts: it holds the list as well as the day. plannedDays drops an empty card and renumbers from 1, which is what makes a day's position its number; dayProblem refuses a paragraph with no heading; the length is rounded to the half hour, as the prototype's own peDayClean does (TP-56, D66)
│  │     │     │  │  ├─ policies.ts +spec                      # The meeting point, the guide, the level and style, the FAQ and the cancellation rule, as the editor saves them. It keeps the prototype's own freeH and rules spelling, because booking-terms.ts reads exactly those keys out of the jsonb and a nicer name would silently refund nobody (TP-56, D66)
│  │     │     │  │  ├─ route.ts +spec
│  │     │     │  │  ├─ publish-checklist.ts +spec             # What is still missing before a programme may go live: both titles, both summaries, a city, a day, a photograph, a price, a schedule row, and a meeting point for a day trip alone (peXErrors). It returns every item done and missing alike, because the screen shows ticks too, and each carries the editor tab that fixes it. paused and mode: 'request' are deliberately not gaps - they are states somebody chose, so asking for a bookable date would stop a live programme being paused (TP-59, D73)
│  │     │     │  │  ├─ programme-snapshot.ts +spec            # The shape a revision holds and a restore reads back, built from rows by a pure function. It holds the content the catalogue owns and not the pricing rules or the deal - pricing and promotions own those tables and PricingModule already imports CatalogModule - nor the departures, the slug, the status or the version, each for its own reason (TP-59, D73)
│  │     │     │  │  ├─ slug.ts +spec
│  │     │     │  │  ├─ visibility.ts +spec                    # Which programmes a visitor may see, as a function and as the same Prisma filter (TP-33)
│  │     │     │  │  ├─ booking-terms.ts +spec                 # Deposit, balance and free-cancellation hours, with the prototype's defaults (TP-34)
│  │     │     │  │  └─ book-link.ts +spec                     # The address of a programme's booking page, with an optional waitlist offer token. One place, because the waitlist offer and the hold-expired email both send it (TP-78, TP-459)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ ports.ts
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ create-programme.command.ts
│  │     │     │  │  │  ├─ update-programme.command.ts         # With version, so one staff member cannot overwrite another's edit
│  │     │     │  │  │  ├─ duplicate-programme.command.ts
│  │     │     │  │  │  ├─ publish-programme.command.ts        # Publish now or schedule for a time, with the checklist read inside the transaction, a revision written by the person who asked and an audit row beside it (TP-59, D73)
│  │     │     │  │  │  ├─ schedule-publish.command.ts         # NOT BUILT, deliberately: it differs from publish-programme.command.ts by one field and would copy the checklist refusal, the version check, the revision and the audit row - and the copy is the one that forgets the revision. One command takes `when: Date | null` (D73)
│  │     │     │  │  │  ├─ archive-programme.command.ts
│  │     │     │  │  │  ├─ restore-revision.command.ts
│  │     │     │  │  │  ├─ save-itinerary.command.ts           # The whole day-by-day list, checked against the version it was opened on. Planned as reorder-days.command.ts, which is a patch: a save that sends only what moved has to decide what "changed" means against a row read minutes ago, which is the stale read the version exists to refuse (TP-56, D65)
│  │     │     │  │  │  ├─ save-policies.command.ts            # The policy block, in one write for the same reason (TP-56)
│  │     │     │  │  │  ├─ set-programme-photos.command.ts     # Which stored images this programme shows and in what order. Planned as attach-media.command.ts; removing one here does not delete the file, because the bytes belong to the media library and another programme may be showing them (TP-56, D66)
│  │     │     │  │  │  ├─ set-route.command.ts
│  │     │     │  │  │  ├─ upsert-city.command.ts
│  │     │     │  │  │  ├─ upsert-place.command.ts
│  │     │     │  │  │  ├─ upsert-addon.command.ts
│  │     │     │  │  │  └─ upsert-guide.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ list-programmes.query.ts
│  │     │     │  │     ├─ get-programme.query.ts
│  │     │     │  │     ├─ admin-programme.query.ts            # The editor's own read, and the list behind it: every status, because the public reads filter by visibleToVisitorsWhere and the one person who must see a draft is the one writing it (TP-55)
│  │     │     │  │     ├─ programme-types.query.ts +spec      # The kinds there are, for the one screen that offers them. A read and not a list in the browser, because programme_types is a table (TP-55)
│  │     │     │  │     ├─ programme-reviews.query.ts          # Resolves the slug, then asks the reviews module (TP-37)
│  │     │     │  │     ├─ list-cities.query.ts +spec          # With the count of programmes a visitor can see (TP-440) and its photograph (TP-452)
│  │     │     │  │     ├─ list-places.query.ts +spec          # All of them or one city's, each carrying its city (TP-440) and its photograph (TP-452)
│  │     │     │  │     ├─ list-addons.query.ts
│  │     │     │  │     ├─ list-guides.query.ts
│  │     │     │  │     └─ list-revisions.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-programme.repository.ts
│  │     │     │  │  ├─ prisma-revision.repository.ts
│  │     │     │  │  ├─ prisma-catalog.repository.ts           # Cities, places, add-ons and guides
│  │     │     │  │  └─ web-revalidator.ts                     # NOT BUILT, and measured rather than skipped: every fetch in apps/website is cache: 'no-store' and next build reports every route as dynamic, because each one reads the currency cookie before it can price anything (D50). So the next request already reads the new row - the integration test watches the public route go from 404 to 200 with nothing restarted - and a shared key and an endpoint that invalidate nothing are two things to keep working for no gain. The day a page is cached is the day this earns its place (TP-59, D73)
│  │     │     │  └─ jobs/
│  │     │     │     └─ publish-scheduled.job.ts               # Publishes programmes at publishAt
│  │     │     ├─ availability/
│  │     │     │  ├─ availability.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # Deliberately not built, and it cannot be: there is no departures and no waitlist among D37's sixteen sections, so sectionOf refuses either code at import. Managing a date is part of editing the programme it belongs to, and programmes.view and programmes.edit are what every route here asks for (TP-57)
│  │     │     │  ├─ listeners.ts                              # BookingCancelled -> offer the seat to the waitlist. Deliberately not built: TP-92 made @Job(eventQueue(...)) the one way anything consumes an event, and TP-78 then made the whole thing a scheduled pass instead, because criterion 2 needs one anyway to lapse an offer and seats also come free in ways that publish no event at all (a manager raising the count, UC-S04). See offer-waitlist-seats.job.ts
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ departure-edit.ts +spec                # What a planner may change about one date: the seats, the price, the status and the guide. There is deliberately no table of allowed status moves, unlike booking.ts and payment.ts - every move between open, guaranteed and closed is one somebody is entitled to make, and the rule that matters is the seats already sold. +spec asserts the status list equals the Prisma enum (TP-57)
│  │     │     │  │  ├─ schedule-edit.ts +spec                 # What a planner may change about the schedule, ported from peErrors in design/tourpass-admin.html: the horizon, the cut-off, the group size and the blackout ranges, each with the ceiling the prototype gives it. tidySchedule keeps a mode's unused fields rather than clearing them, because switching from daily back to weekly must not lose the weekdays. +spec reads the prototype as text (TP-57)
│  │     │     │  │  ├─ schedule.ts +spec                      # dates | weekly | daily | request, the cut-off, blackout and paused, and the dates a schedule produces (TP-35). scheduleFrom is the one reader of the defaults: three places had grown their own and they disagreed (TP-97). SCHEDULE_MODES is where the four modes are written down, and +spec asserts it equals the Prisma enum - it had been a hand-written union with nothing holding it to the database (TP-57)
│  │     │     │  │  ├─ schedule-defaults.spec.ts              # Keeps the defaults equal to pxSched in design/tp-store.js, read as text, and to availability.prisma's own column defaults (TP-97)
│  │     │     │  │  ├─ seat-capacity.ts +spec                 # Seats left, full, guaranteed, and when the waitlist is offered (TP-35). DepartureStatus is re-exported from departure-edit.ts rather than written out again: it had been two hand-written unions of the same three words (TP-57)
│  │     │     │  │  ├─ waitlist-offer.ts +spec                # Which waiting parties get the freed seats: oldest first, a party too large skipped rather than stopping the list, and each seat promised once. Ported from pxRemind in design/tp-store.js, which returns past an entry that does not fit (TP-78)
│  │     │     │  │  └─ waitlist.ts +spec                      # Who may wait and who is already waiting: a date is waitable when the party cannot book it and it is still open, which is wider than the prototype's literally-full test. +spec asserts the status list equals the database's own (TP-47)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ save-schedule.command.ts            # Planned as update-schedule.command.ts. The whole schedule in one write, blackouts and all, checked against the programme's own version and followed - after the transaction commits - by GenerateDeparturesCommand, so a saved schedule shows its dates at once (TP-57)
│  │     │     │  │  │  ├─ add-blackout.command.ts             # Deliberately not built, with remove-blackout.command.ts below it: a blackout has no identity a form can send back, so the screen sends the list and the save replaces it (TP-57)
│  │     │     │  │  │  ├─ remove-blackout.command.ts          # Deliberately not built. See add-blackout.command.ts
│  │     │     │  │  │  ├─ set-departure.command.ts            # Seats, price, status and guide (UC-S04, TP-57), checked against the departure's own version and refused when somebody else saved first. The seats are measured against the row as it is now, read under the same transaction - never against the count the form was opened with
│  │     │     │  │  │  ├─ add-departure.command.ts            # One date somebody asks for by hand, for a programme whose schedule would never produce it. It refuses a date in the past and leans on the unique index for a date that already exists (TP-57)
│  │     │     │  │  │  ├─ generate-departures.command.ts      # Creates the rows a schedule calls for and does not have. It only ever adds: an existing date may carry seats, a guide or a price (TP-97)
│  │     │     │  │  │  ├─ hold-seats.command.ts               # SELECT … FOR UPDATE
│  │     │     │  │  │  ├─ release-seats.command.ts
│  │     │     │  │  │  ├─ join-waitlist.command.ts            # One entry per address per departure, with the unique index as the check rather than a query, so two taps at once cannot write two rows (TP-47)
│  │     │     │  │  │  ├─ offer-waitlist-seats.command.ts     # Locks the departure, counts what live offers already hold, and writes an offer and its email in one transaction. The token is 32 random bytes, stored as a SHA-256 hash, exactly as customer_sessions stores a session (TP-78)
│  │     │     │  │  │  ├─ expire-waitlist-offers.command.ts   # Marks a lapsed offer expired and clears its token. Planned as expire-waitlist-offers.job.ts: it is a command the one waitlist job calls, because lapsing and offering are two halves of criterion 2 and a second schedule would leave a freed seat unoffered for five minutes (TP-78)
│  │     │     │  │  │  ├─ claim-waitlist-offer.command.ts     # Takes the seats an offer is holding, inside the booking's own transaction and before TakeSeatsCommand reads the count — without it the party holding an offer would be refused by their own hold (TP-78)
│  │     │     │  │  │  └─ remove-waitlist-entry.command.ts    # Takes a party off the list and clears the offer it was holding, or the seats would read as held for somebody who is no longer waiting. A party that has booked is refused: cancel the booking instead (TP-57)
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ open-departures.query.ts            # Deliberately not built: list-departures.query.ts answers the public list and admin-departures.query.ts the planner's, and a third reader of the same table would be a third opinion about which dates count (TP-57)
│  │     │     │  │     ├─ list-departures.query.ts            # The dates a visitor may book, with the seats left and whether this party fits (TP-42)
│  │     │     │  │     ├─ admin-departures.query.ts           # Planned as departure-calendar.query.ts. Every date from today on, whatever its status - a planner has to see the closed ones to reopen them - with the schedule, the guides a date may be given and how many are waiting behind it (UC-S04, TP-57)
│  │     │     │  │     ├─ departure-waitlist.query.ts         # Planned as waitlist-for-departure.query.ts. The queue behind one date, oldest first, carrying the address and the number, so a manager can ring a party the email did not reach. The plan credited TP-80, which is the reconciliation job and not this screen (TP-57). The waitlist job does not use it: the entries for one departure are read inside offer-waitlist-seats.command.ts, under the departure's lock, and reading them through a query would read them outside it
│  │     │     │  │     ├─ waitlist-offer.query.ts             # What the token in an email's link is worth, so the booking page can open on a date that reads full to everybody else. 404 for a spent or invented token and OFFER_EXPIRED for a lapsed one, which are different facts (TP-78)
│  │     │     │  │     └─ departures-with-waiting.query.ts    # Every bookable departure with a seat going begging and somebody waiting for it. Filters in SQL as far as it can and leaves the cut-off to isBookable, which a where clause cannot express (TP-78)
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-departure.repository.ts
│  │     │     │  │  ├─ prisma-schedule.repository.ts
│  │     │     │  │  └─ prisma-waitlist.repository.ts          # Deliberately not built, like the two above it: no module in this repository has a repository layer, and TP-47 and TP-78 both read through PrismaService in the command that owns the rule
│  │     │     │  └─ jobs/
│  │     │     │     ├─ roll-departure-horizon.job.ts          # Daily at 02:10 UTC. The horizon counts forward from today, so without it a seeded catalogue only ever gets shorter and an empty list looks like a sold-out trip (TP-97)
│  │     │     │     └─ offer-waitlist-seats.job.ts            # Every five minutes, beside expire-holds, which is what frees most of the seats it hands out. Lapses the dead offers, then offers every departure with somebody waiting. Planned as waitlist-offers.job.ts plus expire-waitlist-offers.job.ts; it is one job, because the two are halves of one criterion (TP-78)
│  │     │     ├─ pricing/
│  │     │     │  ├─ pricing.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # NOT BUILT. `pricing` and `rates` are not among D37's sixteen sections, so sectionOf refuses both codes at import - the fourth planned permissions.ts that cannot exist (TP-461 audit.view, TP-56 media.upload, TP-57 departures.*). What a programme charges is edited with programmes.edit, and the deals screen has its own `deals` section
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ money.ts +spec                         # Rounds to a whole major unit, where the prototype rounds (D43)
│  │     │     │  │  ├─ currency.ts +spec                      # Which currencies are enabled, and converting at a rate (D26, D10)
│  │     │     │  │  ├─ quote.ts +spec                         # Base price calculation (replaces pxQuote in the prototype)
│  │     │     │  │  ├─ pricing-rules.ts +spec                 # The list of rules and the order they are read in, nothing else (TP-98)
│  │     │     │  │  ├─ rule-edits.ts +spec                    # The pricing tab as a planner sends it, and the PricingRuleRow[] it becomes. rulesFrom and editsFrom are the two directions, and pricingEditsProblem ports the five peErrors checks plus a duplicate-tier refusal. A season's three faults each name their own field, because a path is what a form looks a control up by (D51, TP-58)
│  │     │     │  │  ├─ rule-rows.ts                           # Turns the database's own rows into what a rule reads. Extracted from a private helper in get-quote.query.ts on its third caller (TP-58): a copy would have been the twelfth time this repository wrote one rule twice
│  │     │     │  │  ├─ rules/                                 # One file per pricing rule, each reading its own rows (TP-98)
│  │     │     │  │  │  ├─ rule.ts                             # The PricingRule interface, the kinds and the row shape. The parse layer and never the arithmetic: the six rules do not share a shape, so a chain would hide the order, which is the rule
│  │     │     │  │  │  ├─ season.ts +spec
│  │     │     │  │  │  ├─ group-tier.ts +spec
│  │     │     │  │  │  ├─ child.ts +spec
│  │     │     │  │  │  ├─ single-room.ts +spec
│  │     │     │  │  │  ├─ vehicle.ts +spec
│  │     │     │  │  │  └─ deal.ts +spec
│  │     │     │  │  ├─ voucher-discount.ts +spec              # What a code takes off, in minor units: a percentage of the trip or a fixed amount, capped at the trip and never negative (D52). The validity is promotions'; only the arithmetic is here
│  │     │     │  │  ├─ addon-quote.ts +spec                   # Per person, group, night or day, and both at once
│  │     │     │  │  ├─ route-quote.ts +spec                   # Price of route changes
│  │     │     │  │  ├─ deposit.ts +spec                       # Deposit and balance due date
│  │     │     │  │  └─ stored-quote.ts +spec                  # How long a quote is honoured, and whether a booking asks for what was quoted (TP-369)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ store-quote.command.ts              # Prices the request and writes it down, so a booking can be compared against it (D31 §1)
│  │     │     │  │  │  ├─ save-pricing.command.ts             # One transaction over three modules' tables: the rules, the deal and the payment terms, with the version checked before anything is deleted (TP-58). Planned as upsert-pricing-rules.command.ts and renamed - it saves more than the rules, and no other command in this repository says `upsert`. The rules are replaced rather than diffed, because a season is {from, to, pct} and has no identity to diff against (D72)
│  │     │     │  │  │  └─ update-exchange-rates.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ get-quote.query.ts
│  │     │     │  │     ├─ agreed-quote.query.ts               # The quote a booking names: still live, still the same request, still the same price. No unit spec on purpose: each of its four refusals needs a real row, so stored-quote.int-spec.ts asserts them and domain/stored-quote.spec.ts the predicates
│  │     │     │  │     ├─ deal-offers.query.ts +spec          # Every live deal, priced (TP-440). Here and not in promotions, which would have to import pricing to round the discount and so close a cycle
│  │     │     │  │     ├─ programme-pricing.query.ts          # The whole pricing tab in one read - the rules, the deal, the programme's own terms and the company's (UC-S05, TP-58). One request, because the save is checked against one version (D65)
│  │     │     │  │     ├─ preview-quote.query.ts              # Prices rules the database does not hold, through the same chain a real quote runs: rulesFrom -> pricingRulesOf -> quote -> amountsDue (D72). Nothing is written and the version is not touched
│  │     │     │  │     └─ price-calendar.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-pricing.repository.ts
│  │     │     │  │  └─ exchange-rate.provider.ts
│  │     │     │  └─ jobs/
│  │     │     │     ├─ expire-quotes.job.ts                   # Sweeps quotes nobody booked. Deletes by age, never by expiry: an expired quote still answers QUOTE_EXPIRED
│  │     │     │     └─ refresh-exchange-rates.job.ts          # Optional daily refresh of the USD rate
│  │     │     ├─ promotions/
│  │     │     │  ├─ promotions.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # deals.edit, vouchers.edit
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ deal.ts +spec                          # Countdown, rolling and seat limit
│  │     │     │  │  ├─ deal-edits.ts +spec                    # The deal as a planner sends it from the pricing tab, and what is wrong with it (TP-58). A deal that is switched off is checked for nothing, and a rolling deal's time in the past is exempt, because rolling means the countdown restarts
│  │     │     │  │  ├─ voucher.ts +spec                       # Which kinds and scopes v1.0.0 sells, and why a code cannot be used: inactive, expired, used up, wrong programme, or a scope nothing can evaluate (D52)
│  │     │     │  │  └─ voucher-code.ts                        # Trim and upper-case, so a code matches however it was typed. One definition, because a stored quote and the booking made against it are compared
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ save-deal.command.ts                # The deal of one programme, from the pricing tab, inside the caller's transaction (TP-58). Upserted and never replaced: deals.seats_sold counts real bookings, so deleting the row would hand out the whole seat limit again every time somebody pressed Save (D72). Switching a deal off sets active = false; an empty form on a programme that never had one writes no row at all
│  │     │     │  │  │  ├─ create-deal.command.ts              # UC-S08's own screen. When it is built it uses SaveDealCommand rather than adding a second writer of one table: the form there is a whole form too (D65)
│  │     │     │  │  │  ├─ update-deal.command.ts              # See above
│  │     │     │  │  │  ├─ end-deal.command.ts                 # See above
│  │     │     │  │  │  ├─ create-voucher.command.ts
│  │     │     │  │  │  ├─ update-voucher.command.ts
│  │     │     │  │  │  ├─ disable-voucher.command.ts
│  │     │     │  │  │  ├─ redeem-voucher.command.ts
│  │     │     │  │  │  └─ release-voucher.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ active-deal.query.ts                # The live deal on one programme, or nothing (TP-36)
│  │     │     │  │     ├─ validate-voucher.query.ts           # Whether a code may be used on this programme, and what it offers. Answers rather than throws: a quote with a bad code still has a price to report (UC-B06). No unit spec on purpose — each refusal needs a real row, so apply-a-voucher.int-spec.ts asserts them and domain/voucher.spec.ts the predicate
│  │     │     │  │     └─ voucher-usage.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  └─ prisma-promotions.repository.ts
│  │     │     │  └─ jobs/
│  │     │     │     └─ release-voucher-on-cancel.job.ts       # BookingCancelled -> give back the voucher use (UC-B06). A job and not the planned listeners.ts: TP-92 made @Job(eventQueue(...)) the one way anything consumes an event, and this is the first thing in the repository that reads one
│  │     │     ├─ booking/
│  │     │     │  ├─ booking.module.ts                         # Binds the ports to other modules' services
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # bookings.view, bookings.create, bookings.edit, bookings.cancel, bookings.export
│  │     │     │  ├─ # No listeners.ts: a confirmation is written inside the confirming transaction, never from an event (D53)
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ booking.ts +spec                       # held → pending_payment → confirmed → completed | cancelled
│  │     │     │  │  ├─ booking-ref.ts +spec                   # TP-EG11-3201
│  │     │     │  │  ├─ hold.ts +spec                          # Which statuses a hold lapses in, when, and how many seats go back
│  │     │     │  │  ├─ travellers.ts +spec                    # Adults, children, infants and single rooms
│  │     │     │  │  ├─ cancellation-policy.ts +spec           # UC-B13: the free window or the highest tier still met, never both, capped at what was paid, with the reason that decided it (D59, TP-52)
│  │     │     │  │  ├─ balance.ts +spec                       # Amount owed, and which of the two reminders is due (ported from pxRemind)
│  │     │     │  │  ├─ trip-link.ts +spec                     # The address a customer's own trip lives at, built from PUBLIC_APP_URL (TP-53)
│  │     │     │  │  ├─ price-snapshot.ts +spec                # Price and policy snapshot at booking time
│  │     │     │  │  └─ custom-route.ts +spec                  # The traveller's changes to the route
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ ports.ts                               # PricingPort, AvailabilityPort, PaymentsPort, CustomersPort, PromotionsPort, AgentsPort
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ create-booking.command.ts
│  │     │     │  │  │  ├─ expire-hold.command.ts              # Releases the seats of one lapsed hold and cancels it
│  │     │     │  │  │  ├─ hold-booking.command.ts
│  │     │     │  │  │  ├─ confirm-booking.command.ts
│  │     │     │  │  │  ├─ admin-create-booking.command.ts     # Booking taken by phone or WhatsApp
│  │     │     │  │  │  ├─ update-travellers.command.ts
│  │     │     │  │  │  ├─ add-addons.command.ts
│  │     │     │  │  │  ├─ change-date.command.ts
│  │     │     │  │  │  ├─ cancel-booking.command.ts
│  │     │     │  │  │  ├─ complete-booking.command.ts
│  │     │     │  │  │  ├─ assign-guide.command.ts
│  │     │     │  │  │  ├─ add-note.command.ts
│  │     │     │  │  │  ├─ resolve-discount-code.command.ts    # Voucher or agent coupon
│  │     │     │  │  │  ├─ send-payment-email.command.ts       # The confirmation or the receipt, into the outbox, in the caller's transaction (D53)
│  │     │     │  │  │  ├─ send-hold-expired-email.command.ts  # Tells the traveller their held seats were released, in the transaction that cancelled the booking. Not a BookingCancelled handler: pg-boss delivers at least once (UC-J01, TP-459, D53)
│  │     │     │  │  │  └─ send-balance-reminders.command.ts   # One batch of reminders; the unique index is what keeps it to one per kind
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ find-lapsed-holds.query.ts          # A batch of bookings whose hold has run out, oldest first
│  │     │     │  │     ├─ get-my-trip.query.ts                # One trip of the signed-in customer: the reference AND the customer are the lookup, so another customer's reference has nothing to return (UC-B10, TP-49, D55). Not get-booking.query.ts, which is the admin's and sees every booking
│  │     │     │  │     ├─ get-booking.query.ts
│  │     │     │  │     ├─ my-bookings.query.ts
│  │     │     │  │     ├─ admin-list-bookings.query.ts
│  │     │     │  │     ├─ booking-timeline.query.ts
│  │     │     │  │     ├─ balances-due.query.ts
│  │     │     │  │     └─ cancellation-preview.query.ts       # Refund amount before confirming. Decides nothing: it reads the terms off the booking's own snapshot (D7) and answers the same figure the cancel route will act on (TP-52)
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-booking.repository.ts
│  │     │     │  │  └─ bookings-export.csv.ts
│  │     │     │  └─ jobs/
│  │     │     │     ├─ send-balance-reminders.job.ts          # Daily. In SCHEDULED_QUEUES: nothing else chases a balance
│  │     │     │     └─ complete-finished-trips.job.ts
│  │     │     ├─ payments/
│  │     │     │  ├─ payments.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # payments.view, payments.record, payments.refund
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ payment.ts +spec
│  │     │     │  │  ├─ webhook-event.ts +spec                 # Stops a repeated event from running twice
│  │     │     │  │  ├─ refund-allocation.ts +spec             # Which payments a refund comes out of, newest first, each its own refund row (D59, TP-52)
│  │     │     │  │  └─ reconciliation.ts +spec                # UC-J05: whether the provider's figure agrees with ours, and what to credit. Three kinds of difference, and the third was found by running it: a success reporting no amount is a parse failure, not a refund, so the row's own figure is credited rather than nought (D61, TP-80)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ ports.ts                               # PaymentGateway
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ apply-payment-event.command.ts      # One provider event into rows, told or asked
│  │     │     │  │  │  ├─ create-payment-intent.command.ts
│  │     │     │  │  │  ├─ handle-webhook.command.ts
│  │     │     │  │  │  ├─ reconcile-payment.command.ts        # Asks the provider about a booking's pending payments, and answers paid, unpaid or unknown - never a boolean, because an unanswerable provider must not read as nobody paid (D47, TP-76)
│  │     │     │  │  │  ├─ cancel-trip.command.ts              # UC-B13: cancels, releases the seats and plans the refund in one transaction, then sends it. In payments and not booking for TP-76's reason: the only module allowed to see both halves without a cycle (D59, TP-52)
│  │     │     │  │  │  ├─ refund-payment.command.ts           # Still planned, not built: a refund a staff member chooses the amount of is a different decision from one a policy computes (UC-S15). TP-52's refunds go through cancel-trip.command.ts
│  │     │     │  │  │  ├─ record-manual-payment.command.ts    # Cash or transfer recorded by finance
│  │     │     │  │  │  ├─ expire-pending-payments.command.ts
│  │     │     │  │  │  ├─ save-card.command.ts
│  │     │     │  │  │  └─ delete-card.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ stale-payments.query.ts             # UC-J05: the bookings whose payments the provider never answered for, one entry each however many attempts they hold. Only a payment with a provider reference, so the seed's 75 are skipped - there is nothing to ask about (TP-80)
│  │     │     │  │     ├─ admin-list-payments.query.ts
│  │     │     │  │     ├─ payment-status.query.ts
│  │     │     │  │     └─ my-saved-cards.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-payment.repository.ts
│  │     │     │  │  └─ gateways/
│  │     │     │  │     ├─ paymob.gateway.ts +spec
│  │     │     │  │     ├─ paymob-hmac.ts +spec                # Verifies the webhook signature
│  │     │     │  │     └─ fake.gateway.ts                     # For development and tests
│  │     │     │  └─ jobs/
│  │     │     │     ├─ expire-holds.job.ts                    # UC-J01: asks the provider, then releases the seats (TP-76)
│  │     │     │     ├─ expire-kiosk-codes.job.ts
│  │     │     │     └─ reconcile-payments.job.ts              # Daily reconciliation with Paymob
│  │     │     ├─ invoicing/
│  │     │     │  ├─ invoicing.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # invoices.view, invoices.issue
│  │     │     │  ├─ listeners.ts                              # Planned as PaymentSucceeded -> invoice. Not built and deliberately not: pg-boss delivers at least once, so a handler that writes a numbered document can be handed the same event twice. The invoice is issued by a call inside the confirming transaction instead, which payment_events.provider_event_id already guards (D31 §3, TP-371, same reading as TP-53's email). A refund's credit note is TP-51's and may yet be an event, because nothing guards it
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ invoice-figures.ts +spec               # Planned as invoice.ts. What a booking's invoice says, from the booking's own typed columns and never from priceSnapshot: the trip line is the remainder, so the lines always add up to what was charged (TP-371)
│  │     │     │  │  ├─ invoice-number.ts +spec                # Yearly sequence: the prototype's TPI-<year>-<seq> scheme, and deliberately not its Math.max(...used) + 1 arithmetic (TP-371)
│  │     │     │  │  ├─ vat.ts +spec                           # Not built. invoices.vat_minor is 0 and D11 — whether Egypt's e-invoicing and its tax treatment reach a tour package — is open; a rate written here would be a tax ruling made in a domain file
│  │     │     │  │  └─ credit-note.ts +spec                   # One negative line against an invoice, capped at what that invoice has left to credit. Its own TPC series, so a credit note is never counted as a sale in the TPI sequence (TP-51, D57)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ invoice-counter.ts                     # The one allocator both issuing commands number from. Extracted from issue-invoice.command.ts when the credit note needed it: two copies of a counter is one counter and one duplicate number (TP-51)
│  │     │     │  │  ├─ ports.ts                               # The only thing an invoicing authority is ever spoken to through, carrying none of its vocabulary. D31 §3's seam, so adding the ETA (D11) is an adapter and a line in the module, not a rewrite (TP-371)
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ issue-invoice.command.ts            # Takes the caller's transaction: the invoice commits with the sale that made it or not at all, and the counter row it numbers itself from is locked until that commit (D31 §3, TP-371)
│  │     │     │  │  │  ├─ submit-invoices.command.ts          # Hands every unsubmitted invoice to the port, one transaction each. Separate from issuing so an authority's portal can never be on the end of a transaction confirming somebody's booking — D36's argument, one table over (TP-371)
│  │     │     │  │  │  ├─ issue-credit-note.command.ts        # Takes the caller's transaction, like issue-invoice: a credit note commits with the refund that caused it or not at all. Numbered from TPC (TP-51, D57)
│  │     │     │  │  │  └─ regenerate-pdf.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ my-invoices.query.ts                # The customer's own invoices, newest first, each with its credit notes nested under it rather than listed beside it (TP-51)
│  │     │     │  │     ├─ get-invoice.query.ts                # One document, with the customer in the lookup rather than checked after it — and a 404, never a 403, because an invoice number is a sequence (TP-51, D55)
│  │     │     │  │     └─ admin-list-invoices.query.ts
│  │     │     │  ├─ jobs/
│  │     │     │  │  └─ submit-invoices.job.ts                 # Every five minutes. Load-bearing, so it is in SCHEDULED_QUEUES: nothing compensates for it (TP-371)
│  │     │     │  └─ infrastructure/
│  │     │     │     ├─ noop.submission.ts +spec               # Submits nothing, successfully — D31 §3's adapter at launch. Production until D11 closes, not a test stub, which is why it has a spec of its own
│  │     │     │     ├─ prisma-invoice.repository.ts           # Not built. Every query and command here reads Prisma directly, as every other module in this repository does; a repository class in front of one table is indirection with no second implementation behind it (TP-51)
│  │     │     │     └─ pdf/
│  │     │     │        ├─ fonts.ts                            # Registers the embedded font once. With no embedded font @react-pdf/renderer draws Arabic as boxes (TP-51, D29)
│  │     │     │        ├─ fonts/
│  │     │     │        │  ├─ Cairo-Regular.ttf
│  │     │     │        │  ├─ Cairo-Bold.ttf
│  │     │     │        │  ├─ OFL.txt                          # The licence the font ships under, which is the condition of redistributing it
│  │     │     │        │  └─ README.md                        # Why a font is committed here, why Cairo, and why the static cuts rather than the variable file
│  │     │     │        ├─ invoice-pdf.renderer.tsx            # Planned as .ts; it is JSX, so it is .tsx. Its spec is .spec.ts — it reads font files and PDF bytes and has no JSX of its own
│  │     │     │        ├─ invoice-pdf.renderer.spec.ts
│  │     │     │        └─ invoice.template.tsx                # EN and AR. direction: 'rtl' is declared by the library and does nothing, so the Arabic page is mirrored with row-reverse and start/end (TP-51)
│  │     │     ├─ customers/
│  │     │     │  ├─ customers.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # customers.view, customers.edit, customers.contacts, customers.block
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ customer.ts +spec
│  │     │     │  │  ├─ egyptian-phone.ts +spec                # Normalizes Egyptian mobile numbers
│  │     │     │  │  ├─ travel-document.ts +spec               # Passport and ID (encrypted)
│  │     │     │  │  ├─ consent.ts +spec                       # WhatsApp and newsletter consent
│  │     │     │  │  ├─ email.ts +spec                         # One spelling per account: the unique index is case-sensitive
│  │     │     │  │  ├─ password.ts +spec                      # Eight characters and nothing else asked of it (D38)
│  │     │     │  │  ├─ reset-code.ts +spec                    # The six-digit reset code (D36, D54); the sign-in link is not ported (D38). Planned as reset-token.ts, renamed because every export in it says code and the row it describes is the token
│  │     │     │  │  └─ sign-in-window.ts +spec                # Five failures in fifteen minutes, and how long is left (D19)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ sign-in-attempts.service.ts            # Counts the wrong answers in a table, so the count holds across instances (D19)
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ find-or-create-customer.command.ts
│  │     │     │  │  │  ├─ create-account.command.ts           # Called at the end of booking, and by POST /auth/register
│  │     │     │  │  │  ├─ sign-in.command.ts                  # Email and password, with one refusal for every reason (UC-B09)
│  │     │     │  │  │  ├─ request-password-reset.command.ts
│  │     │     │  │  │  ├─ reset-password.command.ts
│  │     │     │  │  │  ├─ update-profile.command.ts
│  │     │     │  │  │  ├─ add-document.command.ts
│  │     │     │  │  │  ├─ set-consent.command.ts
│  │     │     │  │  │  ├─ block-customer.command.ts
│  │     │     │  │  │  ├─ merge-customers.command.ts
│  │     │     │  │  │  ├─ export-my-data.command.ts
│  │     │     │  │  │  └─ delete-my-data.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ me.query.ts
│  │     │     │  │     ├─ admin-list-customers.query.ts
│  │     │     │  │     └─ customer-360.query.ts               # Bookings, payments, points and messages
│  │     │     │  ├─ jobs/
│  │     │     │  │  └─ expire-sign-in-attempts.job.ts         # Hourly: the rows are hashes of addresses from a public form (D19, Law 151 of 2020)
│  │     │     │  └─ infrastructure/
│  │     │     │     ├─ prisma-customer.repository.ts
│  │     │     │     └─ customer-session.store.ts
│  │     │     ├─ reviews/
│  │     │     │  ├─ reviews.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # reviews.moderate
│  │     │     │  ├─ listeners.ts                              # BookingCompleted -> ask for a review
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ review.ts +spec                        # Only travellers who completed the trip can review
│  │     │     │  │  ├─ rating.ts +spec                        # Average, and a New badge when there are no reviews (TP-37)
│  │     │     │  │  └─ visible-reviews.ts                     # Not hidden, and a rating of 1 to 5; tested in rating.spec.ts (TP-37)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ request-review.command.ts
│  │     │     │  │  │  ├─ submit-review.command.ts
│  │     │     │  │  │  ├─ reply-to-review.command.ts
│  │     │     │  │  │  ├─ hide-review.command.ts
│  │     │     │  │  │  ├─ feature-review.command.ts
│  │     │     │  │  │  └─ like-review.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ programme-reviews.query.ts          # By programme id: the catalogue checks the slug (TP-37)
│  │     │     │  │     ├─ programme-ratings.query.ts          # One statement for a whole page of programmes (TP-37)
│  │     │     │  │     └─ admin-list-reviews.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     └─ prisma-review.repository.ts
│  │     │     ├─ agents/
│  │     │     │  ├─ agents.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # agents.view, agents.approve, commissions.adjust, payouts.manage, fraud.review
│  │     │     │  ├─ listeners.ts                              # BookingConfirmed -> pending commission, BookingCancelled -> reverse commission
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ agent-application.ts +spec             # Application stages and KYC
│  │     │     │  │  ├─ agent.ts +spec                         # pending | active | frozen | closed, and sub-agents
│  │     │     │  │  ├─ attribution.ts +spec                   # Code, then link, then account, within a set window
│  │     │     │  │  ├─ commission.ts +spec                    # Rate or net price, and the payout release rule
│  │     │     │  │  ├─ self-referral.ts +spec
│  │     │     │  │  ├─ fraud-score.ts +spec
│  │     │     │  │  └─ payout.ts +spec                        # Minimum, exchange rate and batches
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ ports.ts                               # CustomersPort for the self-referral check
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ submit-application.command.ts
│  │     │     │  │  │  ├─ request-more-info.command.ts
│  │     │     │  │  │  ├─ approve-application.command.ts
│  │     │     │  │  │  ├─ reject-application.command.ts
│  │     │     │  │  │  ├─ agent-sign-in.command.ts
│  │     │     │  │  │  ├─ agent-verify-2fa.command.ts
│  │     │     │  │  │  ├─ reset-agent-password.command.ts
│  │     │     │  │  │  ├─ create-coupon.command.ts
│  │     │     │  │  │  ├─ update-coupon.command.ts
│  │     │     │  │  │  ├─ track-click.command.ts
│  │     │     │  │  │  ├─ resolve-referral.command.ts
│  │     │     │  │  │  ├─ accrue-commission.command.ts
│  │     │     │  │  │  ├─ approve-commissions.command.ts
│  │     │     │  │  │  ├─ adjust-commission.command.ts
│  │     │     │  │  │  ├─ reverse-commission.command.ts
│  │     │     │  │  │  ├─ request-payout.command.ts
│  │     │     │  │  │  ├─ create-payout-batch.command.ts
│  │     │     │  │  │  ├─ export-payout-batch.command.ts
│  │     │     │  │  │  ├─ mark-batch-paid.command.ts
│  │     │     │  │  │  ├─ freeze-agent.command.ts
│  │     │     │  │  │  └─ send-agent-notice.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ agent-dashboard.query.ts            # Clicks, bookings and earnings
│  │     │     │  │     ├─ my-commissions.query.ts
│  │     │     │  │     ├─ my-payouts.query.ts
│  │     │     │  │     ├─ my-links.query.ts
│  │     │     │  │     ├─ application-status.query.ts
│  │     │     │  │     ├─ admin-list-applications.query.ts
│  │     │     │  │     ├─ admin-list-agents.query.ts
│  │     │     │  │     ├─ admin-agent-detail.query.ts
│  │     │     │  │     ├─ fraud-flags.query.ts
│  │     │     │  │     └─ agents-ranking.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-agent.repository.ts
│  │     │     │  │  ├─ prisma-commission.repository.ts
│  │     │     │  │  └─ payout-export.csv.ts                   # Transfer file for the bank
│  │     │     │  └─ jobs/
│  │     │     │     ├─ release-commissions.job.ts
│  │     │     │     └─ fraud-scan.job.ts
│  │     │     ├─ loyalty/
│  │     │     │  ├─ loyalty.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # loyalty.edit, points.adjust
│  │     │     │  ├─ listeners.ts                              # BookingCompleted and ReviewSubmitted -> points, BookingCancelled -> take points back
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ tier.ts +spec
│  │     │     │  │  ├─ points-rules.ts +spec                  # 20 points = 1 USD, as in the prototype
│  │     │     │  │  ├─ points-ledger.ts +spec
│  │     │     │  │  ├─ wallet-ledger.ts +spec
│  │     │     │  │  └─ reward.ts +spec
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ award-points.command.ts
│  │     │     │  │  │  ├─ spend-points.command.ts
│  │     │     │  │  │  ├─ adjust-points.command.ts
│  │     │     │  │  │  ├─ redeem-reward.command.ts
│  │     │     │  │  │  ├─ credit-wallet.command.ts
│  │     │     │  │  │  ├─ debit-wallet.command.ts
│  │     │     │  │  │  ├─ upsert-tier.command.ts
│  │     │     │  │  │  └─ upsert-reward.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ my-loyalty.query.ts
│  │     │     │  │     ├─ my-wallet.query.ts
│  │     │     │  │     ├─ rewards-catalog.query.ts
│  │     │     │  │     └─ admin-loyalty-overview.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     └─ prisma-loyalty.repository.ts
│  │     │     ├─ messaging/
│  │     │     │  ├─ messaging.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # inbox.view, inbox.reply, inbox.assign
│  │     │     │  ├─ listeners.ts                              # WhatsAppReply and AiHandedOff -> conversation in the inbox
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ enquiry.ts +spec                       # UC-W08's bounds and its window: how long a message may be, how many an address may send, and how long is left from the oldest one still inside it (TP-40)
│  │     │     │  │  ├─ thread.ts +spec                        # Kinds, statuses and assignment
│  │     │     │  │  └─ message.ts +spec
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ submit-enquiry.command.ts           # UC-W08. The row and its email in one transaction, and a refusal when no address is configured to receive it (D71)
│  │     │     │  │  │  ├─ start-thread.command.ts             # Visitor or customer
│  │     │     │  │  │  ├─ send-message.command.ts
│  │     │     │  │  │  ├─ assign-thread.command.ts
│  │     │     │  │  │  ├─ close-thread.command.ts
│  │     │     │  │  │  ├─ reopen-thread.command.ts
│  │     │     │  │  │  ├─ mark-read.command.ts
│  │     │     │  │  │  └─ link-booking.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ my-threads.query.ts
│  │     │     │  │     ├─ inbox.query.ts                      # mine | unassigned | open
│  │     │     │  │     └─ thread-detail.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     ├─ prisma-thread.repository.ts
│  │     │     │     └─ realtime.publisher.ts                  # Publishes new messages to the portals' live connections
│  │     │     ├─ ai/
│  │     │     │  ├─ ai.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # ai-chats.view, ai.builder
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ chat-session.ts +spec
│  │     │     │  │  ├─ trip-plan.ts +spec                     # Shape of the plan the model suggests
│  │     │     │  │  ├─ guardrails.ts +spec                    # Allowed topics and limits
│  │     │     │  │  └─ usage-budget.ts +spec                  # Cost limit per visitor and per day
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ ports.ts                               # LlmPort, CatalogPort, PricingPort, BookingPort, MessagingPort
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ ask.command.ts
│  │     │     │  │  │  ├─ build-trip-plan.command.ts
│  │     │     │  │  │  ├─ explore-city.command.ts
│  │     │     │  │  │  ├─ generate-programme-draft.command.ts  # AI builder in the admin
│  │     │     │  │  │  ├─ hand-off-to-team.command.ts
│  │     │     │  │  │  └─ book-plan.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ admin-ai-chats.query.ts
│  │     │     │  │     ├─ chat-detail.query.ts
│  │     │     │  │     └─ usage-report.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     ├─ claude.client.ts                       # The key stays on the server only
│  │     │     │     ├─ answer-cache.ts
│  │     │     │     ├─ prisma-ai-chat.repository.ts
│  │     │     │     ├─ prompts/
│  │     │     │     │  ├─ system.md
│  │     │     │     │  ├─ planner.md
│  │     │     │     │  ├─ city-guide.md
│  │     │     │     │  └─ programme-builder.md
│  │     │     │     └─ tools/
│  │     │     │        ├─ search-programmes.tool.ts
│  │     │     │        ├─ get-places.tool.ts
│  │     │     │        └─ price-plan.tool.ts                  # The API prices the plan, not the model
│  │     │     ├─ notifications/
│  │     │     │  ├─ notifications.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ template-key.ts +spec                  # The six templates, the four statuses and the three subject kinds. The spec asserts each list equals the Prisma enum
│  │     │     │  │  ├─ recipient.ts +spec                     # Who it goes to and in which language, decided when the row is written and not when it is sent
│  │     │     │  │  └─ retry.ts +spec                         # Four attempts and the waits between them: 1 minute, 5, 15, then failed — a row somebody can see
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ notify.command.ts                   # Writes the message into the outbox inside the caller's transaction, and sends nothing
│  │     │     │  │  │  ├─ dispatch-outbox.command.ts +spec    # Claims the due messages in one statement, renders and sends. FOR UPDATE SKIP LOCKED, so two workers never send one message twice
│  │     │     │  │  │  ├─ record-bounce.command.ts            # Marks the message a bounce names, found by provider_message_id. Only a bounce; an open is tracking nobody asked for (TP-53)
│  │     │     │  │  │  ├─ mark-read.command.ts                # v1.1.0: in-app notifications, which the outbox does not carry
│  │     │     │  │  │  └─ mark-all-read.command.ts            # v1.1.0
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ my-notifications.query.ts           # v1.1.0
│  │     │     │  │     └─ unread-count.query.ts               # v1.1.0
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ channels/                              # v1.4.0: WhatsApp and in-app. D36 ships one channel, so there is no channel abstraction and no channel.ts in domain
│  │     │     │  │  │  ├─ whatsapp.channel.ts
│  │     │     │  │  │  └─ in-app.channel.ts
│  │     │     │  │  └─ templates/                             # React Email, every one of them in English and Arabic
│  │     │     │  │     ├─ index.ts                            # The registry and renderEmail. The spec asserts it answers for every template the outbox stores
│  │     │     │  │     ├─ template.ts                         # What a template is: it parses its own payload, because the payload arrives out of a jsonb column
│  │     │     │  │     ├─ templates.spec.ts                   # Every template in every language: a subject, a body, the right direction, no undefined, and the Arabic is really Arabic
│  │     │     │  │     ├─ layout.tsx                          # lang and dir on html, inline styles, one column. A mail client strips a stylesheet and honours neither a class nor a wrapper's dir
│  │     │     │  │     ├─ booking-confirmed.tsx
│  │     │     │  │     ├─ payment-receipt.tsx
│  │     │     │  │     ├─ balance-due.tsx                     # Both of BalanceReminder's kinds, soon and due, in the prototype's own words
│  │     │     │  │     ├─ seat-available.tsx
│  │     │     │  │     ├─ sign-in-link.tsx
│  │     │     │  │     ├─ password-reset-code.tsx             # UC-B16: six digits in the body, and a button that carries only the address of the form (D54)
│  │     │     │  │     ├─ hold-expired.tsx
│  │     │     │  │     ├─ enquiry-received.tsx                # UC-W08, and the first template written for the team rather than a customer: audience="staff" and a mailto that replies to the visitor (TP-40)
│  │     │     │  │     ├─ review-request.tsx                  # v1.5.0
│  │     │     │  │     └─ agent-approved.tsx                  # v1.2.0
│  │     │     │  └─ jobs/
│  │     │     │     └─ dispatch-outbox.job.ts                 # Every minute. In SCHEDULED_QUEUES and not with the sweeps: nothing compensates if it stops
│  │     │     ├─ whatsapp/
│  │     │     │  ├─ whatsapp.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # whatsapp.templates, whatsapp.campaigns
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ template.ts +spec                      # Meta categories, variables and approval status
│  │     │     │  │  ├─ opt-in.ts +spec                        # STOP keyword and consent rules
│  │     │     │  │  └─ send-rate.ts +spec
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ ports.ts                               # CustomersPort for consent
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ create-template.command.ts
│  │     │     │  │  │  ├─ submit-template.command.ts
│  │     │     │  │  │  ├─ sync-template-status.command.ts
│  │     │     │  │  │  ├─ send-template-message.command.ts
│  │     │     │  │  │  ├─ create-campaign.command.ts
│  │     │     │  │  │  ├─ schedule-campaign.command.ts
│  │     │     │  │  │  ├─ send-campaign-batch.command.ts
│  │     │     │  │  │  ├─ handle-incoming.command.ts
│  │     │     │  │  │  └─ handle-status.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ templates.query.ts
│  │     │     │  │     ├─ campaigns.query.ts
│  │     │     │  │     └─ campaign-stats.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ whatsapp-cloud.client.ts
│  │     │     │  │  ├─ webhook-signature.ts +spec
│  │     │     │  │  └─ prisma-whatsapp.repository.ts
│  │     │     │  └─ jobs/
│  │     │     │     └─ campaign-sender.job.ts
│  │     │     ├─ marketing/
│  │     │     │  ├─ marketing.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # broadcasts.send, campaigns.edit
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ audience.ts +spec                      # Upcoming trips, past travellers, country, language
│  │     │     │  │  ├─ broadcast.ts +spec
│  │     │     │  │  └─ campaign.ts +spec                      # UTM
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ create-broadcast.command.ts
│  │     │     │  │  │  ├─ schedule-broadcast.command.ts
│  │     │     │  │  │  ├─ send-broadcast.command.ts
│  │     │     │  │  │  ├─ create-campaign.command.ts
│  │     │     │  │  │  ├─ update-campaign.command.ts
│  │     │     │  │  │  ├─ record-ad-spend.command.ts
│  │     │     │  │  │  ├─ subscribe.command.ts
│  │     │     │  │  │  ├─ confirm-subscription.command.ts
│  │     │     │  │  │  └─ unsubscribe.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ broadcasts.query.ts
│  │     │     │  │     ├─ campaign-performance.query.ts       # Visits -> bookings -> revenue vs cost
│  │     │     │  │     └─ audience-preview.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  └─ prisma-marketing.repository.ts
│  │     │     │  └─ jobs/
│  │     │     │     └─ scheduled-broadcasts.job.ts
│  │     │     ├─ analytics/
│  │     │     │  ├─ analytics.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # visitors.view
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ visit.ts +spec                         # Excludes bots and staff
│  │     │     │  │  ├─ visit-event.ts +spec
│  │     │     │  │  └─ attribution-touch.ts +spec             # UTM
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ track-visit.command.ts
│  │     │     │  │  │  └─ track-event.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ visitors-overview.query.ts
│  │     │     │  │     ├─ live-visitors.query.ts
│  │     │     │  │     ├─ funnel.query.ts                     # View -> pick -> book
│  │     │     │  │     ├─ sources.query.ts
│  │     │     │  │     ├─ devices.query.ts
│  │     │     │  │     ├─ countries.query.ts
│  │     │     │  │     └─ sessions.query.ts
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-analytics.repository.ts
│  │     │     │  │  ├─ geo-ip.ts
│  │     │     │  │  └─ user-agent-parser.ts
│  │     │     │  └─ jobs/
│  │     │     │     ├─ rollup-daily-stats.job.ts
│  │     │     │     └─ purge-old-visits.job.ts
│  │     │     ├─ reporting/
│  │     │     │  ├─ reporting.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # reports.view, reports.export, expenses.edit
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ profitability.ts +spec                 # Revenue - add-on cost - commissions - expenses
│  │     │     │  │  └─ period.ts +spec
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ record-expense.command.ts
│  │     │     │  │  │  ├─ update-expense.command.ts
│  │     │     │  │  │  └─ delete-expense.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ overview-kpis.query.ts              # Admin Overview screen
│  │     │     │  │     ├─ sales-report.query.ts
│  │     │     │  │     ├─ profitability-report.query.ts
│  │     │     │  │     ├─ addons-report.query.ts
│  │     │     │  │     ├─ agents-report.query.ts
│  │     │     │  │     ├─ payments-report.query.ts
│  │     │     │  │     └─ discounts-report.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     ├─ prisma-expense.repository.ts
│  │     │     │     ├─ csv-exporter.ts
│  │     │     │     └─ read-models/                           # Read-only from SQL views
│  │     │     │        ├─ sales.read-model.ts
│  │     │     │        ├─ profitability.read-model.ts
│  │     │     │        ├─ addons.read-model.ts
│  │     │     │        └─ agents.read-model.ts
│  │     │     ├─ iam/
│  │     │     │  ├─ iam.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # team.view, team.invite, roles.edit
│  │     │     │  ├─ permission-catalog.ts                     # Collects permissions.ts from every module
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ staff.ts +spec
│  │     │     │  │  ├─ role.ts +spec                          # owner, manager, planner, finance, support
│  │     │     │  │  ├─ permission.ts +spec
│  │     │     │  │  ├─ password-policy.ts +spec
│  │     │     │  │  ├─ totp.ts +spec                          # 2FA: RFC 6238, all six of its own test vectors, and the replay guard (TP-54)
│  │     │     │  │  ├─ lockout.ts +spec                       # Five wrong passwords and the account is locked, not cooled off (TP-54)
│  │     │     │  │  ├─ challenge.ts +spec                     # The five-minute token between the password and the code, stored as a hash (TP-54)
│  │     │     │  │  ├─ role-grid.ts +spec                     # The sixteen levels a role reaches, and the only place that turns them into permission codes and back. grantableLevels reads what the catalogue actually holds, so the editor offers a level the database can store; gridWithin is the prototype's aclWithin, which is what stops a manager granting themselves more than they hold (TP-72)
│  │     │     │  │  ├─ team.ts +spec                          # What one staff member may do to another: not yourself, not the last owner, and never a role that reaches further than your own (TP-72)
│  │     │     │  │  └─ invite.ts +spec                        # The seven-day invitation token, 32 random bytes stored as a SHA-256 hash exactly as a session is (TP-72)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ start-staff-sign-in.command.ts +spec  # Planned as sign-in.command.ts. Answers a challenge, not a session (TP-54)
│  │     │     │  │  │  ├─ complete-staff-sign-in.command.ts +spec  # Planned as verify-2fa.command.ts (TP-54)
│  │     │     │  │  │  ├─ enable-2fa.command.ts
│  │     │     │  │  │  ├─ sign-out.command.ts
│  │     │     │  │  │  ├─ invite-staff.command.ts +spec       # Writes the row, the invitation and the audit entry in one transaction; the account exists as invited with passwordHash '!' so nothing argon2 produces can sign in as it (TP-72)
│  │     │     │  │  │  ├─ accept-invite.command.ts +spec      # Spends the link, takes the password and the first authenticator code together, and only then is the account active (TP-72)
│  │     │     │  │  │  ├─ request-password-reset.command.ts
│  │     │     │  │  │  ├─ reset-password.command.ts
│  │     │     │  │  │  ├─ update-staff.command.ts             # Planned as change-role.command.ts, which names one of the four things it does: the name, the role, the grid and the unlock (TP-72)
│  │     │     │  │  │  ├─ disable-staff.command.ts +spec      # Ends every session the person holds, in the same transaction (TP-72)
│  │     │     │  │  │  ├─ create-role.command.ts
│  │     │     │  │  │  ├─ set-role-permissions.command.ts +spec  # Planned as update-role-permissions.command.ts. It replaces the whole grid, which is what PUT means and what set says (TP-72)
│  │     │     │  │  │  └─ revoke-sessions.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ me.query.ts +spec                   # Who is signed in, with the grid its role reaches and the role's own translated name (TP-54)
│  │     │     │  │     ├─ list-staff.query.ts                 # Everyone, with the grid their role reaches. Never a hash, a secret or a token (TP-72)
│  │     │     │  │     ├─ list-roles.query.ts                 # Every role, and what each section can be granted, for the editor (TP-72)
│  │     │     │  │     ├─ active-owners.ts                    # Not a query file by the convention: one function two commands need, because the last owner may not be disabled or demoted (TP-72)
│  │     │     │  │     └─ my-permissions.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     ├─ argon2.hasher.ts
│  │     │     │     ├─ staff-session.store.ts
│  │     │     │     └─ prisma-iam.repository.ts
│  │     │     ├─ audit/
│  │     │     │  ├─ audit.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # Deliberately not built: the permission is settings.audit and it lives in packages/shared access/catalog.ts with every other one, because a code is part of the API contract and one list is what stops two modules claiming it. The prototype puts the audit log in the Settings hub, so it needs no seventeenth section; sectionOf refused the invented audit.view at import. modules/settings has no permissions.ts either, for the same reason (TP-461)
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ audit-entry.ts +spec
│  │     │     │  │  ├─ redaction.ts +spec                     # Masks sensitive fields in the log
│  │     │     │  │  └─ audit-cursor.ts +spec                  # The opaque cursor a page carries: base64url of createdAt and id. Refuses anything that is not one of ours, as D51's one field shape (TP-75)
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  └─ record-audit.command.ts +spec       # Takes the caller's transaction, so the row commits with the change it describes (D36). Masks on the way in
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ audit-log.query.ts +spec            # Keyset paging by (createdAt, id), newest first, limit + 1 to find the next page without counting. Resolves staff names in one second query, because actorId is not a foreign key (TP-75)
│  │     │     │  │     └─ entity-history.query.ts             # Deliberately not built: one record's history is audit-log.query.ts with entity and entityId, which is the filter UC-S23 already asks for. A second query would be a second opinion about the same rows (TP-75)
│  │     │     │  ├─ infrastructure/
│  │     │     │  │  ├─ prisma-audit.repository.ts             # Deliberately not built: no module in this codebase uses a repository, and one here would be a layer between a command and a single insert (TP-461)
│  │     │     │  │  └─ audit.interceptor.ts +spec             # Records every admin write automatically. Provided by AuditModule and applied by the admin portal, never globally (TP-54): globally it would record the website's and the client dashboard's bodies too
│  │     │     │  └─ jobs/
│  │     │     │     └─ archive-old-entries.job.ts
│  │     │     ├─ settings/
│  │     │     │  ├─ settings.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # settings.view, settings.edit
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ setting-keys.ts +spec                  # Typed list of settings; never any secrets here
│  │     │     │  │  ├─ contact.ts +spec                       # How to reach the team, as the website publishes it. One line each, because a settings row is free text and a newline in an address breaks a header (TP-40)
│  │     │     │  │  ├─ payment-terms.ts +spec                 # The deposit, the balance window and the reminder window, and how a programme's own figures resolve against the company's. paymentTermsOf uses ?? and not ||, so 0 is a figure and null is an absence - a programme really can ask for no deposit (D72, TP-58). Here and not in pricing, because settings imports nothing and anything that has to read one can import it
│  │     │     │  │  └─ feature-flags.ts +spec
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ update-settings.command.ts          # With version
│  │     │     │  │  │  └─ toggle-feature.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ public-settings.query.ts            # The safe subset for the website
│  │     │     │  │     ├─ contact-details.query.ts            # The four public ways to reach the team, and the address enquiries are delivered to. The portal is what drops the second (TP-40)
│  │     │     │  │     ├─ company-terms.query.ts              # What the company asks for up front, when it asks for the rest, and when it reminds (D72). Three rows, no join and no cache, for the reason enabled-currencies.query.ts gives: a figure changed in the Admin has to reach the next quote anybody asks for
│  │     │     │  │     └─ admin-settings.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     ├─ prisma-settings.repository.ts
│  │     │     │     └─ settings.cache.ts
│  │     │     ├─ cms/
│  │     │     │  ├─ cms.module.ts
│  │     │     │  ├─ index.ts
│  │     │     │  ├─ permissions.ts                            # content.edit, content.publish
│  │     │     │  ├─ domain/
│  │     │     │  │  ├─ text-key.ts +spec                      # website | booking | payment | app
│  │     │     │  │  ├─ home-layout.ts +spec                   # hero, trust, strip, places, featured, pillars, why, deals, stats, how, quote
│  │     │     │  │  ├─ page.ts +spec                          # The ten written pages and the blocks each is made of, in the prototype's own names (design/site-layout.js PAGES). photo, roles and form are deliberately absent: MediaAsset reaches no page, the open roles have no copy at all, and the contact form is TP-40 — a section the API sends and nothing draws is a gap with nothing saying why (TP-38, D70)
│  │     │     │  │  └─ post.ts +spec
│  │     │     │  ├─ application/
│  │     │     │  │  ├─ commands/
│  │     │     │  │  │  ├─ update-texts.command.ts
│  │     │     │  │  │  ├─ reset-text.command.ts
│  │     │     │  │  │  ├─ update-home-layout.command.ts
│  │     │     │  │  │  ├─ upsert-page.command.ts
│  │     │     │  │  │  ├─ publish-page.command.ts
│  │     │     │  │  │  ├─ upsert-post.command.ts
│  │     │     │  │  │  ├─ publish-post.command.ts
│  │     │     │  │  │  └─ unpublish-post.command.ts
│  │     │     │  │  └─ queries/
│  │     │     │  │     ├─ texts.query.ts
│  │     │     │  │     ├─ home-layout.query.ts
│  │     │     │  │     ├─ get-page.query.ts                   # The page's blocks and every text on it, keyed as the row is keyed (<slug>.<what>) so one text never has two names. A draft answers null and the website turns that into its 404; Arabic falls back to the English, which is tour-i18n.js's own rule (TP-38, D70)
│  │     │     │  │     ├─ list-posts.query.ts
│  │     │     │  │     └─ get-post.query.ts
│  │     │     │  └─ infrastructure/
│  │     │     │     └─ prisma-cms.repository.ts
│  │     │     └─ media/
│  │     │        ├─ media.module.ts
│  │     │        ├─ index.ts
│  │     │        ├─ permissions.ts                            # Not built, and deliberately: media is not one of the sixteen sections in packages/shared/src/access/catalog.ts, so media.upload cannot be declared at all. Uploading is part of editing the programme it is for, and programmes.edit is what the route asks for (TP-56, D66)
│  │     │        ├─ domain/
│  │     │        │  ├─ media-asset.ts +spec
│  │     │        │  └─ upload-policy.ts +spec                 # Types and size; public vs private files such as passports. The declared content type is a hint and the magic bytes are the truth, so a renamed .exe is refused by what it is rather than by what it is called; no SVG, because an SVG is a document that can carry script (TP-56, D66)
│  │     │        ├─ application/
│  │     │        │  ├─ commands/
│  │     │        │  │  ├─ upload-image.command.ts             # The bytes come through the API, not a presigned link: a direct upload means the browser decides what is stored, and nothing between it and the bucket reads the first eight bytes. Planned as create-upload-url + confirm-upload, which is that design (TP-56, D66)
│  │     │        │  │  ├─ update-alt.command.ts
│  │     │        │  │  └─ delete-asset.command.ts
│  │     │        │  └─ queries/
│  │     │        │     ├─ media-library.query.ts
│  │     │        │     ├─ stored-images.query.ts              # Which of these asset ids exist, asked inside the caller's transaction. It is here and not in catalog, because this module owns media_assets and a second module reading the table is a second owner of it (TP-56, D66)
│  │     │        │     └─ signed-download-url.query.ts        # For private documents
│  │     │        ├─ infrastructure/
│  │     │        │  ├─ prisma-media.repository.ts
│  │     │        │  └─ image-processor.ts                     # One stored size, not several, and no WebP: a catalogue photograph is read by <img> with its own width and height, and a second size is a second thing to keep in step with nothing reading it. It turns the picture the way the camera recorded it and strips every other piece of metadata, because a phone photograph carries where it was taken (TP-56, D66, Law 151 of 2020)
│  │     │        └─ jobs/
│  │     │           ├─ process-image.job.ts
│  │     │           └─ cleanup-orphans.job.ts
│  │     └─ test/
│  │        ├─ setup/
│  │        │  ├─ test-app.ts                                  # Starts the real app on a real port and talks to it over fetch; one cookie jar per browser
│  │        │  ├─ quote.ts                                     # Agrees a price before a booking is sent, so every booking suite asks for one in one place (TP-369)
│  │        │  └─ factories/
│  │        │     ├─ programme.factory.ts
│  │        │     ├─ departure.factory.ts
│  │        │     ├─ customer.factory.ts
│  │        │     ├─ booking.factory.ts
│  │        │     ├─ staff.factory.ts
│  │        │     └─ agent.factory.ts
│  │        ├─ integration/
│  │        │  ├─ customer-register.int-spec.ts                # UC-B15: refused before anything is saved, and the consent row (TP-431)
│  │        │  ├─ customer-sign-in.int-spec.ts                 # UC-B09: the session is a row and revoking it ends that device (TP-319)
│  │        │  ├─ sign-in-rate-limit.int-spec.ts               # UC-B09: the sixth wrong password is refused, per address and per IP (TP-93)
│  │        │  ├─ events-and-jobs.int-spec.ts                  # An event rolls back with its transaction; a job retries, then dead-letters (TP-92)
│  │        │  ├─ expire-holds.int-spec.ts                     # UC-J01: the provider is asked, then the seats go back (TP-76, TP-299)
│  │        │  ├─ child-takes-a-seat.int-spec.ts               # D48: a child takes a seat, and the two paths agree (TP-453)
│  │        │  ├─ stored-quote.int-spec.ts                     # TP-369: the price a visitor saw is the price they are charged, or they are refused (D49)
│  │        │  ├─ photographs.int-spec.ts                      # TP-452: a city and a place carry a photograph, and moving one variable moves every address
│  │        │  ├─ edit-days-photos-and-policies.int-spec.ts    # UC-S03: the days, the gallery and the policy each save against the version they were opened on, an upload is refused by what the file is, and a photograph nobody has stored cannot be shown (TP-56)
│  │        │  ├─ set-prices-and-deals.int-spec.ts             # UC-S05: the preview prices rules the database does not hold and writes none of them, the deal keeps its seats_sold across a save, a programme's own deposit overrides the company's while an empty one follows it, and a viewer may read all of it and write none of it (TP-58, TP-328). It captures the company's settings rows in beforeAll and puts back exactly what it found - deleting a row it overwrote is a second change, not a cleanup
│  │        │  ├─ manage-departures-and-seats.int-spec.ts      # UC-S04: a saved schedule generates its own dates and never one inside a blackout, the seats cannot go under what is sold, a live offer holds its seats against the public count, and a viewer may read all of it and write none of it (TP-57, TP-327)
│  │        │  ├─ field-problems.int-spec.ts                   # TP-454: a pipe, a domain rule and a unique index all answer the same details.fields
│  │        │  ├─ apply-a-voucher.int-spec.ts                  # UC-B06: the discount is shown, each refusal says why, the last use is taken once however many bookings race for it, and a cancellation gives it back (TP-46)
│  │        │  ├─ departures-group-size.int-spec.ts            # UC-B02: a date with room for the coach but not for this party (TP-42)
│  │        │  ├─ programme-addons.int-spec.ts                 # UC-B03: which extras are offered, and what each one adds to the price (TP-43)
│  │        │  ├─ customer-match.int-spec.ts                   # UC-B04: one spelling of an address and one of a number, whichever way they were typed (TP-44)
│  │        │  ├─ pay-the-deposit.int-spec.ts                  # UC-B05: the deposit is offered once, and the rest is the balance (TP-45)
│  │        │  ├─ currency-switch.int-spec.ts                  # UC-W07: one row enables a currency, and every figure in a reply is converted by the server (TP-39, D50)
│  │        │  ├─ departure-generation.int-spec.ts             # The horizon refills itself and a blackout date is never offered (TP-97)
│  │        │  ├─ email-outbox.int-spec.ts                     # TP-103: the row is written in the caller's transaction, claimed once by whichever worker gets there, and retried four times
│  │        │  ├─ reset-a-password.int-spec.ts                 # UC-B16: only the hash is stored, every outcome answers the same, and a right code that is too late is told why while a wrong one is told nothing (TP-425)
│  │        │  ├─ confirmations-and-reminders.int-spec.ts      # UC-B14: a deposit confirms and writes one email, a later payment writes a receipt, the reminder goes once per kind, and a signed bounce is recorded (TP-53)
│  │        │  ├─ open-my-trip.int-spec.ts                     # UC-B10: the trip opens from the link in its own confirmation email, and another customer's reference is refused exactly as one that does not exist (TP-49, TP-273)
│  │        │  ├─ download-an-invoice.int-spec.ts              # UC-B12: the list, the document, the PDF in each language, a credit note under its invoice, and somebody else's number answered exactly as one that does not exist (TP-51)
│  │        │  ├─ issue-an-invoice.int-spec.ts                 # D31 §3: one numbered invoice per booking whatever the payments, no two the same number however many are issued at once, no hole in the sequence when one rolls back, and every one handed to the port exactly once (TP-371)
│  │        │  ├─ view-the-audit-log.int-spec.ts               # TP-75: the reading half. Every filter narrows, the window is inclusive at both ends, the cursor walks with no row twice, a masked field comes back masked, and only settings.audit may read it
│  │        │  ├─ audit-log.int-spec.ts                        # TP-461: the first rows ever written to audit_log. The column takes every actor type the domain declares, a secret is read back out of the jsonb masked, and a row for a change that rolled back is not there
│  │        │  ├─ publish-a-programme.int-spec.ts              # UC-S06, named for the story the way every other suite here is (TP-59). Planned as catalog-publish.int-spec.ts. Criterion 2 is a claim no unit test can make: the website's own public route 404s on the draft and answers 200 on the same slug a moment later, with nothing restarted
│  │        │  ├─ seat-locking.int-spec.ts                     # Planned as seat-lock.int-spec.ts. Two bookings for the last seat at the same moment, run twelve times: two racers passed a command with no lock in it (TP-99)
│  │        │  ├─ book-a-trip.int-spec.ts                      # Planned as booking-flow.int-spec.ts; named for its story (UC-B01, TP-41)
│  │        │  ├─ paymob-webhook.int-spec.ts                   # Signature and repeated events
│  │        │  ├─ cancellation-refund.int-spec.ts
│  │        │  ├─ join-the-waitlist.int-spec.ts                # Planned as waitlist.int-spec.ts; named for its story, as the sub-task asks (TP-47)
│  │        │  ├─ offer-freed-seats.int-spec.ts                # UC-J03: the oldest party that fits is offered the seats and the others are not, the hold makes the date read full to everybody else, and an offer nobody uses lapses so the next party gets it (TP-78)
│  │        │  ├─ reconcile-payments.int-spec.ts               # UC-J05: a missed webhook is caught, a provider with no record changes nothing, and an unanswerable one is told apart from both - asserted by the verdict, because the rows are identical either way (TP-80)
│  │        │  ├─ content-pages.int-spec.ts                    # UC-W06: criterion 2 is a claim about a row rather than a function - a text is changed in the database and the website shows it with nothing restarted. Also that a draft is a 404, that Arabic falls back to the English, and that only what is published for the website is read (TP-38)
│  │        │  ├─ agents-commission.int-spec.ts
│  │        │  ├─ staff-sign-in.int-spec.ts                    # UC-S01: the password answers a challenge and not a session, the code is spent once, five wrong passwords lock the account and email the owner, and the menu comes back as the grid the role was granted (TP-54, TP-324)
│  │        │  ├─ manage-staff-and-roles.int-spec.ts           # UC-S20: the whole invitation from the email to the first signed-in request, the guard changing its answer when a role is granted a section, the refusal that stops a manager granting themselves the owner's reach, and disabling somebody ending the session they are holding (TP-72)
│  │        │  └─ permissions.int-spec.ts
│  │        ├─ e2e/
│  │        │  ├─ booking.e2e-spec.ts
│  │        │  └─ admin-programme.e2e-spec.ts
│  │        ├─ fixtures/
│  │        │  ├─ paymob/
│  │        │  │  ├─ webhook-paid.json
│  │        │  │  └─ webhook-refund.json
│  │        │  └─ whatsapp/
│  │        │     └─ webhook-status.json
│  │        └─ golden/
│  │           ├─ prototype-quotes.json                        # Expected prices computed from the prototype
│  │           ├─ prototype-quotes.spec.ts                     # Guards the file itself: whole dollars, parts that sum, deposit + balance = total
│  │           └─ engine-matches-prototype.spec.ts             # Our engine against all 40 rows, field by field (D17)
│  └─ packages/                                                # Backend packages only
│     ├─ shared/                                               # Code shared by backend modules: no NestJS and no database
│     │  ├─ package.json
│     │  ├─ tsconfig.json
│     │  ├─ tsconfig.spec.json                                 # Added by TP-92: tsconfig.json excluded the specs, so a compile-time guard in one could be broken with typecheck still green
│     │  └─ src/
│     │     ├─ index.ts
│     │     ├─ money/
│     │     │  ├─ money.ts +spec                               # Integers in the smallest unit + currency + rounding
│     │     │  └─ currency.ts
│     │     ├─ time/
│     │     │  ├─ clock.ts
│     │     │  ├─ fixed-clock.ts                               # Fixed clock for tests
│     │     │  ├─ cairo-time.ts +spec
│     │     │  └─ date-only.ts +spec                           # Trip dates without a time
│     │     ├─ access/                                         # Permission codes and the levels that rank them (D37)
│     │     │  ├─ levels.ts                                    # The four levels, the sixteen sections, and whether a level reaches a permission
│     │     │  └─ catalog.ts +spec                             # Every permission the product has, beside the error codes because both are contract. The spec is the guard the import-time throws deserved: TP-104 built them and only a process starting ever ran them
│     │     ├─ portals.ts +spec                                # The portals and their route prefixes; read by the session middleware and the contract generator alike
│     │     ├─ errors/
│     │     │  ├─ domain-error.ts
│     │     │  ├─ error-codes.ts                               # DEPARTURE_FULL, VERSION_CONFLICT ...
│     │     │  └─ field-problem.ts +spec                       # The one shape for which input was wrong: details.fields, always a list (D51)
│     │     ├─ events/                                         # Shape of every cross-module event, so no module imports another
│     │     │  ├─ domain-event.ts
│     │     │  ├─ index.ts
│     │     │  ├─ catalog.events.ts                            # ProgrammePublished, ProgrammeUpdated, ProgrammeArchived
│     │     │  ├─ availability.events.ts                       # SeatsHeld, SeatsReleased, DepartureFull, WaitlistOffered
│     │     │  ├─ promotions.events.ts                         # VoucherRedeemed, DealEnded
│     │     │  ├─ booking.events.ts                            # BookingHeld, BookingConfirmed, BookingCancelled, BookingCompleted, BalanceDue
│     │     │  ├─ payments.events.ts                           # PaymentSucceeded, PaymentFailed, PaymentRefunded
│     │     │  ├─ customers.events.ts                          # CustomerRegistered, CustomerBlocked, ConsentChanged
│     │     │  ├─ reviews.events.ts                            # ReviewSubmitted
│     │     │  ├─ agents.events.ts                             # AgentApproved, CommissionAccrued, CommissionApproved, PayoutPaid
│     │     │  ├─ messaging.events.ts                          # MessageReceived
│     │     │  ├─ ai.events.ts                                 # AiPlanCreated, AiHandedOff
│     │     │  ├─ whatsapp.events.ts                           # WhatsAppOptOut, WhatsAppReply
│     │     │  └─ content.events.ts                            # ContentPublished, SettingsChanged
│     │     ├─ crypto/
│     │     │  ├─ field-encryption.ts +spec                    # Encrypts passports and payout details
│     │     │  └─ hmac.ts +spec
│     │     ├─ i18n/
│     │     │  ├─ language.ts +spec                            # Which languages v1.0.0 ships, the fallback, and the { en, ar } shape. Added by TP-103, after four files had written the list out by hand
│     │     │  └─ format.ts +spec                              # Money and a day as a reader sees them, per language. Arabic needs ar-EG for Arabic-Indic digits; plain ar gives Latin ones
│     │     ├─ pagination/
│     │     │  └─ page.ts
│     │     └─ validation/
│     │        └─ common-schemas.ts                            # uuid, email, date, currency, locale
│     └─ config/
│        ├─ package.json
│        ├─ eslint/
│        │  ├─ base.mjs
│        │  └─ nest.mjs
│        ├─ tsconfig/
│        │  ├─ base.json
│        │  ├─ nest.json
│        │  └─ library.json
│        └─ prettier/
│           └─ index.mjs
├─ frontend/                                                   # Standalone project: a workspace with its own package.json and lockfile
│  ├─ package.json                                             # scripts: dev, build, lint, test, generate:api
│  ├─ pnpm-workspace.yaml                                      # apps/* and packages/*
│  ├─ pnpm-lock.yaml
│  ├─ turbo.json
│  ├─ eslint.config.mjs                                        # One flat config for the whole workspace; packages/config/eslint/frontend.mjs scopes the rules by folder
│  ├─ .env.example                                             # VITE_API_ORIGIN, read by the three dashboards from here instead of three identical files
│  ├─ README.md
│  ├─ apps/
│  │  ├─ website/                                              # Next.js, tourpass.com: public pages and the booking flow, no sign-in
│  │  │  ├─ package.json
│  │  │  ├─ next.config.ts
│  │  │  ├─ tsconfig.json
│  │  │  ├─ postcss.config.mjs
│  │  │  ├─ vitest.config.mts                                  # Unit tests and, since TP-455, rendering: @vitejs/plugin-react compiles the .tsx and renderToStaticMarkup reads the markup. next-intl is inlined, or a spec cannot resolve next/navigation from inside it (TP-39)
│  │  │  ├─ vitest.setup.ts                                    # Stubs next-intl/server over the real catalogues, so a server component under test reads the same words a visitor does (TP-39)
│  │  │  ├─ playwright.config.ts                               # Behaviour in a real browser. Named in INFRASTRUCTURE.md and D29 from the start and still not written; this file's own config claimed it existed until TP-455
│  │  │  ├─ scripts/
│  │  │  │  └─ next.mjs                                        # Starts Next with the one .env at the frontend root, for dev, build and start. Next reads env files from the directory it is invoked in and does not walk up, so this app kept a second .env of its own while the three dashboards shared one - Vite is told where to look (packages/config/vite/dashboards.ts) and Next has no such setting. Measured, not reasoned: loadEnvConfig inside next.config.ts loads nothing (Next has already called it and @next/env caches the first call), node --env-file-if-exists is refused the moment next dev relaunches itself (it copies execArgv into the child's NODE_OPTIONS), and the port can only come from here because next dev reads PORT before any config of ours loads. process.loadEnvFile does not overwrite a variable already set, so Docker, CI and a deploy still win
│  │  │  ├─ messages/
│  │  │  │  ├─ en.json                                         # Every word the site says, by namespace. core/messages.spec.ts refuses a key in one language only, an unfilled placeholder, or a key a component asks for and neither holds (TP-39)
│  │  │  │  └─ ar.json                                         # Taken from the prototype's own copy wherever it has the phrase, never translated afresh
│  │  │  ├─ public/
│  │  │  │  └─ images/
│  │  │  │     └─ og-default.jpg
│  │  │  ├─ src/
│  │  │  │  ├─ proxy.ts                                        # Picks the language and rewrites the path. Called middleware.ts until Next 16.5 renamed it (TP-39)
│  │  │  │  ├─ i18n/
│  │  │  │  │  ├─ routing.ts +spec                             # The languages, and localePrefix 'as-needed': English at /, Arabic at /ar
│  │  │  │  │  ├─ request.ts                                   # Loads the asked-for language's catalogue for a server component
│  │  │  │  │  └─ navigation.ts                                # Link and redirect that keep the language. Every page imports these, never next/link
│  │  │  │  ├─ app/                                            # Routes only: each page.tsx renders one page from a feature
│  │  │  │  │  ├─ layout.tsx
│  │  │  │  │  ├─ global-error.tsx
│  │  │  │  │  ├─ sitemap.ts
│  │  │  │  │  ├─ robots.ts
│  │  │  │  │  ├─ a/
│  │  │  │  │  │  └─ [code]/
│  │  │  │  │  │     └─ route.ts                               # ← referral: Records the agent click, then redirects to the site
│  │  │  │  │  ├─ api/
│  │  │  │  │  │  ├─ revalidate/
│  │  │  │  │  │  │  └─ route.ts                               # NOT BUILT, with web-revalidator.ts and for the same measurement: every route of this site is dynamic and nothing is cached, so there is nothing to invalidate (TP-59, D73)
│  │  │  │  │  │  └─ health/
│  │  │  │  │  │     └─ route.ts
│  │  │  │  │  └─ [locale]/
│  │  │  │  │     ├─ layout.tsx                                # lang and dir (rtl for Arabic), fonts and providers
│  │  │  │  │     ├─ not-found.tsx
│  │  │  │  │     ├─ (site)/
│  │  │  │  │     │  ├─ layout.tsx                             # Header, footer and chat buttons
│  │  │  │  │     │  ├─ page.tsx                               # ← home: HomePage
│  │  │  │  │     │  ├─ loading.tsx
│  │  │  │  │     │  ├─ error.tsx
│  │  │  │  │     │  ├─ programs/
│  │  │  │  │     │  │  ├─ page.tsx                            # ← programmes: ProgrammesPage
│  │  │  │  │     │  │  └─ [slug]/
│  │  │  │  │     │  │     ├─ page.tsx                         # ← programmes: ProgrammePage
│  │  │  │  │     │  │     ├─ loading.tsx
│  │  │  │  │     │  │     └─ opengraph-image.tsx              # ← programmes: Share image
│  │  │  │  │     │  ├─ destinations/
│  │  │  │  │     │  │  ├─ page.tsx                            # ← destinations: DestinationsPage
│  │  │  │  │     │  │  └─ [city]/
│  │  │  │  │     │  │     └─ page.tsx                         # ← destinations: CityGuidePage
│  │  │  │  │     │  ├─ places/
│  │  │  │  │     │  │  └─ [slug]/
│  │  │  │  │     │  │     └─ page.tsx                         # ← destinations: PlacePage
│  │  │  │  │     │  ├─ guides/
│  │  │  │  │     │  │  └─ page.tsx                            # ← content: ContentPageView slug="guides". Six routes, one component: the pages differ only in which blocks they hold and the API is what says so, so six page components reading one endpoint would be six places to add the seventh page to (TP-38, D70)
│  │  │  │  │     │  ├─ journal/
│  │  │  │  │     │  │  ├─ page.tsx                            # ← content: ContentPageView slug="journal". The address says journal and site-layout.js calls the page blog, because Journal is the word a visitor is shown everywhere (navBlog)
│  │  │  │  │     │  │  └─ [slug]/
│  │  │  │  │     │  │     └─ page.tsx                         # ← content: PostPage. Not built: cms.prisma has a Post table and no row has ever been written to it, so the journal lists headlines and links none of them — a link to an article that does not exist is worse than no link (TP-38)
│  │  │  │  │     │  ├─ search/
│  │  │  │  │     │  │  └─ page.tsx                            # ← search: SearchPage
│  │  │  │  │     │  ├─ faq/
│  │  │  │  │     │  │  └─ page.tsx                            # ← content: ContentPageView slug="faq"
│  │  │  │  │     │  ├─ about/
│  │  │  │  │     │  │  └─ page.tsx                            # ← content: ContentPageView slug="about"
│  │  │  │  │     │  ├─ contact/
│  │  │  │  │     │  │  └─ page.tsx                            # ← contact: ContactPage. The one written page with a layout of its own: the form sits beside the words rather than under them, so it does not go through ContentPageView (UC-W08, D71). It reads ?programme=<slug> and nothing else does
│  │  │  │  │     │  ├─ careers/
│  │  │  │  │     │  │  └─ page.tsx                            # ← content: ContentPageView slug="careers"
│  │  │  │  │     │  ├─ legal/
│  │  │  │  │     │  │  └─ [doc]/
│  │  │  │  │     │  │     └─ page.tsx                         # ← content: LegalPage: privacy, terms, cancellation policy, cookies. Not built, and the four pages are seeded as drafts with no words in them: a privacy policy is not something to write from a design file (UC-W06 criterion 3), and nothing links a page that would 404 (TP-38)
│  │  │  │  │     │  └─ unsubscribe/
│  │  │  │  │     │     └─ page.tsx                            # ← newsletter: UnsubscribePage
│  │  │  │  │     └─ (booking)/
│  │  │  │  │        ├─ layout.tsx                             # Focused layout without distractions
│  │  │  │  │        └─ book/
│  │  │  │  │           └─ [slug]/
│  │  │  │  │              ├─ page.tsx                         # ← booking: BookingPage: the four steps
│  │  │  │  │              ├─ payment-return/
│  │  │  │  │              │  └─ page.tsx                      # ← checkout: PaymentReturnPage
│  │  │  │  │              └─ confirmed/
│  │  │  │  │                 └─ [ref]/
│  │  │  │  │                    └─ page.tsx                   # ← booking: BookingConfirmedPage: links to the client dashboard
│  │  │  │  ├─ core/                                           # App shell shared by all features
│  │  │  │  │  ├─ messages.spec.ts                             # The catalogue guard: both languages hold the same keys, every key a component asks for is answered, and every placeholder is filled (TP-39)
│  │  │  │  │  ├─ stylesheets.spec.ts                          # Every *.module.css a component imports exists, every class it reads is declared, and every --tp- is one @tourpass/ui declares (TP-455). It found .pillar and .failed missing on its first run
│  │  │  │  │  ├─ elevation.spec.ts                            # The three shadow levels and the absence of a 20px corner, read out of design/tourpass.html as text rather than asserted back at ourselves (TP-465, D69)
│  │  │  │  │  ├─ env-file.spec.ts                             # All three scripts go through scripts/next.mjs, it points two levels up, and this app keeps no .env of its own. Nothing in the type system or in a build can see that: a bare `next dev` would read no env file at all and fall back to localhost:4000 and port 3000, which look like working defaults until somebody moves one
│  │  │  │  │  ├─ media/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  └─ photo.tsx                                 # One <img> with the alt text, the stored size and lazy loading. Not next/image: the optimiser wants the bucket in an allowlist and sharp in the image, which is a D29 entry nobody asked for (TP-452)
│  │  │  │  │  ├─ layout/
│  │  │  │  │  │  ├─ index.ts                                  # What a route may use: the shell, and the words the chrome wears
│  │  │  │  │  │  ├─ site-shell.tsx                            # The frame: a banner, the header, the page, the footer (TP-440). It knows nothing about what the banner holds, so it depends on no feature
│  │  │  │  │  │  ├─ site-header.tsx
│  │  │  │  │  │  ├─ site-footer.tsx
│  │  │  │  │  │  ├─ language-switcher.tsx                     # Each language named in itself, so somebody can find their own on a page they cannot read
│  │  │  │  │  │  ├─ language-switcher.spec.tsx                # The other language keeps the page being read, query string and all: the waitlist offer and every list filter live in the search (TP-460, D60)
│  │  │  │  │  │  ├─ content-links.spec.tsx                    # That the header and the footer link all six written pages and none of the four nobody has published - the footer's rule since TP-440, asserted rather than left in a comment. It stubs the settings read: apiBase() falls back to localhost:4000, so leaving it alone makes the spec green where CI runs and red on a machine with the API up (TP-38)
│  │  │  │  │  │  └─ currency-switcher.tsx                     # Not drawn at all while one currency is enabled (D26): a choice of one is not a choice
│  │  │  │  │  ├─ seo/
│  │  │  │  │  │  ├─ json-ld.tsx                               # Structured data for trips
│  │  │  │  │  │  └─ metadata.ts
│  │  │  │  │  ├─ providers/
│  │  │  │  │  │  └─ app-providers.tsx                         # Language, currency and public settings
│  │  │  │  │  └─ lib/
│  │  │  │  │     ├─ api.ts                                    # Website API client (/api/v1/website)
│  │  │  │  │     ├─ currency.ts                               # Server only: asks the API which currencies are enabled and reads the cookie through next/headers
│  │  │  │  │     ├─ currency-choice.ts                        # The browser-safe half: the cookie's name, writing it, and how the choice travels in a URL. Its own file because next/headers cannot be imported into a client bundle and only the build says so (TP-39)
│  │  │  │  │     └─ env.ts
│  │  │  │  ├─ features/                                       # Same names as backend/apps/api/src/portals/website/
│  │  │  │  │  ├─ home/
│  │  │  │  │  │  ├─ index.ts                                  # The feature's only public API
│  │  │  │  │  │  ├─ api.ts                                    # GET /deals
│  │  │  │  │  │  ├─ section-registry.ts                       # Maps the admin section order to components
│  │  │  │  │  │  ├─ components/
│  │  │  │  │  │  │  ├─ deal-ticker.tsx                        # The bar above the menu (TP-440). The root layout puts it in the shell's banner, so the shell itself stays free of deals
│  │  │  │  │  │  │  └─ countdown.ts +spec                     # Seconds left, and the same split into days, hours and minutes
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  └─ home-page.tsx
│  │  │  │  │  │  └─ sections/
│  │  │  │  │  │     ├─ section.tsx                            # The kicker-heading-content shape the sections share (TP-440)
│  │  │  │  │  │     ├─ hero.tsx
│  │  │  │  │  │     ├─ trust.tsx
│  │  │  │  │  │     ├─ strip.tsx
│  │  │  │  │  │     ├─ places.tsx
│  │  │  │  │  │     ├─ featured.tsx
│  │  │  │  │  │     ├─ deals.tsx
│  │  │  │  │  │     └─ text-sections.tsx                      # pillars, why, stats, how and the quote (TP-440): a heading over a short list, no behaviour and no data. Any of them that grows one moves out
│  │  │  │  │  ├─ programmes/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts
│  │  │  │  │  │  ├─ filters.ts +spec                          # Filters <-> page URL
│  │  │  │  │  │  ├─ length.ts                                 # "4 days, 3 nights" in either language, from the two numbers the API sends
│  │  │  │  │  │  ├─ travellers-text.ts                        # "2 adults and a child" in either language. One rule, read by the card and by the booking summary alike: two copies of it printed booking.adultsMany on a live page (TP-39)
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  ├─ programmes-page.tsx                    # List and filters
│  │  │  │  │  │  │  └─ programme-page.tsx                     # Price, departures, day by day, guide, before you book, gallery, reviews
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     ├─ programme-card.tsx +spec               # +spec reads the markup: the price already formatted, "New" rather than nought stars, the length as a sentence (TP-455)
│  │  │  │  │  │     ├─ programme-grid.tsx
│  │  │  │  │  │     ├─ programme-filters.tsx
│  │  │  │  │  │     ├─ price-box.tsx
│  │  │  │  │  │     ├─ price-panel.tsx                        # What the API worked out: total, what each rule took off, deposit
│  │  │  │  │  │     ├─ price-calculator.tsx                   # The one client component: asks again when the group changes
│  │  │  │  │  │     ├─ departures-list.tsx                    # Seats, guaranteed, and a link to the booking flow for a date that can only be waited for. The planned waitlist-dialog.tsx is deliberately not built: step one already knows how many are travelling, which is the one thing the waitlist has to be told, and a second copy of the form here would be a second copy of the rule about who may wait (TP-47)
│  │  │  │  │  │     ├─ highlights.tsx
│  │  │  │  │  │     ├─ day-timeline.tsx
│  │  │  │  │  │     ├─ guide-card.tsx
│  │  │  │  │  │     ├─ before-you-book.tsx
│  │  │  │  │  │     ├─ gallery.tsx
│  │  │  │  │  │     ├─ reviews-list.tsx
│  │  │  │  │  │     └─ rating-summary.tsx
│  │  │  │  │  ├─ destinations/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts                                    # GET /cities and GET /places, read by the home page and by this one (TP-440)
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  ├─ destinations-page.tsx
│  │  │  │  │  │  │  ├─ city-guide-page.tsx                    # Uses ai-chat for place suggestions
│  │  │  │  │  │  │  └─ place-page.tsx
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     ├─ city-card.tsx +spec                    # A city, its tint and its programme count (TP-441). The home page's strip draws the same card. +spec covers UC-W15's first criterion both ways: the photograph at its real size, and the tinted slot for a city the prototype never bundled one for (TP-455)
│  │  │  │  │  │     ├─ city-guide.tsx                         # Replaces TpExplore
│  │  │  │  │  │     ├─ interest-picker.tsx
│  │  │  │  │  │     ├─ place-card.tsx
│  │  │  │  │  │     ├─ trip-tray.tsx
│  │  │  │  │  │     └─ listen-button.tsx
│  │  │  │  │  ├─ content/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts                                    # GET /pages/:slug. getJsonOrNull, because a draft answers 404 and that is the page being unpublished rather than a failure — anything else still throws (TP-38)
│  │  │  │  │  │  ├─ paths.ts                                  # Where each written page lives, so the header and the footer name an address once (TP-38)
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  ├─ content-page.tsx +spec                 # One component for all six: it draws the blocks the API asked for, in that order, and applies the slug and the language once so no block knows either. Replaces the seven page components this plan had — they differed only in which blocks they held, which is the API's answer (TP-38, D70)
│  │  │  │  │  │  │  ├─ post-page.tsx
│  │  │  │  │  │  │  └─ legal-page.tsx
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     ├─ sections.tsx +spec                     # The six blocks, in the prototype's own names. One file because they are one thing laid out six ways; each answers null for a page whose rows do not fill it, so a heading never stands over nothing (TP-38)
│  │  │  │  │  │     └─ rich-text.tsx
│  │  │  │  │  ├─ booking/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts
│  │  │  │  │  │  ├─ schemas.ts                                # UX-only validation from the generated zod
│  │  │  │  │  │  ├─ waitlist.ts +spec                         # Joining the list, and a message for each refusal the API answers. Its own file and not another export in api.ts, because none of it is about a price (TP-47)
│  │  │  │  │  │  ├─ offer.ts +spec                            # The offer a waitlist email's link carries: which party the form opens on, whether the token is sent with the booking, and what to say when the link opens nothing. Sent only for the date the seats are held on, which the server refuses again anyway (TP-78)
│  │  │  │  │  │  ├─ voucher.ts +spec                          # Each refusal the API answers, as the key of a message. The server sends a reason and never a sentence, so the words come from whichever language the page is in (UC-B06). +spec reads both catalogues, because messages.spec.ts cannot see a key built from a variable
│  │  │  │  │  │  ├─ hooks/
│  │  │  │  │  │  │  ├─ use-quote.ts
│  │  │  │  │  │  │  └─ use-booking-draft.ts
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  ├─ booking-page.tsx                       # The four steps
│  │  │  │  │  │  │  └─ booking-confirmed-page.tsx
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     ├─ booking-wizard.tsx
│  │  │  │  │  │     ├─ step-date-travellers.tsx +spec         # +spec renders the step for a party holding a waitlist offer: the date the email was about has to arrive chosen and saying how many seats are theirs, where the public list calls it full (TP-78)
│  │  │  │  │  │     ├─ step-addons.tsx
│  │  │  │  │  │     ├─ step-travellers.tsx +spec              # +spec is the first test of a form on this site: a label bound to every control, the aria wiring, and a blank row per traveller rather than the prototype's "Traveller 2" (TP-455)
│  │  │  │  │  │     ├─ step-payment.tsx
│  │  │  │  │  │     ├─ booking-summary.tsx +spec              # +spec is UC-B06's first criterion as a test: the discount line, the new total, and the old total gone from the panel (TP-46)
│  │  │  │  │  │     ├─ price-breakdown.tsx
│  │  │  │  │  │     ├─ waitlist-panel.tsx +spec               # The prototype's panel under the dates, opened by tapping a date with no room. +spec asserts a label bound to each of its three controls and dir="ltr" on the address and the number, which no build reports (TP-47)
│  │  │  │  │  │     ├─ offer-note.tsx +spec                   # Above everything, for a visitor from a waitlist email: how many seats are held and until when, in Cairo. Its own component because it holds the rules the header does not — one seat is not "1 seats", the hour matters as much as the day, and a lapsed link is news rather than a failure (TP-78)
│  │  │  │  │  │     └─ voucher-field.tsx +spec                # The prototype's own arrangement: a closed "Have a promo code?" that opens a box. +spec asserts the bound label, the dir="ltr" on the code and a sentence for each of the six refusals, in both languages (TP-46). Planned as voucher-input.tsx; it is a field, and the file beside it is a stylesheet of the same name
│  │  │  │  │  ├─ checkout/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts
│  │  │  │  │  │  ├─ paymob-redirect.ts
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  └─ payment-return-page.tsx                # Waits for the payment webhook to confirm
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     └─ payment-status-poller.tsx
│  │  │  │  │  ├─ ai-chat/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts
│  │  │  │  │  │  ├─ hooks/
│  │  │  │  │  │  │  └─ use-ai-chat.ts
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     ├─ ai-chat-widget.tsx                     # Replaces TpAi
│  │  │  │  │  │     ├─ chat-message.tsx
│  │  │  │  │  │     ├─ plan-card.tsx
│  │  │  │  │  │     └─ quick-actions.tsx
│  │  │  │  │  ├─ support-chat/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts
│  │  │  │  │  │  ├─ hooks/
│  │  │  │  │  │  │  └─ use-thread-socket.ts
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     └─ support-chat-widget.tsx                # Replaces TpChat
│  │  │  │  │  ├─ contact/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts +spec                              # The send, the settings read, and the two maps from a refusal to a sentence. The spec reads both maps against the real catalogues, which the catalogue guard cannot do for a key built from one (TP-46)
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  ├─ contact-page.tsx
│  │  │  │  │  │  │  └─ contact-page.module.css                # The prototype's own two columns, which wrap with no breakpoint of their own
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     ├─ contact-form.tsx +spec
│  │  │  │  │  │     ├─ contact-form.module.css
│  │  │  │  │  │     ├─ contact-details.tsx +spec              # The other ways to reach the team. A way with nothing in it is not drawn at all
│  │  │  │  │  │     └─ contact-details.module.css
│  │  │  │  │  ├─ newsletter/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  └─ unsubscribe-page.tsx
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     └─ newsletter-form.tsx
│  │  │  │  │  ├─ search/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  ├─ api.ts
│  │  │  │  │  │  ├─ pages/
│  │  │  │  │  │  │  └─ search-page.tsx
│  │  │  │  │  │  └─ components/
│  │  │  │  │  │     ├─ search-box.tsx
│  │  │  │  │  │     └─ results-list.tsx
│  │  │  │  │  ├─ referral/
│  │  │  │  │  │  ├─ index.ts
│  │  │  │  │  │  └─ referral-cookie.ts                        # Reads and stores the referral cookie
│  │  │  │  │  └─ analytics/
│  │  │  │  │     ├─ index.ts
│  │  │  │  │     ├─ tracker.ts                                # Sends visits and events to /collect
│  │  │  │  │     └─ utm.ts +spec
│  │  │  │  ├─ styles/
│  │  │  │  │  ├─ globals.css
│  │  │  │  │  └─ theme.css                                    # Colors, fonts and RTL
│  │  │  │  └─ test/
│  │  │  │     └─ intl.tsx                                     # renderIn(language, element): the real catalogues behind a provider, so a spec reads the markup a visitor of that language gets (TP-39)
│  │  │  └─ tests/
│  │  │     └─ e2e/
│  │  │        ├─ home.spec.ts
│  │  │        ├─ programme.spec.ts
│  │  │        ├─ booking.spec.ts
│  │  │        └─ rtl-phone.spec.ts                            # Arabic on a 390px screen, no horizontal scroll
│  │  └─ dashboards/                                           # React + Vite: the client, agent and admin portals in one app, built once per portal (D34)
│  │     ├─ package.json                                       # Three dev scripts and one build that runs vite three times, once per --mode
│  │     ├─ index.html                                         # One shell; %PORTAL% in it picks the entry module and the title
│  │     ├─ tsconfig.json                                      # One line: it extends @tourpass/config/tsconfig/vite.json
│  │     ├─ vite.config.ts                                     # Re-exports @tourpass/config/vite/dashboards, where the three builds are defined
│  │     ├─ vitest.config.ts
│  │     ├─ playwright.config.ts
│  │     ├─ public/                                            # One folder per portal, so an image carries only its own assets
│  │     │  ├─ client/
│  │     │  │  └─ icons/
│  │     │  │     ├─ icon-192.png
│  │     │  │     ├─ icon-512.png
│  │     │  │     └─ maskable-512.png
│  │     │  ├─ agent/
│  │     │  │  └─ .gitkeep
│  │     │  └─ admin/
│  │     │     └─ favicon.svg
│  │     ├─ src/
│  │     │  ├─ platform/                                       # Technical plumbing every portal uses, the way backend/src/platform works
│  │     │  │  ├─ api-url.ts                                   # <origin>/api/v1/<portal>; only the origin comes from the environment
│  │     │  │  ├─ api.ts                                       # fetch with the session cookie, errors turned into ApiError
│  │     │  │  ├─ env.ts                                       # Reads and checks VITE_* once, at startup
│  │     │  │  ├─ auth/                                        # Who is signed in. The cookie is httpOnly, so it is never read here
│  │     │  │  │  ├─ use-session.ts                            # Generic in who that is: a customer here, a staff member with section levels there (TP-54)
│  │     │  │  │  └─ current-actor.ts                          # Planned as session.ts and sign-out.ts; moved into each portal's own auth feature by TP-54, because a customer is a Customer from the client contract and a staff member a Staff from the admin one, and no portal ships another portal's code (D34)
│  │     │  │  ├─ forms/
│  │     │  │  │  └─ zod-resolver.ts                           # react-hook-form validated by the contract's own zod schema (D44)
│  │     │  │  ├─ routing/
│  │     │  │  │  ├─ require-session.ts                        # No session: send them to this portal's sign-in page. A loader, not a component: a route with children and no Component already renders its Outlet (TP-272)
│  │     │  │  │  ├─ router-start.spec.ts                      # Each portal says where the API is before its router exists. createBrowserRouter ends with .initialize(), so a module-scope router runs its loaders during main.tsx's imports, before configureApi — the guard asked the dashboard's own origin and the page died on Unexpected token '<' (TP-464)
│  │     │  │  │  └─ return-to.ts +spec                        # Where somebody goes after signing in. A path on this site only
│  │     │  │  ├─ providers/
│  │     │  │  │  └─ app-providers.tsx                         # Query client, language and currency
│  │     │  │  ├─ i18n/
│  │     │  │  │  ├─ en.json                                   # Strings the three portals share
│  │     │  │  │  ├─ ar.json
│  │     │  │  │  ├─ i18n.ts                                   # Starts react-i18next and puts lang/dir on <html>
│  │     │  │  │  ├─ language-switch.tsx                       # Each language named in itself, so it can be found unread
│  │     │  │  │  └─ use-language.ts +spec                     # Which of the two languages we ship this is. Written because `i18n.language === 'ar' ? 'ar' : 'en'` had been open-coded seven times (TP-54)
│  │     │  │  ├─ layout/
│  │     │  │  │  ├─ auth-card.tsx                             # The frame every page reachable without a session wears. Lifted out of the client portal by TP-54, which was its fourth use and the first in another portal
│  │     │  │  │  ├─ auth-card.module.css
│  │     │  │  │  └─ auth-card.spec.ts                         # The card still measures what the prototype's does and still uses its words, read out of design/tourpass.html and tour-strings.js rather than out of our own output (TP-464, D68)
│  │     │  │  └─ styles.spec.ts                               # Every --tp- this app reads is one @tourpass/ui declares (TP-272), and every class a component names is in the stylesheet it imports (TP-425)
│  │     │  ├─ modules/                                        # Domain pieces more than one portal shows: money, dates, a programme card
│  │     │  │  └─ .gitkeep
│  │     │  └─ portals/                                        # A portal never imports another; ESLint fails the build if it tries
│  │     │     ├─ client/                                      # app.tourpass.com: signed-in customers; this is the one that becomes a PWA
│  │     │     │  ├─ main.tsx
│  │     │     │  ├─ router.tsx                                # Each route renders one page from a feature; sign-in required except auth
│  │     │     │  ├─ core/
│  │     │     │  │  └─ layout/
│  │     │     │  │     ├─ app-shell.tsx                       # Bottom bar on phones, side menu on desktop
│  │     │     │  │     ├─ app-tab-bar.tsx
│  │     │     │  │     └─ offline-banner.tsx
│  │     │     │  └─ features/                                 # Same names as backend/apps/api/src/portals/client-dashboard/
│  │     │     │     ├─ auth/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ paths.ts                            # The two public routes a forgotten password needs; /reset-password is also written on the backend, so each side pins it (D54)
│  │     │     │     │  ├─ reset-code-message.ts +spec         # Which of the four refusals a code earned. Its own spec, because messages.spec.ts cannot see a key built from a variable (TP-46's lesson)
│  │     │     │     │  ├─ handed-email.ts                     # The address the step before passed in the router's state, and nothing else believed from it
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  ├─ sign-in-page.tsx +spec           # +spec renders it in both languages and reads the markup
│  │     │     │     │  │  ├─ forgot-password-page.tsx +spec   # UC-B16: asks for an address, then says "if that address has an account" — never that it does (D54)
│  │     │     │     │  │  ├─ reset-password-page.tsx +spec    # UC-B16: the address the emailed button opens, so it asks for the address as well as the code
│  │     │     │     │  │  └─ verify-page.tsx                  # Opens the email link or takes the OTP
│  │     │     │     │  ├─ session.ts                          # The current customer, from GET /auth/me. Planned as platform/auth/session.ts (TP-54)
│  │     │     │     │  ├─ sign-out.ts                         # Planned as platform/auth/sign-out.ts (TP-54)
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ sign-in-form.tsx
│  │     │     │     │     ├─ forgot-password-form.tsx
│  │     │     │     │     ├─ reset-password-form.tsx
│  │     │     │     │     └─ otp-input.tsx
│  │     │     │     ├─ home/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     ├─ home-page.tsx                    # Next trip, amount due, notifications, points
│  │     │     │     │     └─ home-page.module.css
│  │     │     │     ├─ not-found/                             # Any address inside the dashboard that is not a page
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     └─ not-found-page.tsx
│  │     │     │     ├─ trips/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ paths.ts                            # /trips/:ref, which the backend's trip-link.ts also builds, and /trips/:ref/cancel. Two workspaces share no code, so each side pins the string (TP-49, TP-52)
│  │     │     │     │  ├─ api.ts +spec                        # A loader, like requireSession. 404 and 422 are one answer: telling them apart would make the page a way of checking whether a reference exists
│  │     │     │     │  ├─ cancellation-api.spec.ts            # The cancellation half of api.ts: a trip that cannot be cancelled is a 200 with a problem, not a missing trip (TP-52)
│  │     │     │     │  ├─ refund-message.ts +spec             # Which sentence each refund reason and each refusal earns. A map, not a switch, so the catalogue guard can read every key out of it (TP-52)
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  ├─ trips-page.tsx
│  │     │     │     │  │  ├─ trip-page.tsx +spec              # Dates, travellers, extras, paid, owed and the due date. Progress, route map, day by day and the guide arrive with v1.1.0
│  │     │     │     │  │  ├─ trip-page.module.css
│  │     │     │     │  │  ├─ trip-documents-page.tsx
│  │     │     │     │  │  ├─ trip-change-page.tsx
│  │     │     │     │  │  ├─ trip-cancel-page.tsx +spec       # UC-B13: the refund and its reason before anything is confirmed, and the refusal with no button when cancelling is not offered (TP-52)
│  │     │     │     │  │  └─ trip-cancel-page.module.css
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ trip-card.tsx
│  │     │     │     │     ├─ trip-progress.tsx
│  │     │     │     │     ├─ route-map.tsx
│  │     │     │     │     ├─ day-list.tsx
│  │     │     │     │     ├─ documents-list.tsx
│  │     │     │     │     ├─ cancel-preview.tsx               # Every figure the server's. Nothing here subtracts, multiplies or takes a percentage of anything (TP-52)
│  │     │     │     │     └─ cancel-preview.module.css
│  │     │     │     ├─ payments/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts +spec                        # Starts the payment and answers with the address to send the browser to (TP-50)
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ pay-balance-page.tsx             # NOT BUILT, and not needed: a page holding one button is a page, and the button lives on the trip. Built the day there is something to choose on it (TP-50)
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ pay-button.tsx +spec             # The hide rule is here and nowhere else: nothing owed renders nothing, never a disabled button (D58 ruling 7, TP-50)
│  │     │     │     │     ├─ payment-methods.tsx
│  │     │     │     │     ├─ saved-cards.tsx
│  │     │     │     │     └─ points-and-wallet.tsx
│  │     │     │     ├─ invoices/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ paths.ts                            # /invoices and /invoices/:number
│  │     │     │     │  ├─ api.ts +spec                        # Loaders, and the PDF's address — built from apiUrlFor and never written down, so one image serves every environment (TP-51, TP-85)
│  │     │     │     │  └─ pages/
│  │     │     │     │     ├─ invoices-page.tsx +spec          # Every invoice newest first, each with its credit notes under it
│  │     │     │     │     ├─ invoices-page.module.css
│  │     │     │     │     ├─ invoice-page.tsx +spec           # The document on screen, with the PDF one link away in the language the page is showing
│  │     │     │     │     └─ invoice-page.module.css
│  │     │     │     ├─ trip-builder/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  ├─ trip-builder-page.tsx
│  │     │     │     │  │  └─ custom-draft-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ builder.tsx
│  │     │     │     │     ├─ stop-editor.tsx
│  │     │     │     │     ├─ addon-picker.tsx
│  │     │     │     │     └─ live-price.tsx
│  │     │     │     ├─ deals/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  ├─ deals-page.tsx
│  │     │     │     │  │  └─ vouchers-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     └─ deal-countdown.tsx
│  │     │     │     ├─ loyalty/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ loyalty-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ tier-card.tsx
│  │     │     │     │     ├─ points-history.tsx
│  │     │     │     │     └─ rewards-list.tsx
│  │     │     │     ├─ wallet/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     └─ wallet-page.tsx
│  │     │     │     ├─ reviews/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ write-review-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     └─ review-form.tsx
│  │     │     │     ├─ messages/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ hooks/
│  │     │     │     │  │  └─ use-thread-socket.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     ├─ messages-page.tsx
│  │     │     │     │     └─ thread-page.tsx
│  │     │     │     ├─ notifications/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ notifications-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     └─ notification-bell.tsx
│  │     │     │     └─ profile/
│  │     │     │        ├─ index.ts
│  │     │     │        ├─ api.ts
│  │     │     │        ├─ pages/
│  │     │     │        │  ├─ profile-page.tsx
│  │     │     │        │  ├─ documents-page.tsx
│  │     │     │        │  ├─ privacy-page.tsx                 # Consent, download or delete my data
│  │     │     │        │  └─ security-page.tsx                # Devices, sign out of other devices
│  │     │     │        └─ components/
│  │     │     │           ├─ profile-form.tsx
│  │     │     │           ├─ document-upload.tsx
│  │     │     │           ├─ consent-toggles.tsx
│  │     │     │           └─ devices-list.tsx
│  │     │     ├─ agent/                                       # partners.tourpass.com: travel agents and affiliates
│  │     │     │  ├─ main.tsx
│  │     │     │  ├─ router.tsx                                # Public routes (apply, track, sign-in) and signed-in routes
│  │     │     │  ├─ core/
│  │     │     │  │  └─ layout/
│  │     │     │  │     └─ partner-shell.tsx
│  │     │     │  └─ features/                                 # Same names as backend/apps/api/src/portals/agent-dashboard/
│  │     │     │     ├─ auth/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     ├─ sign-in-page.tsx
│  │     │     │     │     ├─ two-factor-page.tsx
│  │     │     │     │     └─ forgot-password-page.tsx
│  │     │     │     ├─ application/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  ├─ become-partner-page.tsx
│  │     │     │     │  │  ├─ register-page.tsx                # Application in steps, with KYC uploads
│  │     │     │     │  │  └─ track-application-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ application-form.tsx
│  │     │     │     │     └─ application-status.tsx
│  │     │     │     ├─ home/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ home-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ stats-cards.tsx
│  │     │     │     │     ├─ clicks-chart.tsx                 # Replaces AffChart
│  │     │     │     │     └─ clicks-map.tsx                   # Replaces AffMap
│  │     │     │     ├─ links/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ links-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     └─ link-builder.tsx
│  │     │     │     ├─ coupons/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ coupons-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     └─ coupon-form.tsx
│  │     │     │     ├─ bookings/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     └─ bookings-page.tsx
│  │     │     │     ├─ commissions/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ commissions-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     └─ commissions-table.tsx
│  │     │     │     ├─ payouts/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  ├─ pages/
│  │     │     │     │  │  └─ payouts-page.tsx
│  │     │     │     │  └─ components/
│  │     │     │     │     ├─ payouts-table.tsx
│  │     │     │     │     └─ payout-request-form.tsx
│  │     │     │     ├─ notices/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     └─ notices-page.tsx
│  │     │     │     ├─ messages/
│  │     │     │     │  ├─ index.ts
│  │     │     │     │  ├─ api.ts
│  │     │     │     │  └─ pages/
│  │     │     │     │     └─ messages-page.tsx
│  │     │     │     └─ profile/
│  │     │     │        ├─ index.ts
│  │     │     │        ├─ api.ts
│  │     │     │        └─ pages/
│  │     │     │           ├─ profile-page.tsx                 # Profile and payout details
│  │     │     │           └─ security-page.tsx                # 2FA
│  │     │     └─ admin/                                       # admin.tourpass.com: staff, on Refine
│  │     │        ├─ main.tsx
│  │     │        ├─ router.tsx                                # Planned as App.tsx + routes.tsx. Two public routes and a guard whose Component is the shell; the catch-all is inside it (TP-54)
│  │     │        ├─ resources.ts                              # Collects resources.ts from every feature into the admin menu
│  │     │        ├─ core/                                     # Admin shell shared by all features
│  │     │        │  ├─ providers/
│  │     │        │  │  ├─ data-provider.ts                    # Connects Refine to the admin API client: pagination, filters, sorting
│  │     │        │  │  ├─ auth-provider.ts                    # Sign-in and 2FA
│  │     │        │  │  ├─ access-control.ts                   # Hides what the role cannot use (the API checks again)
│  │     │        │  │  ├─ i18n-provider.ts
│  │     │        │  │  └─ live-provider.ts                    # Live inbox updates
│  │     │        │  ├─ layout/
│  │     │        │  │  ├─ index.ts
│  │     │        │  │  ├─ admin-shell.tsx +spec               # Planned as admin-layout.tsx + sidebar.tsx + topbar.tsx. One file while it is a header and a list; it splits when either grows (TP-54)
│  │     │        │  │  ├─ admin-shell.module.css
│  │     │        │  │  ├─ admin-menu.ts +spec                 # Which sections this role's menu shows, in the prototype's own NAV order. The sixteen come from the contract, because the frontend's shared package has no access module (TP-54)
│  │     │        │  │  ├─ settings-panels.ts                  # The panels inside the Settings section. Beside the menu rather than in either feature, because the hub links to each panel and each panel links back (TP-75)
│  │     │        │  │  └─ global-search.tsx
│  │     │        │  ├─ components/
│  │     │        │  │  ├─ data-table.tsx
│  │     │        │  │  ├─ filters-bar.tsx
│  │     │        │  │  ├─ status-badge.tsx
│  │     │        │  │  ├─ money.tsx
│  │     │        │  │  ├─ date-range-picker.tsx
│  │     │        │  │  ├─ confirm-dialog.tsx
│  │     │        │  │  ├─ translations-field.tsx              # EN and AR side by side
│  │     │        │  │  ├─ rich-text-editor.tsx
│  │     │        │  │  ├─ image-uploader.tsx
│  │     │        │  │  ├─ audit-trail.tsx
│  │     │        │  │  └─ version-conflict-banner.tsx         # On 409 VERSION_CONFLICT
│  │     │        │  ├─ pages/
│  │     │        │  │  └─ forbidden.tsx
│  │     │        │  ├─ i18n/
│  │     │        │  │  ├─ en.json                             # Not built: the three portals share one catalogue in platform/i18n, which the admin's keys joined in TP-54
│  │     │        │  │  └─ ar.json
│  │     │        │  └─ lib/
│  │     │        │     ├─ api.ts                              # Not built: platform/api-url.ts and the generated client serve every portal
│  │     │        │     └─ env.ts
│  │     │        └─ features/                                 # Same names as backend/apps/api/src/portals/admin-dashboard/
│  │     │           ├─ auth/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ api.ts +spec                        # +spec pins the code length and the two paths against the generated contract (TP-54)
│  │     │           │  ├─ paths.ts                            # /sign-in/verify and /staff. The second is in the lock alert's email, built from PUBLIC_ADMIN_URL, so each side pins it
│  │     │           │  ├─ session.ts                          # The signed-in staff member and the sections their role reaches
│  │     │           │  ├─ sign-out.ts
│  │     │           │  ├─ handed-challenge.ts +spec           # The challenge the password step passed in the router's state. Never in the address: a token in a URL is a token in the history, a bookmark and a referrer
│  │     │           │  ├─ components/
│  │     │           │  │  ├─ staff-sign-in-form.tsx
│  │     │           │  │  └─ two-factor-form.tsx
│  │     │           │  └─ pages/
│  │     │           │     ├─ staff-sign-in-page.tsx +spec     # Planned as sign-in.tsx. Ported from design/admin-strings.js (liTitle…liBtn), not designed: the admin has a sign-in screen where the client app has none
│  │     │           │     ├─ two-factor-page.tsx +spec        # Planned as two-factor.tsx
│  │     │           │     ├─ accept-invite.tsx
│  │     │           │     ├─ reset-password.tsx
│  │     │           │     └─ my-account.tsx
│  │     │           ├─ overview/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts                        # Menu placement and permission
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  └─ overview-page.tsx                # Planned as overview.tsx. The first page behind the guard; its tiles are TP-73 (TP-54)
│  │     │           │  └─ widgets/
│  │     │           │     ├─ todays-departures.tsx
│  │     │           │     ├─ revenue-card.tsx
│  │     │           │     ├─ balances-due.tsx
│  │     │           │     ├─ waitlist-card.tsx
│  │     │           │     ├─ unread-inbox.tsx
│  │     │           │     └─ alerts.tsx
│  │     │           ├─ bookings/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ bookings-list.tsx                # Filters: status, payment, programme, date, channel, agent + CSV
│  │     │           │  │  ├─ booking-show.tsx
│  │     │           │  │  └─ booking-create.tsx               # Booking taken by phone or WhatsApp
│  │     │           │  ├─ components/
│  │     │           │  │  ├─ booking-summary.tsx
│  │     │           │  │  ├─ travellers-panel.tsx
│  │     │           │  │  ├─ addons-panel.tsx
│  │     │           │  │  ├─ payments-panel.tsx
│  │     │           │  │  ├─ timeline-panel.tsx
│  │     │           │  │  └─ notes-panel.tsx
│  │     │           │  └─ actions/
│  │     │           │     ├─ cancel.tsx
│  │     │           │     ├─ change-date.tsx
│  │     │           │     ├─ assign-guide.tsx
│  │     │           │     └─ resend-confirmation.tsx
│  │     │           ├─ programmes/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts +spec                        # +spec covers conflictIn, the one piece of reading these screens do: a version conflict is answered with a screen and every other refusal with a sentence beside a control (TP-55)
│  │     │           │  ├─ paths.ts +spec                      # /programmes, which is what menuFor builds for this section. +spec pins it against sectionPath, because TP-54 guessed /staff for a page the menu calls /team and TP-72 had to rename the feature
│  │     │           │  ├─ slug.ts +spec                       # Proposes a web address from the English title. The backend's slugify written again, because the two workspaces share no code by design; each side's spec pins the same answers
│  │     │           │  ├─ fixtures.ts                         # One programme and one kind, shared by the specs next door. A .ts and not a .spec.ts, so the typechecker holds it to the generated contract
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ programmes-list.tsx              # Built as programmes-page.tsx (TP-55), the name every other admin feature uses. +spec
│  │     │           │  │  ├─ programme-wizard.tsx             # Built as new-programme-page.tsx (TP-55). It opens the editor with replace: the wizard is a step and not a place
│  │     │           │  │  └─ programme-editor.tsx             # Built as programme-page.tsx (TP-55). Tabs, publish checklist, publish and schedule arrive with TP-56 and TP-59. +spec
│  │     │           │  ├─ components/
│  │     │           │  │  ├─ programme-table.tsx +spec        # Every status, with liveOnSite as the server's own answer. Days and nights are two columns, not one sentence: "1 days" needs a plural and this app's message files cannot carry one (TP-55)
│  │     │           │  │  ├─ programme-form.tsx               # The basics. Planned as editor-tabs/basics.tsx — with one tab there are no tabs, and TP-56 is when the editor grows them
│  │     │           │  │  ├─ new-programme-form.tsx +spec     # The wizard's three questions. A draft needs its English title and nothing more, which is the prototype's own peErrors(f, full) rule
│  │     │           │  │  ├─ conflict-notice.tsx +spec        # Somebody else saved first (TP-55 criterion 2, as the person sees it). Its own component so the one thing nobody can reach by loading a page can still be rendered and read in both languages
│  │     │           │  │  ├─ form-values.ts                   # The programme as the form holds it. Its own file because a helper exported from a component module breaks fast refresh (TP-425)
│  │     │           │  │  ├─ editor-tabs.tsx +spec            # The tab bar itself: buttons and not links, because the five tabs are one read of one programme and a tab is not an address somebody arrives at (TP-56)
│  │     │           │  │  ├─ tabs.ts                          # Which tabs there are. Its own file for form-values.ts's reason: a constant exported from a component module breaks fast refresh (TP-56)
│  │     │           │  │  ├─ itinerary-form.tsx +spec         # Planned as editor-tabs/day-by-day.tsx. Add, remove and move a day, each card carrying its own place, start, length and things to do — the day-editor.tsx the plan has beside it, inline, because a card that is only ever used here is not a second component (TP-56)
│  │     │           │  │  ├─ photos-form.tsx +spec            # Planned as editor-tabs/photos.tsx. Not a form: uploading fills the gallery and only the save writes the row, so the one button that is not a submit is the one that sends a file (TP-56, D66)
│  │     │           │  │  ├─ policies-form.tsx +spec          # Planned as editor-tabs/policies-info.tsx
│  │     │           │  │  ├─ bilingual-lines.ts +spec         # A list of lines as a textarea and back. Its own file because three fields on two tabs ask the same question (TP-56)
│  │     │           │  │  ├─ schedule-form.tsx +spec          # Planned as components/schedule-dialog.tsx. The mode, the horizon, the cut-off, the group size and the blackout ranges. Nothing is hidden by the mode: a field the mode does not read still holds what was typed in it, and hiding it is how somebody loses the weekdays of a programme they are moving to daily (TP-57)
│  │     │           │  │  └─ departures-table.tsx +spec       # Planned as editor-tabs/departures-seats.tsx. Every date with its seats, its status and its guide, one row open at a time. Each row's form is uncontrolled and keyed by the date's own version, so a save somebody else made replaces the row rather than leaving a stale number in it (TP-57)
│  │     │           │  ├─ editor-tabs/
│  │     │           │  │  ├─ basics.tsx                       # Built as components/programme-form.tsx (TP-55)
│  │     │           │  │  ├─ content.tsx
│  │     │           │  │  ├─ day-by-day.tsx                   # Built as components/itinerary-form.tsx (TP-56)
│  │     │           │  │  ├─ photos.tsx                       # Built as components/photos-form.tsx (TP-56)
│  │     │           │  │  ├─ departures-seats.tsx             # Built as components/departures-table.tsx (TP-57)
│  │     │           │  │  ├─ price-deal.tsx
│  │     │           │  │  ├─ add-ons.tsx
│  │     │           │  │  ├─ route.tsx
│  │     │           │  │  ├─ policies-info.tsx                # Meeting point, guide, languages, level, FAQ and cancellation. Built as components/policies-form.tsx (TP-56)
│  │     │           │  │  ├─ seo.tsx
│  │     │           │  │  ├─ translations.tsx
│  │     │           │  │  ├─ agents.tsx
│  │     │           │  │  └─ history.tsx
│  │     │           │  └─ components/
│  │     │           │     ├─ publish-checklist.tsx            # Built inside components/publish-panel.tsx (TP-59): the list only ever appears with the button that asked for it, and TP-60 is the read that puts it up beforehand
│  │     │           │     ├─ schedule-dialog.tsx              # Built as components/schedule-form.tsx (TP-57). Not a dialog: the schedule is what the tab is for, and a dialog over it would cover the dates it changes
│  │     │           │     ├─ day-editor.tsx                   # Built inside components/itinerary-form.tsx (TP-56)
│  │     │           │     ├─ revision-diff.tsx
│  │     │           │     ├─ pricing-form.tsx +spec           # The pricing tab: seven fieldsets in the prototype's own order, two field arrays, and the preview panel (UC-S05, TP-58). Planned as pricing-rules-form.tsx and renamed, because it carries the deal and the payment terms as well. Every payment-term field is empty with the company's figure as its placeholder, which is the only thing on the screen that tells an empty field from a zero (D72)
│  │     │           │     ├─ pricing-form.module.css
│  │     │           │     ├─ publish-panel.tsx +spec          # The publish tab: where it stands, now or at a time, the optional reason, and the checklist a refusal brings back with each item linked to the tab that fixes it (UC-S06, TP-59). The picked time is Cairo's, through cairoInstant: the control holds a wall clock with no zone and the business runs in Cairo (D12)
│  │     │           │     ├─ publish-panel.module.css
│  │     │           │     ├─ quote-preview.tsx                # Built inside pricing-form.tsx (TP-58). It reads the form's live values through useWatch, so a separate component would be the same values passed down by hand - and a fieldset inside the form gets them for free
│  │     │           │     └─ waitlist-panel.tsx +spec         # The queue behind one date (TP-57), with the address and the number in dir="ltr" and no position column - TP-78 offers a freed seat to whoever still fits, so a number here would be a promise nothing keeps. It is pure: departures-table.tsx does the reading, or renderToStaticMarkup could only ever render "loading"
│  │     │           ├─ deals-vouchers/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ deals-list.tsx
│  │     │           │     ├─ deal-edit.tsx
│  │     │           │     ├─ vouchers-list.tsx
│  │     │           │     ├─ voucher-create.tsx
│  │     │           │     └─ voucher-edit.tsx
│  │     │           ├─ customers/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ customers-list.tsx
│  │     │           │  │  └─ customer-show.tsx
│  │     │           │  └─ components/
│  │     │           │     ├─ profile-panel.tsx
│  │     │           │     ├─ bookings-panel.tsx
│  │     │           │     ├─ money-panel.tsx
│  │     │           │     ├─ documents-panel.tsx
│  │     │           │     ├─ consent-panel.tsx
│  │     │           │     ├─ block-dialog.tsx
│  │     │           │     └─ merge-dialog.tsx
│  │     │           ├─ places/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ cities-list.tsx
│  │     │           │     ├─ city-edit.tsx
│  │     │           │     ├─ places-list.tsx
│  │     │           │     ├─ place-edit.tsx
│  │     │           │     ├─ places-map.tsx
│  │     │           │     ├─ guides-list.tsx
│  │     │           │     ├─ guide-edit.tsx
│  │     │           │     ├─ addons-list.tsx
│  │     │           │     └─ addon-edit.tsx
│  │     │           ├─ payments/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ payments-list.tsx
│  │     │           │  │  ├─ payment-show.tsx
│  │     │           │  │  ├─ refunds-list.tsx
│  │     │           │  │  └─ exchange-rates.tsx
│  │     │           │  └─ components/
│  │     │           │     ├─ record-payment-dialog.tsx
│  │     │           │     └─ refund-dialog.tsx
│  │     │           ├─ invoices/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ invoices-list.tsx
│  │     │           │     └─ invoice-show.tsx
│  │     │           ├─ reports/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ sales.tsx
│  │     │           │     ├─ profitability.tsx
│  │     │           │     ├─ add-ons.tsx
│  │     │           │     ├─ agents.tsx
│  │     │           │     ├─ discounts.tsx
│  │     │           │     └─ expenses.tsx
│  │     │           ├─ reviews/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  └─ reviews-list.tsx                 # Reply, hide and feature
│  │     │           │  └─ components/
│  │     │           │     └─ reply-dialog.tsx
│  │     │           ├─ inbox/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ inbox.tsx
│  │     │           │  │  └─ thread.tsx
│  │     │           │  └─ components/
│  │     │           │     ├─ thread-list.tsx
│  │     │           │     ├─ thread-view.tsx
│  │     │           │     ├─ reply-box.tsx
│  │     │           │     └─ assign-menu.tsx
│  │     │           ├─ ai-chats/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ ai-chats-list.tsx
│  │     │           │     ├─ ai-chat-show.tsx
│  │     │           │     ├─ ai-builder.tsx                   # Drafts a programme with AI
│  │     │           │     └─ ai-settings.tsx
│  │     │           ├─ broadcasts/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ broadcasts-list.tsx
│  │     │           │  │  └─ broadcast-create.tsx
│  │     │           │  └─ components/
│  │     │           │     └─ audience-builder.tsx
│  │     │           ├─ loyalty/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ tiers.tsx
│  │     │           │     ├─ rewards.tsx
│  │     │           │     └─ points-adjust.tsx
│  │     │           ├─ visitors/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ visitors-overview.tsx
│  │     │           │  │  ├─ live-visitors.tsx
│  │     │           │  │  └─ sessions.tsx
│  │     │           │  └─ components/
│  │     │           │     ├─ funnel-chart.tsx
│  │     │           │     └─ sources-table.tsx
│  │     │           ├─ campaigns/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ campaigns-list.tsx
│  │     │           │     ├─ campaign-show.tsx
│  │     │           │     ├─ ad-spend.tsx
│  │     │           │     └─ subscribers.tsx
│  │     │           ├─ whatsapp/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ connection.tsx
│  │     │           │  │  ├─ templates-list.tsx
│  │     │           │  │  ├─ template-edit.tsx
│  │     │           │  │  ├─ campaigns-list.tsx
│  │     │           │  │  └─ campaign-create.tsx
│  │     │           │  └─ components/
│  │     │           │     └─ template-preview.tsx
│  │     │           ├─ agents/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ applications-list.tsx
│  │     │           │  │  ├─ application-review.tsx
│  │     │           │  │  ├─ agents-list.tsx
│  │     │           │  │  ├─ agent-show.tsx
│  │     │           │  │  ├─ commissions-list.tsx
│  │     │           │  │  ├─ payout-requests.tsx
│  │     │           │  │  ├─ payout-batches.tsx
│  │     │           │  │  ├─ fraud-flags.tsx
│  │     │           │  │  ├─ notices-list.tsx
│  │     │           │  │  ├─ notice-create.tsx
│  │     │           │  │  └─ programme-rules.tsx              # Commission rates, referral window and payout rule
│  │     │           │  └─ components/
│  │     │           │     ├─ agent-stats.tsx
│  │     │           │     ├─ commission-adjust-dialog.tsx
│  │     │           │     └─ batch-export-dialog.tsx
│  │     │           ├─ team/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ paths.ts                            # Planned as resources.ts, which is Refine's word. This app is react-router (D44), so the one thing to export is the addresses - and TEAM_PATH is /team, because menuFor builds every menu entry as /<section> (TP-72)
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ team-page.tsx                    # Planned as staff-list.tsx, staff-invite.tsx and staff-edit.tsx: one page, because inviting somebody and editing a row are both done beside the list a person is already reading (TP-72)
│  │     │           │  │  ├─ team-page.module.css
│  │     │           │  │  ├─ team-page.spec.tsx
│  │     │           │  │  ├─ roles-page.tsx                   # Planned as roles-list.tsx and role-permissions.tsx: the roles are nine rows and the grid is what anybody opens them for
│  │     │           │  │  ├─ accept-invite-page.tsx           # The page the invitation email opens. Public, so it is outside the guard (TP-72)
│  │     │           │  │  └─ accept-invite-page.spec.tsx
│  │     │           │  └─ components/
│  │     │           │     ├─ team-table.tsx +spec             # Who is on the team, what each one reaches, and what may be done to them
│  │     │           │     ├─ team-table.module.css
│  │     │           │     ├─ invite-form.tsx
│  │     │           │     ├─ invite-form.module.css
│  │     │           │     ├─ role-grid.tsx +spec              # Sixteen rows of levels, offering only what the catalogue can store
│  │     │           │     ├─ role-grid.module.css
│  │     │           │     ├─ accept-invite-form.tsx
│  │     │           │     └─ accept-invite-form.module.css
│  │     │           ├─ settings/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  └─ pages/
│  │     │           │     ├─ settings-page.tsx +spec          # The hub the menu's Settings row opens, and the panels this person reaches. One of them today, the activity log (TP-75)
│  │     │           │     ├─ settings-page.module.css
│  │     │           │     ├─ company.tsx
│  │     │           │     ├─ booking-payments.tsx             # Deposit, due days, resident price and payment methods
│  │     │           │     ├─ languages.tsx
│  │     │           │     └─ feature-switches.tsx
│  │     │           ├─ content/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  ├─ website-pages.tsx                # Home section order and pages
│  │     │           │  │  ├─ texts.tsx                        # Booking, payment and app texts
│  │     │           │  │  ├─ journal-list.tsx
│  │     │           │  │  └─ post-edit.tsx
│  │     │           │  └─ components/
│  │     │           │     ├─ home-layout-editor.tsx
│  │     │           │     └─ page-editor.tsx
│  │     │           ├─ media/
│  │     │           │  ├─ index.ts
│  │     │           │  ├─ resources.ts
│  │     │           │  ├─ api.ts
│  │     │           │  ├─ pages/
│  │     │           │  │  └─ media-library.tsx
│  │     │           │  └─ components/
│  │     │           │     └─ media-picker.tsx
│  │     │           └─ audit-log/
│  │     │              ├─ index.ts
│  │     │              ├─ resources.ts                        # Deliberately not built: Refine's resource descriptor, and D29 chose react-router for these apps. The route lives in router.tsx and the data in a loader (TP-75)
│  │     │              ├─ api.ts +spec                        # listAudit, and loadAudit which reads the filters off the address. Falls back to the actors on the page when GET /staff is refused, because team.view is a different permission (TP-75)
│  │     │              ├─ cairo-day.ts                        # A date input holds a day and no zone; the endpoint takes an instant. The Cairo offset is read, never written down: Egypt is +02:00 in winter and +03:00 in summer (D12, TP-75)
│  │     │              ├─ audit-row.ts +spec                  # How one row reads: who did it, and the before/after table. Pure, and in its own file because a helper exported from a component module breaks fast refresh (TP-75)
│  │     │              ├─ paths.ts
│  │     │              ├─ components/
│  │     │              │  ├─ audit-filters.tsx                # A plain method="get" form, so a view can be kept, sent and gone back to
│  │     │              │  ├─ audit-filters.module.css
│  │     │              │  ├─ audit-list.tsx                   # One <details> per entry: who, when, from which address, and what changed
│  │     │              │  ├─ audit-list.module.css
│  │     │              │  ├─ audit-diff.tsx                   # The before and after side by side, with a masked value marked rather than printed
│  │     │              │  └─ audit-diff.module.css
│  │     │              └─ pages/
│  │     │                 ├─ audit-page.tsx +spec
│  │     │                 └─ audit-page.module.css
│  │     └─ tests/                                             # Playwright, one folder per portal
│  │        ├─ client/
│  │        │  └─ e2e/
│  │        │     ├─ sign-in.spec.ts
│  │        │     ├─ trips.spec.ts
│  │        │     └─ pay-balance.spec.ts
│  │        ├─ agent/
│  │        │  └─ e2e/
│  │        │     ├─ apply.spec.ts
│  │        │     └─ commissions.spec.ts
│  │        └─ admin/
│  │           └─ e2e/
│  │              ├─ sign-in.spec.ts
│  │              ├─ programme-editor.spec.ts
│  │              ├─ bookings.spec.ts
│  │              └─ permissions.spec.ts
│  └─ packages/                                                # Frontend packages only
│     ├─ api-client/
│     │  ├─ package.json
│     │  ├─ orval.config.ts                                    # One client per portal from backend/apps/api/openapi/*.json
│     │  ├─ eslint.config.mjs
│     │  ├─ scripts/
│     │  │  └─ ensure-portal-entry.mjs                         # orval writes no endpoints file for a contract with no paths; this keeps the four entry points resolvable
│     │  └─ src/
│     │     ├─ index.ts
│     │     ├─ http.ts                                         # fetch with credentials, errors turned into ApiError; the app sets the origin
│     │     ├─ errors.ts                                       # ApiError and the error code -> translation key
│     │     └─ generated/                                      # Generated automatically, never edited by hand; each app imports only its own portal
│     │        ├─ website/
│     │        │  ├─ endpoints.ts
│     │        │  ├─ models/                                   # One file per model, plus index.ts
│     │        │  └─ zod.ts
│     │        ├─ client/
│     │        │  ├─ endpoints.ts
│     │        │  ├─ models/
│     │        │  └─ zod.ts
│     │        ├─ agent/
│     │        │  ├─ endpoints.ts
│     │        │  ├─ models/
│     │        │  └─ zod.ts
│     │        └─ admin/
│     │           ├─ endpoints.ts
│     │           ├─ models/
│     │           └─ zod.ts
│     ├─ shared/                                               # Code shared by web and admin, no UI components
│     │  ├─ package.json
│     │  ├─ tsconfig.json
│     │  ├─ tsconfig.spec.json
│     │  ├─ vitest.config.mts
│     │  ├─ src/
│     │  │  ├─ index.ts
│     │  │  ├─ i18n/
│     │  │  │  ├─ language.ts +spec                            # Which languages there are, which way each runs, and what to call each one. Moved here from apps/dashboards by TP-39, when the website needed the same answers
│     │  │  │  └─ text.ts +spec                                # Picks the text out of a { en, ar } column, with English as the fallback
│     │  │  ├─ format/
│     │  │  │  ├─ money.ts +spec                               # Minor units to display text, e.g. $1,250 or EGP 1,250 (Arabic digits in AR). Holds the dates and the list prose too until date.ts is split out
│     │  │  │  ├─ cairo.ts +spec                               # The other direction: a date or datetime-local control holds a wall clock with no zone and the API takes an instant, so cairoInstant and cairoLocalValue convert and cairoOffset reads the offset at the time being named - Egypt is +02:00 in winter and +03:00 since 2023, so a constant is right for half the year. Moved out of apps/dashboards by TP-59, which is the second screen TP-75 said would earn the move
│     │  │  │  ├─ date.ts +spec                                # Cairo time and Arabic digits
│     │  │  │  ├─ number.ts +spec
│     │  │  │  └─ phone.ts +spec
│     │  │  ├─ hooks/
│     │  │  │  ├─ use-debounce.ts
│     │  │  │  ├─ use-media-query.ts
│     │  │  │  ├─ use-countdown.ts                             # Countdown for deals
│     │  │  │  ├─ use-url-state.ts                             # Keeps filters in the page URL
│     │  │  │  └─ use-local-storage.ts
│     │  │  ├─ utils/
│     │  │  │  └─ invariant.ts
│     │  │  └─ types/
│     │  │     └─ index.ts
│     │  └─ messages/
│     │     ├─ common.en.json
│     │     └─ common.ar.json
│     ├─ ui/
│     │  ├─ package.json
│     │  ├─ vitest.config.mts
│     │  ├─ tsconfig.spec.json                                 # Node types for the specs only, so a component cannot reach process
│     │  └─ src/
│     │     ├─ index.ts
│     │     ├─ lib/
│     │     │  └─ cn.ts
│     │     ├─ styles/
│     │     │  ├─ tokens.css                                   # Colour, type, spacing and radius, measured out of design/ (TP-426)
│     │     │  ├─ base.css                                     # The page defaults on top of them: focus, no sideways scroll, RTL
│     │     │  └─ tokens.spec.ts                               # Keeps the CSS names and the TypeScript names from drifting apart
│     │     └─ components/
│     │        ├─ button.tsx
│     │        ├─ input.tsx
│     │        ├─ select.tsx                                   # Replaces TpSelect
│     │        ├─ pager.tsx                                    # Replaces TpPager
│     │        ├─ table.tsx
│     │        ├─ card.tsx
│     │        ├─ chip.tsx
│     │        ├─ badge.tsx
│     │        ├─ dialog.tsx
│     │        ├─ sheet.tsx
│     │        ├─ tabs.tsx
│     │        ├─ toast.tsx
│     │        ├─ tooltip.tsx
│     │        ├─ skeleton.tsx
│     │        ├─ empty-state.tsx
│     │        ├─ date-picker.tsx
│     │        ├─ counter.tsx                                  # Traveller counter
│     │        └─ rating-stars.tsx
│     └─ config/
│        ├─ package.json
│        ├─ eslint/
│        │  ├─ base.mjs
│        │  ├─ boundaries.mjs                                  # A feature is imported only through its index.ts; nothing reaches into another feature
│        │  └─ frontend.mjs                                    # Composes the two above and scopes them: react-refresh for the dashboards, Node globals for the website
│        ├─ tsconfig/
│        │  ├─ base.json
│        │  ├─ nextjs.json
│        │  └─ vite.json
│        ├─ prettier/
│        │  └─ index.mjs
│        └─ vite/
│           └─ dashboard.ts                                    # One Vite setup for the three dashboards; the port is the only difference between them
├─ infra/
│  ├─ README.md                                                # How to run everything, what is mounted and what that costs
│  ├─ docker/
│  │  ├─ api.Dockerfile                                        # One image that runs as api or worker
│  │  ├─ website.Dockerfile
│  │  └─ dashboard.Dockerfile                                  # Builds one dashboard (client, agent or admin) as static files served by Caddy
│  ├─ compose/
│  │  ├─ compose.dev.yml                                       # The whole stack for development: database, storage, mail, api, worker and the four apps
│  │  ├─ compose.prod.yml                                      # caddy (serves the three dashboards), website, api, worker and postgres
│  │  ├─ .env.staging.example
│  │  └─ .env.production.example
│  ├─ caddy/
│  │  ├─ Caddyfile                                             # HTTPS and the domains tourpass.com, app., partners., admin. and api.; the domain comes from SITE_DOMAIN so staging and production share one file
│  │  └─ dashboard.Caddyfile                                   # Inside a dashboard image: static files with a single-page-app fallback
│  ├─ postman/
│  │  ├─ tourpass.postman_collection.json                      # Smoke test of a running stack: the API, the four apps, Mailpit and MinIO
│  │  └─ tourpass.postman_environment.json                     # The default local ports, one variable per service
│  ├─ backup/
│  │  ├─ backup.sh                                             # Daily pg_dump to external storage
│  │  ├─ restore.sh
│  │  └─ README.md                                             # Restore test every month
│  └─ scripts/
│     ├─ deploy.sh                                             # Pull, migrate, replace, check, roll back on failure. Run on the server by deploy.yml or by hand
│     ├─ rollback.sh                                           # Put the previous tag back. Code only: there are no down migrations
│     ├─ healthcheck.sh                                        # Asks the public hostnames over HTTPS, not the containers
│     └─ check-release-tag.sh                                  # Fails when the version the manifest says is released carries no tag: a release pull request merged by hand never gets one (TP-456)
├─ docs/
│  ├─ backlog/                                                 # Initial Jira backlog; Jira is the source of truth after import
│  │  ├─ source.mjs                                            # Versions, epics, acceptance criteria, tasks and sub-task rules
│  │  ├─ build.mjs                                             # Builds backlog.json and BACKLOG.md; checks every use case is in exactly one epic
│  │  ├─ backlog.json                                          # What is pushed to Jira (368 issues)
│  │  └─ BACKLOG.md                                            # Readable backlog by version and epic
│  ├─ ARCHITECTURE.md
│  ├─ CLEAN-CODE.md
│  ├─ DATA-MODEL.md                                            # Exists
│  ├─ DECISIONS.md
│  ├─ INFRASTRUCTURE.md                                        # Stack, infrastructure, quality attributes, database properties and this tree
│  ├─ PLAN.md                                                  # Exists; to be rewritten for the MVP
│  ├─ SCREENS.md                                               # Exists
│  ├─ SDLC.md                                                  # Scrum, Jira hierarchy, Definition of Ready and Done, testing, Git and Jira
│  ├─ SRS.md
│  ├─ diagrams/                                                # Generated from tools/model.mjs; do not edit mermaid/, plantuml/ or drawio/ by hand
│  │  ├─ README.md                                             # Index of all diagrams, how to view and regenerate them
│  │  ├─ USE-CASES.md                                          # Use-case catalogue and the staff access matrix
│  │  ├─ tools/
│  │  │  ├─ model.mjs                                          # Single source for every diagram
│  │  │  ├─ generate.mjs                                       # Writes the Mermaid, PlantUML and draw.io files from model.mjs
│  │  │  ├─ build-page.mjs                                     # Builds the one-page HTML view of all diagrams (the claude.ai artifact page)
│  │  │  └─ page-template.html                                 # Styles for that page
│  │  ├─ mermaid/
│  │  │  ├─ context.md
│  │  │  ├─ erd-agents.md
│  │  │  ├─ erd-availability.md
│  │  │  ├─ erd-booking.md
│  │  │  ├─ erd-catalog.md
│  │  │  ├─ erd-engagement.md
│  │  │  ├─ erd-full.md
│  │  │  ├─ erd-marketing.md
│  │  │  ├─ erd-overview.md
│  │  │  ├─ erd-payments.md
│  │  │  ├─ erd-system.md
│  │  │  ├─ sequence-agent.md
│  │  │  ├─ sequence-ai-planner.md
│  │  │  ├─ sequence-balance-reminder.md
│  │  │  ├─ sequence-booking-deposit.md
│  │  │  ├─ sequence-cancel-waitlist.md
│  │  │  ├─ sequence-customer-sign-in.md
│  │  │  ├─ sequence-hold-expiry.md
│  │  │  ├─ sequence-phone-booking.md
│  │  │  ├─ sequence-publish-programme.md
│  │  │  ├─ sequence-staff-sign-in.md
│  │  │  ├─ sequence-whatsapp-campaign.md
│  │  │  ├─ use-case-admin-growth.md
│  │  │  ├─ use-case-admin-operations.md
│  │  │  ├─ use-case-agent-dashboard.md
│  │  │  ├─ use-case-automated-jobs.md
│  │  │  ├─ use-case-client-dashboard.md
│  │  │  ├─ use-case-overview.md
│  │  │  ├─ use-case-website-booking.md
│  │  │  └─ use-case-website.md
│  │  ├─ plantuml/
│  │  │  ├─ context.puml
│  │  │  ├─ erd-agents.puml
│  │  │  ├─ erd-availability.puml
│  │  │  ├─ erd-booking.puml
│  │  │  ├─ erd-catalog.puml
│  │  │  ├─ erd-engagement.puml
│  │  │  ├─ erd-full.puml
│  │  │  ├─ erd-marketing.puml
│  │  │  ├─ erd-overview.puml
│  │  │  ├─ erd-payments.puml
│  │  │  ├─ erd-system.puml
│  │  │  ├─ sequence-agent.puml
│  │  │  ├─ sequence-ai-planner.puml
│  │  │  ├─ sequence-balance-reminder.puml
│  │  │  ├─ sequence-booking-deposit.puml
│  │  │  ├─ sequence-cancel-waitlist.puml
│  │  │  ├─ sequence-customer-sign-in.puml
│  │  │  ├─ sequence-hold-expiry.puml
│  │  │  ├─ sequence-phone-booking.puml
│  │  │  ├─ sequence-publish-programme.puml
│  │  │  ├─ sequence-staff-sign-in.puml
│  │  │  ├─ sequence-whatsapp-campaign.puml
│  │  │  ├─ use-case-admin-growth.puml
│  │  │  ├─ use-case-admin-operations.puml
│  │  │  ├─ use-case-agent-dashboard.puml
│  │  │  ├─ use-case-automated-jobs.puml
│  │  │  ├─ use-case-client-dashboard.puml
│  │  │  ├─ use-case-overview.puml
│  │  │  ├─ use-case-website-booking.puml
│  │  │  └─ use-case-website.puml
│  │  └─ drawio/
│  │     └─ tourpass.drawio                                    # One page per diagram (30 pages)
│  ├─ runbooks/
│  │  ├─ deploy.md
│  │  ├─ rollback.md
│  │  ├─ backup-restore.md
│  │  ├─ incident.md
│  │  └─ rotate-secrets.md
│  └─ structure/                                               # Source of the file tree in INFRASTRUCTURE.md section 7
│     ├─ structure.txt                                         # The tree: two spaces per level, "# note", "+spec", "@feature"
│     ├─ render.mjs                                            # Checks structure.txt and rewrites the appendix tree and file count
│     ├─ snapshot.mjs                                          # Writes BUILT.md from git: what the repository holds today, against the plan
│     ├─ BUILT.md                                              # Generated. What exists now, so the gap to structure.txt is a number
│     └─ page/
│        └─ index.html                                         # Searchable page of every path (claude.ai artifact); publish with structure.txt beside it
├─ design/                                                     # The current prototype (81 files): reference only, never deployed
├─ seed/
│  ├─ seed-db.json                                             # Exists
│  └─ seed-catalog.json                                        # Exists
├─ .github/
│  ├─ workflows/
│  │  ├─ backend-ci.yml                                        # Runs only when backend/ changes: lint, tests with Postgres, build
│  │  ├─ frontend-ci.yml                                       # Runs only when frontend/ changes: lint, typecheck, tests, build for the four apps
│  │  ├─ contract-check.yml                                    # Regenerates every portal client from openapi/*.json and fails if a frontend app is out of date
│  │  ├─ docker-build.yml                                      # Builds the six images on every pull request; pushes them to ghcr tagged with the commit on merge to main
│  │  ├─ deploy.yml                                            # Staging on merge to main, production on a release tag. One file, not two: the steps are identical and only the tag and the environment differ, so two files would be the same script twice (TP-85)
│  │  ├─ release-please.yml                                    # Keeps the release pull request open; merging it writes the changelog and the tag
│  │  └─ commit-lint.yml                                       # Checks every commit message on a pull request, where --no-verify cannot reach
│  ├─ CODEOWNERS                                               # Who reviews backend/ and who reviews frontend/
│  ├─ pull_request_template.md
│  └─ dependabot.yml
├─ .husky/
│  ├─ pre-commit                                               # lint-staged
│  └─ commit-msg                                               # commitlint
├─ .vscode/
│  ├─ extensions.json                                          # Mermaid, PlantUML, draw.io, ESLint and Prisma
│  └─ settings.json
├─ compose.yaml                                                # Entry point for docker compose; includes infra/compose/compose.dev.yml
├─ .env.example                                                # Host ports and COMPOSE_PROFILES, so one command can start one tier or all of it
├─ .editorconfig
├─ .gitattributes                                              # Every text file is stored and checked out with LF, whatever the machine
├─ .gitignore
├─ .nvmrc                                                      # The one Node version
├─ package.json                                                # Repo tooling only: husky, commitlint and release-please, no app code
├─ commitlint.config.cjs
├─ release-please-config.json
├─ .release-please-manifest.json                               # The single platform version number
├─ CHANGELOG.md                                                # Generated from commit messages
├─ tourpass-architecture-review.md                             # Reusable architecture playbook: the decisions, their cost, and the traps. Written to be copied into a new project
├─ CLAUDE.md                                                   # Exists
└─ README.md                                                   # Exists
```

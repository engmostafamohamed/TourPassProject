# Build plan

One phase = one branch and one pull request. Each phase ends with its checks passing.
Copy the prompt of a phase into Claude Code (plan mode first, then let it build).

---

## Phase 0 — Foundations
**Build:** monorepo (pnpm + Turborepo), `apps/web`, `apps/admin`, `apps/api`, `packages/ui`, `packages/shared` (types, money, i18n helpers), Docker Compose (Postgres, Redis, MinIO), env files with `.env.example` only, lint/format, CI running tests.
**Done when:** `pnpm dev` starts all three apps; CI green.

> Prompt: *Read CLAUDE.md and docs/PLAN.md. Set up Phase 0 exactly as described: the monorepo, the three apps, the two packages, Docker Compose and CI. Put no secret in any committed file. Show me the plan first.*

## Phase 1 — Database and seed
**Build:** Prisma schema from `docs/DATA-MODEL.md` (programmes and their days, departures, pricing, policies, info incl. guide; add-ons; routes; bookings and travellers; customers; payments/txs; invoices; deals; vouchers; reviews; agents and commissions/payouts; staff/roles/permissions; guides; places and cities; messages/threads; notifications; WhatsApp templates/campaigns; visits; audit; settings). A seed script that loads `seed/catalog.json` and `seed/db.json` (merging `meta[id]` over the catalogue programmes like `design/tour-data.js → mergeProgram`).
**Done when:** `pnpm db:seed` loads every row; counts match the prototype (73 bookings, 25 customers, 116 add-ons, 12 programmes, 8 guides, 16 reviews…).

> Prompt: *Phase 1. Read docs/DATA-MODEL.md, seed/*.json and design/tour-data.js (mergeProgram, dayInfo, guideOf). Design the Prisma schema, explain the tables, then write the migration and the seed script. Money in minor units.*

## Phase 2 — Business rules in the API
**Build:** port and unit-test the rules from `design/tp-store.js` (`progx`: schedule modes, departures and seats left, cut-off, blackout, min/max pax, guaranteed departures, pricing quote with children/single rooms/seasons/tiers/vehicle/deal, deposit and balance dates, reminders, waitlist; cancellation rules; agent commission incl. net price), `design/trip-ai.js` (`planPrice`), and the rating from reviews.
**Done when:** a test per rule, with the same numbers the prototype gives (write the expected values by running the prototype).

> Prompt: *Phase 2. Find progx in design/tp-store.js and list every rule it implements. Port them to apps/api/src/domain as pure functions with Vitest tests. Use the prototype as the source of truth for expected values.*

## Phase 3 — API
**Build:** REST endpoints (OpenAPI) for the website (catalogue, programme, departures, quote, places, reviews), booking (hold, create, pay intent, webhook), customers (OTP auth, my trips, invoices, messages), admin (CRUD for every section, with role permissions and audit log), agents. Background jobs: reminders, waitlist offers, scheduled publishing.
**Done when:** OpenAPI spec published; integration tests for booking end to end.

## Phase 4 — Website (apps/web)
**Build:** every page in `screens/web-*.jpg` and `docs/SCREENS.md`, EN/AR (RTL), currencies, SEO (titles/descriptions from the programme's SEO fields, sitemap), the programme page with timeline/departures/deposit/before-you-book/guide/rating, the destinations page with the city guide.
**Done when:** Playwright: EN desktop + AR phone for each page; no horizontal scroll at 390 px; Lighthouse ≥ 90.

> Prompt: *Phase 4. Build the website pages from design/tourpass.html and screens/web-*.jpg against the API. Start with the programme page. Match layout and copy; use packages/ui.*

## Phase 5 — Booking page
**Build:** the 4 steps from `design/tourpass-booking.html` (`screens/booking-step1.jpg`), deposit/full payment with the provider, vouchers, agent links, waitlist on full dates, confirmation + email/WhatsApp.
**Done when:** a booking paid in the provider's test mode appears in admin with the right totals.

## Phase 6 — Admin (apps/admin)
**Build in this order:** sign-in + roles → Programmes (list + full editor, `screens/admin-programme-editor.jpg`) → Bookings → Customers → Payments/Invoices → Deals & vouchers → Reviews → Messages/AI chats → Places → Agents → Reports/Visitors → Broadcasts/Campaigns/Loyalty → Team → Settings (website & pages, payments, WhatsApp, AI, languages).
**Done when:** each section's Playwright test; every long list paginated; permissions enforced by the API.

## Phase 7 — Client app (`/app`, PWA)
**Build:** `design/tourpass-app.html`: dashboard, my trips with route map and progress, pay balance, invoices, wallet, loyalty, vouchers, deals, messages, notifications, custom-trip builder, reviews. Installable PWA, push notifications later.

## Phase 8 — AI features (server-side Claude API)
**Build:** website AI chat (`design/TpAi.dc.html` + `trip-ai.js`): answers, trip picks, custom plans with price; AI city guide (`explore-kit.js`): places per city and interests, links built from names (Google Maps / Wikipedia), picks → plan; admin AI programme builder. Cache answers, rate-limit per visitor, log chats to "AI chats".

## Phase 8b — Logs & monitoring (Admin → Settings → Logs & monitoring)
The prototype has the full screen (`design/tourpass-admin.html`, search `lmVals`, `lmHealth`, `lmCheck`; store side `design/tp-store.js`, search `logSign`, `logError`, `logOut`). Build the same six parts against real services:
- **Activity**: an append-only `audit_log` table written by the API on every admin write: actor, action, section, target, kind (change / money / security / removal / settings) and a JSON diff (field, before, after). Nobody can edit or delete rows; retention job deletes past the kept period.
- **Sign-ins & security**: `auth_events` table (staff, agents, travellers): success/failure, reason, method (password, OTP, 2FA), device (from user agent), IP-based country, new-device flag; account lockout from Settings → Security; unlock from the screen.
- **Errors**: Sentry (browser SDK in web/admin/app, Node SDK in the API). The screen reads Sentry's issues API (grouped, counts, first/last seen, resolve/ignore) or mirrors them into an `error_groups` table via webhook.
- **System health**: an API `/health` aggregator: database, Redis/queues (last run of each job), payment provider status and failure rate, WhatsApp Cloud API token/number status, Claude API reachability, mail provider, storage, last deploy. External uptime check (Better Stack or UptimeRobot) on the website, booking and API.
- **Messages & services**: a `deliveries` table for every WhatsApp/e-mail/push/AI call/payment webhook/job run with status and provider error.
- **Alerts & retention**: rules stored in settings, evaluated by a BullMQ repeatable job every few minutes; alerts to the admin bell, e-mail and WhatsApp; retention per log type; personal data masked in logs (e-mail, phone, passport).
- Metrics/traces: OpenTelemetry from the API to Grafana (or a hosted equivalent); structured JSON logs (pino) shipped to Loki/Better Stack.
**Done when:** each tab reads real data; a failing payment in test mode, a wrong password and a thrown error each appear within a minute; an alert reaches the bell and e-mail.

## Phase 9 — Integrations and launch
WhatsApp Cloud API (templates, campaigns, opt-out page), email (SMTP/provider), analytics, backups, monitoring, error tracking, privacy pages, deployment (e.g. Vercel for the Next apps, a container host for the API, managed Postgres/Redis).

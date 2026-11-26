## Design source
The design is the claude.ai artifact https://claude.ai/artifact/KJ3CGpZ57ivKDKEePSMo3U.
At the start of every task: re-read it, update design/, docs/ and seed/ from it,
and tell me what changed since the last copy before writing any code.
- Scope of that update: only the files that come from the artifact (`design/`, `seed/seed-db.json`, `seed/seed-catalog.json`, `docs/PLAN.md`, `docs/DATA-MODEL.md`, `docs/SCREENS.md`). Never overwrite the docs we wrote ourselves (`docs/INFRASTRUCTURE.md`, `docs/SDLC.md`, `docs/diagrams/`, `docs/backlog/`, `docs/structure/`).
- If the artifact changes a business rule, a screen or the data model, list what in our docs and diagrams must follow, and ask before changing them.

# TourPass: build the real product from the prototype

TourPass is a tour-booking business in Egypt that will launch with real customers and real payments. This repository turns a complete, working **prototype** (`design/`) into a production product. Right now the repo holds the design work only (docs, diagrams, backlog); no application code exists yet.

---

## Working with Claude (portable: copy this section into a new project)

- **Language:** talk with the user in **Arabic** in chat (technical terms may stay in English). Write **everything else in English**: files, docs, diagrams, code, comments, commit messages, Jira issues, artifact pages. The only Arabic in files is real product content (e.g. `messages/ar.json`, Arabic seed data).
- **Plan before building:** for anything beyond a small edit, use plan mode. Read the relevant docs and prototype files, ask the open decisions with AskUserQuestion (recommended option first), then build.
- **Ask before outward actions:** never commit, push, open PRs, or create, change or delete Jira issues without the user's explicit OK. For bulk changes (e.g. creating the backlog in Jira), show a dry run with counts first.
- **No secrets anywhere:** never ask the user to paste passwords or tokens; connect services with OAuth connectors (claude.ai → Settings → Connectors). Secrets live only in server environment variables.
- **One source, generated outputs (DRY):** diagrams, backlog and the file tree are generated from one source each. Edit the source and rerun its tool; never hand-edit generated files (see Commands).
- **Verify, then report honestly:** run the checks (tool runs, tests, parsers) before saying something is done. Say what could not be checked (e.g. PlantUML needs Java).
- **Keep docs in sync:** a change to structure, rules or flows updates `docs/INFRASTRUCTURE.md`, the diagram model, the backlog source and this file in the same change.
- **Reuse in a new project:** copy `docs/INFRASTRUCTURE.md` (sections 1–6 are generic), `docs/SDLC.md`, `docs/diagrams/tools/` (generate.mjs + build-page.mjs, then write a new model.mjs), `docs/backlog/build.mjs` (write a new source.mjs), `docs/structure/render.mjs`, and this section.

---

## What is in this repo

| Path | What it is | How to use it |
|---|---|---|
| `design/` | The prototype: every page, component and behaviour as plain HTML + JS on a small runtime (`support.js`). | **Reference only.** Read it for layouts, copy, flows, rules and edge cases. Never ship it or copy its runtime. Run it with `npx serve design` and open `index.html`. |
| `seed/seed-db.json`, `seed/seed-catalog.json` | Prototype database and catalogue (demo data). | Seed script input. Passports, phones and passwords in it are fake demo values. |
| `docs/INFRASTRUCTURE.md` | Stack, infrastructure, quality attributes, database properties, versioning, structure template, **naming conventions**, and the full TourPass file tree (appendix). | The architecture reference. Read §6 before creating any folder or file. |
| `docs/SDLC.md` | Scrum, Jira hierarchy, Definition of Ready and Done, testing, Git and Jira, environments. | How we work. |
| `docs/diagrams/` | 30 diagrams (context, 8 use case, 10 ERD, 11 sequence) in Mermaid, PlantUML and draw.io; `USE-CASES.md` lists 101 use cases and the staff access matrix. | Generated from `tools/model.mjs`. |
| `docs/backlog/` | Initial Jira backlog: `BACKLOG.md` (readable), `backlog.json` (to push), `source.mjs` + `build.mjs`. | Jira is the source of truth once imported. |
| `docs/structure/` | `structure.txt` (source of the file tree), `render.mjs`, and the searchable page. | Edit `structure.txt`, then run `render.mjs`. |
| `docs/DATA-MODEL.md` | Every prototype collection with its fields. | Input; the ERDs in `docs/diagrams/` supersede it. |
| `docs/SCREENS.md` | Every prototype screen and the file that holds it. | Map of the screens. |
| `docs/PLAN.md` | The original handoff build plan. | **Outdated** where it disagrees with INFRASTRUCTURE.md, SDLC.md or the backlog (it still names `apps/web`, `apps/admin`, Stripe and Redis). The newer docs win. |

Screenshots (`screens/`) and a single-file prototype were only in the zip handoff, not in this repo.

---

## Architecture (decided)

- **Two independent workspaces in one repo:** `backend/` and `frontend/`, each with its own `package.json`, lockfile and `packages/shared`. The only link is **one OpenAPI contract per portal** (`backend/apps/api/openapi/<portal>.json`); each frontend app imports only its own portal client.
- **Backend:** NestJS Modular Monolith in `backend/apps/api/src/`, organized on two axes:
  - `portals/<portal>/<feature>/` holds the HTTP layer only: controllers, DTOs and guards.
  - `modules/<domain>/` holds the business rules and owns the tables (23 domain modules).
  - `platform/` holds the technical plumbing.
- **Portals:**

  | Portal | Route prefix | Frontend app | Host |
  |---|---|---|---|
  | `website` | `/api/v1/website` | Next.js | tourpass.com |
  | `client-dashboard` | `/api/v1/client` | React + Vite PWA | app.tourpass.com |
  | `agent-dashboard` | `/api/v1/agent` | React + Vite | partners.tourpass.com |
  | `admin-dashboard` | `/api/v1/admin` | React + Vite + Refine | admin.tourpass.com |
  | `webhooks` | `/api/v1/webhooks` | – | api.tourpass.com |

  Feature folder names are identical in `portals/<portal>/` and `frontend/apps/<portal>/src/features/`.
- **Data:** PostgreSQL + Prisma, one schema file per module. Money is an integer in minor units plus a currency; translated text is `jsonb` `{ en, ar }`; times are stored in UTC; trip dates are `date`.
- **Jobs:** pg-boss inside Postgres. Events are published in the same transaction.
- **Payments:** Paymob only, behind a `PaymentGateway` port. Stripe does not onboard companies registered in Egypt.
- **Messages:** email in the MVP; WhatsApp Cloud API later. **AI:** Claude API from the backend only.
- **Hosting:** VPS + Docker Compose + Caddy + Cloudflare, with S3-compatible storage (R2). Staging deploys on merge to `main`; production deploys on a release tag.
- **Sessions:** not stateless, so the load balancer uses sticky sessions. The customer cookie is on `.tourpass.com` (shared by the website and the client dashboard); agent and staff cookies stay host-only.
- **Changed from the original handoff:** Stripe → Paymob; Redis/BullMQ → pg-boss; Next.js admin → Vite + Refine; Vercel → VPS; `apps/web` split into four apps; one OpenAPI file → one per portal.

---

## Rules that must hold

- **Secrets** (payment keys, WhatsApp token, Claude key, SMTP) live only in server environment variables. Never in database rows clients read, frontend code or `NEXT_PUBLIC_*`.
- **Portals hold HTTP only.** No Prisma and no business rules in `portals/`.
- **Each domain module owns its tables.** A rule lives in exactly one module; portals and modules use a module only through its `index.ts`. There are no circular dependencies; modules never import portals.
- **The frontend never decides money, permissions or status.** The API calculates prices and checks every permission.
- **Business rules come from the prototype, not guesses.** The key rules are in:
  - `design/tp-store.js`:
    - `progx`: departures, seats, cut-off, blackout, min/max pax, pricing (child, single, seasons, tiers, vehicle), deposit, balance days, reminders and the waitlist.
    - Cancellation rules, and agent commission including net price.
  - `design/tour-data.js`: programme merge, day details, guide, and rating from reviews.

  Port each rule as a tested function before building its screen. Prices must match `test/golden/prototype-quotes.json`.
- **Do not copy the prototype's demo shortcuts:**
  - It accepts the total from the browser.
  - It auto-creates customer passwords (`tourpass` + phone digits).
  - It has static staff logins.
  - It computes departures without storing them; we store `Departure` rows and lock them.
- **Money:** integer minor units with a currency. The prototype's prices are USD, with EGP shown via a rate (`design/tour-money.js`).
- **Languages:** every text a traveller reads exists in English and Arabic. Arabic pages are `dir="rtl"`; numbers may use Arabic digits.
- **Accessibility and phones:** no horizontal scroll at 390px, visible focus, and a label on every control.
- **Privacy:** passports and payout details are encrypted. Staging never holds real personal data. Follow Egypt's Personal Data Protection Law (No. 151 of 2020).

**Naming conventions:** see `docs/INFRASTRUCTURE.md` §6.5. In short:
- **Folders and files:** kebab-case with role suffixes (`.controller.ts`, `.command.ts`, `.query.ts`, `.dto.ts`, `.job.ts`, `.spec.ts`).
- **Classes:** PascalCase with the role (`CancelBookingCommand`).
- **Events:** past tense (`BookingConfirmed`).
- **Routes:** `/api/v1/<portal-prefix>/<feature>`.
- **Database:** snake_case plural tables.
- **Permissions:** `<section>.<action>`.
- **Git:** branches `feat/TP-123-<topic>`; commits `feat(<portal-or-module>): <change> (TP-123)`.

---

## How to read the prototype

- **Pages:** a page is `design/<page>.html` (markup with `{{ }}` bindings) plus its logic class inside the same file. The `logic-*.js` files are compiled copies; ignore them.
  - Website: `tourpass.html`
  - Booking: `tourpass-booking.html`
  - Client app: `tourpass-app.html`
  - Admin and agent portal: `tourpass-admin.html`
- **Components:** `design/*.dc.html`:
  - TpSelect, TpPager, AdminTable.
  - TpAi (AI chat), TpChat (human chat), TpExplore (city guide).
  - AffChart and AffMap (agent stats).
- **Data and rules:**
  - `tp-store.js`: store, booking, `progx`, agents, AI chats.
  - `tour-data.js`, `trip-ai.js`, `explore-kit.js`, `pay-kit.js`, `invoice-kit.js`, `aff-kit.js`.
- **Strings:** `tour-strings.js`, `admin-strings.js`, `app-strings.js`, `booking-strings.js`, `pay-strings.js`.
- **Staff roles:** 9 roles with section levels 0 Hidden, 1 View, 2 Edit, 3 Full. They are in `seed/seed-db.json` → `roles`, and summarized in `docs/diagrams/USE-CASES.md`.
- **Large files:** the admin file is huge. Search it (`grep -n "peSave\|peXClean" design/tourpass-admin.html`) instead of reading it whole.

---

## Work process (Jira + Git)

- **Jira:** project `TP` (`TourPass`), company-managed Scrum, Free plan. There is no Initiative level, so the label `initiative-launch-egypt` replaces it. The hierarchy is:
  - Version = git tag.
  - Epic = a vertical slice that ends in a working flow.
  - Story = one use case (`UC-<id> …`) with Given/When/Then acceptance criteria.
  - Task = technical work.
  - Sub-tasks: domain → module → portal → frontend → automated test → **QA on staging**.

  Details are in `docs/SDLC.md`.
- **Versions:**
  - `v1.0.0`: the MVP, in full detail.
  - `v1.1.0`: client dashboard.
  - `v1.2.0`: agent dashboard.
  - `v1.3.0`: AI.
  - `v1.4.0`: WhatsApp and marketing.
  - `v1.5.0`: loyalty and insights.

  Later versions stay at epic level until refined.
- **Status as of 2026-11-26:** the backlog is built (`docs/backlog/backlog.json`: 368 issues, made up of 6 versions, 32 epics, 49 stories, 28 tasks and 259 sub-tasks). It is **not yet created in Jira**.
- **To import into Jira:**
  1. The user connects the **Atlassian** connector in claude.ai.
  2. Run read-only checks: the project exists, the issue types, and whether the connector can create versions and components. If it can't, give the user a UI checklist.
  3. Show a dry run and get explicit confirmation.
  4. Create versions → epics → stories and tasks → sub-tasks.
  5. Save the created keys to `docs/backlog/jira-keys.json`, so a rerun never duplicates.
  6. Verify with JQL counts.
- **Each story:** one branch and one PR with the issue key. It is done only when it meets the Definition of Done in `docs/SDLC.md`.
- **Decisions** that differ from the prototype are recorded in `docs/DECISIONS.md` (to be written; the list is in "Architecture" above).

---

## Commands

| Command | Does |
|---|---|
| `node docs/diagrams/tools/generate.mjs` | Regenerates all diagrams (Mermaid, PlantUML, draw.io), `docs/diagrams/README.md` and `USE-CASES.md` from `tools/model.mjs`, and removes stale generated files |
| `node docs/diagrams/tools/build-page.mjs <out.html>` | Builds the one-page view of all diagrams (for the artifact page) |
| `node docs/backlog/build.mjs` | Rebuilds `backlog.json` and `BACKLOG.md`; fails if a use case is in no epic or in two |
| `node docs/structure/render.mjs` | Checks `docs/structure/structure.txt` and rewrites the file tree and count in `docs/INFRASTRUCTURE.md` |
| `npx serve design` | Runs the prototype locally |

**Checking Mermaid:** in a scratch folder, run `npm i mermaid jsdom`, then call `mermaid.parse()` on every block in `docs/diagrams/mermaid/*.md`. The last run had all 30 diagrams pass. PlantUML has not been checked (no Java on the first machine).

**Artifact pages** (private to the owner's claude.ai account; republish to the same URL):

| Page | URL | Publish from |
|---|---|---|
| Diagrams | https://claude.ai/artifact/Mgn4HvPrm9yuvLkqNh7niy | `build-page.mjs` output |
| File structure | https://claude.ai/artifact/QHZr2UdyucdVP94y8TxJyi | `docs/structure/page/index.html`, with `docs/structure/structure.txt` published beside it as `structure.txt` |
| Prototype | https://claude.ai/artifact/KJ3CGpZ57ivKDKEePSMo3U | Read-only design source |

---

## Status and next steps

**Done:**
- `docs/INFRASTRUCTURE.md` and `docs/SDLC.md`.
- 30 diagrams and the use-case catalogue.
- The backlog files.
- The structure source and its tools.

**Not done yet:**
- The Jira import.
- `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/SRS.md` and `docs/CLEAN-CODE.md`.
- A rewrite of `docs/PLAN.md` to match the new structure.
- A `.gitignore`. Nothing is committed beyond the first commit.
- All application code.

**Next:**
1. Connect Jira and import the backlog.
2. Sprint 1 = epic **E1 Foundations**: workspaces, CI, Docker Compose, staging and module rules, plus the E2 and E3 tasks.

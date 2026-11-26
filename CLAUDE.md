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
| `docs/DECISIONS.md` | The decision register: `D1`–`D8` settled, `D9`–`D25` open. | **Read it before building any affected part.** An `Open` entry means nobody has chosen yet; do not guess. |
| `docs/DATA-MODEL.md` | Every prototype collection with its fields. | Input; the ERDs in `docs/diagrams/` supersede it. |
| `docs/SCREENS.md` | Every prototype screen and the file that holds it. | Map of the screens. |
| `docs/PLAN.md` | The build plan: two tracks (legal and technical), 5 phases over ~13 sprints, mapped onto the Jira epics, with the launch gate. | Rewritten 2026-11-27 as vertical slices. Start here to know what to build next. |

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
- **Money:** integer minor units with a currency. **USD is the only currency enabled at launch** — customer prices and agent payouts alike (`DECISIONS.md` D26). **Build the multi-currency paths anyway:** EGP for Egyptian customers is an intended next step, so adding a currency must be a settings change, not a rewrite. Do not port the gated EGP domestic rate or the national ID gate that came with it (D9).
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
- **Status as of 2026-11-26:** the backlog is built (`docs/backlog/backlog.json`: 368 issues, made up of 6 versions, 32 epics, 49 stories, 28 tasks and 259 sub-tasks). The **import is part-way done**: the 6 versions and all 32 epics exist in Jira (`TP-1`–`TP-32`); the 49 stories, 28 tasks and 259 sub-tasks are not created yet.
- **The Jira site:** `https://engmostafa155-1795701204047.atlassian.net`, cloudId `46846346-911b-40ad-b048-52ec34a8e549`, project `TP` (company-managed). Every created key, version id and issue-type id is in `docs/backlog/jira-keys.json` — **read it first; a rerun must never duplicate.**
- **To continue the import:**
  1. Read `docs/backlog/jira-keys.json` to see what already exists.
  2. Show a dry run of what is still missing and get explicit confirmation.
  3. Create stories and tasks (`parent` = the epic's key), then sub-tasks (`parent` = the story's key).
  4. Save every new key back to `jira-keys.json` after each stage.
  5. Verify with JQL counts.
- **Connector limits found in practice:** there is no bulk-create and no component-create operation, so each issue is one `createJiraIssue` call and components are imported as `comp-*` labels (see `docs/DECISIONS.md` D8). Creating a version runs through `executeDestructive`.
- **Each story:** one branch and one PR with the issue key. It is done only when it meets the Definition of Done in `docs/SDLC.md`.
- **Decisions** that differ from the prototype are recorded in `docs/DECISIONS.md`. Add a new entry rather than editing a settled one, and apply each entry's **Follow-ups** in the same change.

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
- `docs/DECISIONS.md` (D1–D29).
- `docs/PLAN.md` rewritten as vertical slices over the Jira epics.
- **`D29` names every library.** A library that is not listed there is not added without a new entry in `DECISIONS.md`.
- Jira: project `TP` created; 6 versions, 32 epics, 49 stories and 28 tasks imported (`TP-1` … `TP-109`).

**Not done yet:**
- The rest of the Jira import: 259 sub-tasks.
- **15 open decisions in `docs/DECISIONS.md`**, plus D26's open item 1.
- **`D27` is a launch blocker and nothing in code can clear it:** as of 2026-11-26 there is no registered company, and selling tour packages in Egypt needs a Ministry of Tourism licence. It blocks the Paymob merchant account (D18), the USD question (D26) and e-invoicing (D11). **Development is not blocked** — D28 builds every payment story against `FakeGateway` and the Paymob sandbox. Of the 32 epics only `TP-14` depends on D27.
- `docs/ARCHITECTURE.md`, `docs/SRS.md` and `docs/CLEAN-CODE.md`.
- A `.gitignore`. Nothing is committed beyond the first commit.
- All application code.

**Next:**
1. **Start the D27 legal track today** — it runs for months in parallel and gates the launch, not the build.
2. Settle **D12** (daylight saving), **D13** (where the session is stored) and **D16** (when migrations run) — all three change code written in Sprint 1. D11, D18 and D26 open item 1 wait for D27.
3. Finish the Jira import: the 259 sub-tasks.
4. Sprint 1 = epic **E1 Foundations** (`TP-1`): workspaces, CI, Docker Compose, staging and module rules, plus the `TP-2` and `TP-3` tasks. D16 (migrations) and D17 (golden price file) belong to this sprint.

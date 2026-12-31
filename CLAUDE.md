## Design source
The design is the claude.ai artifact https://claude.ai/artifact/KJ3CGpZ57ivKDKEePSMo3U.
At the start of every task: re-read it, update design/, docs/ and seed/ from it,
and tell me what changed since the last copy before writing any code.
- Scope of that update: only the files that come from the artifact (`design/`, `seed/seed-db.json`, `seed/seed-catalog.json`, `docs/PLAN.md`, `docs/DATA-MODEL.md`, `docs/SCREENS.md`). Never overwrite the docs we wrote ourselves (`docs/INFRASTRUCTURE.md`, `docs/SDLC.md`, `docs/diagrams/`, `docs/backlog/`, `docs/structure/`).
- If the artifact changes a business rule, a screen or the data model, list what in our docs and diagrams must follow, and ask before changing them.
- **The artifact moved on 2026-12-13 and `design/` has NOT been updated.** Nine files differ,
  and they are one coherent feature: **payment by the visitor's location** (`geoPay`). A visitor
  outside Egypt confirms a booking **without paying** and settles on arrival — no pending payment
  row, its own notification, the customer saved with `resident: false` — while a visitor in Egypt
  pays in USD, EUR or EGP at the day's rate plus a margin of 0–10 %. The admin gains a "Booked
  from" filter, "mark as contacted" and "record an amount received". The changed files are
  `tp-store.js` (`TPData.geo`: `info/cfg/where/quote`), `tourpass-booking.html`, `tourpass-app.html`,
  `tourpass-admin.html`, `admin-strings.js`, the three compiled `logic-*.js`, and
  `handoff/DATA-MODEL.md` (new fields `geo`, `abroad`, `payOnArrival`, `contacted`/`contactedAt`,
  `payCur` on a booking; `paidCur`, `paidAmt`, `rate` on a payment; `geoPay` in settings).
  **Decided on 2026-12-17 as `D45`: deferred, not rejected.** It contradicts three closed decisions
  at once — `D26` (USD only at launch, against its USD/EUR/EGP), `D9` (which says in those words
  that the `resident` flag is *not built*) and `D31 §2` (a held booking becomes confirmed **only**
  through a payment event, against its confirm-with-no-payment) — and it removes the deposit from
  the international visitor specifically, who is the hardest to recover a no-show from. It is kept
  because it is most likely a **workaround for `D26`'s own open item 1**, *can Paymob process in
  USD?*, which cannot be asked until `D27`. It is revisited **before `TP-45`** is built, not after.
  Read `D45` before any payment screen: the artifact now holds two payment flows where `design/`
  holds one. Nothing in `design/`, `docs/` or the schema has been changed for it. `tourpass.html`,
  `tour-data.js`, `tour-strings.js`, `index.html`, `seed/*.json` and `docs/SCREENS.md` are
  **unchanged**, so the website work built so far is unaffected.
- **The artifact is not reachable from every session, but it was read on 2026-12-22.**
  `get_artifact` answered `not found` on 2026-12-15 and again on 2026-12-17 — it is private to the
  owner's claude.ai account and a session in another account context cannot read it — and then
  answered in full on **2026-12-22** (version `1797008103-4fcf`, 81 files, `read: public`,
  `owned_by_user: true`). So "re-read it at the start of every task" is a step that can simply
  fail, and when it does, **say so rather than reporting the last known comparison as a fresh
  one**.
- **Compared file by file on 2026-12-22, and nothing has moved since 2026-12-13.** 43 of the 51
  text files and all 30 photographs hash identically after `tr -d '\r'`; the eight that differ are
  exactly `D45`'s eight under `design/`, and `docs/DATA-MODEL.md` is the ninth. The arithmetic on
  that one is exact: ours is 15,973 bytes, the nine `geoPay` lines the artifact adds measure 658,
  and 15,973 + 658 is the artifact's 16,631 — so the difference is those nine lines and nothing
  else. `docs/SCREENS.md` and both `seed/*.json` are identical; `docs/PLAN.md` differs on purpose.
  **`D45` stands, and no new change has to be acted on.** Not claimed: the 2.9 MB
  `tourpass-admin.html` was compared by hash, not read line by line.
- **Checked 2026-12-11 (now superseded by the line above):** all 81 files of `design/` matched the artifact byte for byte — the 50 text files, the 30 photos and `handoff/README.md` — and so do `seed/*.json`, `docs/DATA-MODEL.md` and `docs/SCREENS.md`. The artifact's own `handoff/CLAUDE.md` is deliberately not copied; this file replaces it. `docs/PLAN.md` differs on purpose — it was rewritten as vertical slices on 2026-11-27. Compare by hashing with `tr -d '\r'` first: the working tree is CRLF on Windows and the artifact is LF.

# TourPass: build the real product from the prototype

TourPass is a tour-booking business in Egypt that will launch with real customers and real payments. This repository turns a complete, working **prototype** (`design/`) into a production product. The foundations are built — workspaces, CI, Docker, module boundaries, the 55-table schema and the seed — and no screen or endpoint exists yet. `docs/structure/BUILT.md` is the honest count, generated from git.

---

## Working with Claude (portable: copy this section into a new project)

- **Language:** talk with the user in **Arabic** in chat (technical terms may stay in English). Write **everything else in English**: files, docs, diagrams, code, comments, commit messages, Jira issues, artifact pages. The only Arabic in files is real product content (e.g. `messages/ar.json`, Arabic seed data).
- **Plan before building:** for anything beyond a small edit, use plan mode. Read the relevant docs and prototype files, ask the open decisions with AskUserQuestion (recommended option first), then build.
- **Jira first, always.** A task is moved to In Progress in Jira *before* the first line of its code, and to Done only when it is really done; a scope change is written on the issue before it is built. The issue is where the project's state lives — git history is evidence, not the record. Leave a comment on the issue saying what was verified and what stood in for QA while staging does not exist.
- **Ask before outward actions:** never commit, push, open PRs, or create, change or delete Jira issues without the user's explicit OK. For bulk changes (e.g. creating the backlog in Jira), show a dry run with counts first.
- **Move the issue when the pull request merges**, in the same step that updates this file. Reporting
  the work here and leaving the issue In Progress is how the board fell a whole slice behind git
  twice — seven issues on 2026-12-15 and seven more on 2026-12-21, same count, same cause.
- **A finding big enough to matter gets an issue the moment it is found** (asked for 2026-12-21).
  Either put it on the board straight away, or fix it inside the task that found it — never leave it
  as a paragraph in this file and nothing else. A finding written down in prose is a finding nobody
  is assigned, nobody estimates and nobody ever schedules. Follow the "If a new issue has to be
  added" rule below: `docs/backlog/source.mjs` → `node docs/backlog/build.mjs` → create only the new
  issue → save its key to `jira-keys.json`.
- **Every story is written out in full** (asked for 2026-12-21): the user story in one sentence, then
  every acceptance criterion as Given/When/Then, then the use case and the Definition of Done it
  answers to. A story nobody can read without opening the code is a story nobody can accept.
  *Sub-tasks are the deliberate exception and stay a summary with no description* — see the note in
  **Work process** below, confirmed 2026-12-11.
- **No secrets anywhere:** never ask the user to paste passwords or tokens; connect services with OAuth connectors (claude.ai → Settings → Connectors). Secrets live only in server environment variables.
- **Write simple code that reads easily.** The person who maintains this is the one who has to understand it a year from now. Small files with one job, names that say what the thing is, the short obvious solution over the clever one, and a comment only where the code cannot explain *why*. No abstraction before its second use, no option nobody asked for. If a function needs a paragraph to explain it, split it.
- **One source, generated outputs (DRY):** diagrams, backlog and the file tree are generated from one source each. Edit the source and rerun its tool; never hand-edit generated files (see Commands).
- **Verify, then report honestly:** run the checks (tool runs, tests, parsers) before saying something is done. Say what could not be checked (e.g. PlantUML needs Java).
- **Keep docs in sync:** a change to structure, rules or flows updates `docs/INFRASTRUCTURE.md`, the diagram model, the backlog source and this file in the same change.
- **Reuse in a new project:** start from `tourpass-architecture-review.md` — the playbook that states each decision, its cost and the trap it avoids, with a checklist at the end. Then copy `docs/INFRASTRUCTURE.md` (sections 1–6 are generic), `docs/SDLC.md`, `docs/diagrams/tools/` (generate.mjs + build-page.mjs, then write a new model.mjs), `docs/backlog/build.mjs` (write a new source.mjs), `docs/structure/render.mjs`, `docs/structure/snapshot.mjs`, and this section.

---

## What is in this repo

| Path | What it is | How to use it |
|---|---|---|
| `README.md` | How to run the product: the four ways (Docker, backend only, frontend only, on the host), the two `.env` files you must make, the ports, and what to do when something does not start. | Written 2026-12-26 (PR #80, no issue — it is documentation, not a change to the product). Start here before running anything. |
| `design/` | The prototype: every page, component and behaviour as plain HTML + JS on a small runtime (`support.js`). | **Reference only.** Read it for layouts, copy, flows, rules and edge cases. Never ship it or copy its runtime. Run it with `npx serve design` and open `index.html`. |
| `seed/seed-db.json`, `seed/seed-catalog.json` | Prototype database and catalogue (demo data). | Seed script input. Passports, phones and passwords in it are fake demo values. |
| `docs/INFRASTRUCTURE.md` | Stack, infrastructure, quality attributes, database properties, versioning, structure template, **naming conventions**, and the full TourPass file tree (appendix). | The architecture reference. Read §6 before creating any folder or file. |
| `docs/SDLC.md` | Scrum, Jira hierarchy, Definition of Ready and Done, testing, Git and Jira, environments. | How we work. |
| `docs/diagrams/` | 30 diagrams (context, 8 use case, 10 ERD, 11 sequence) in Mermaid, PlantUML and draw.io; `USE-CASES.md` lists 105 use cases and the staff access matrix. | Generated from `tools/model.mjs`. |
| `docs/backlog/` | Initial Jira backlog: `BACKLOG.md` (readable), `backlog.json` (to push), `source.mjs` + `build.mjs`. | Jira is the source of truth once imported. |
| `docs/structure/` | `structure.txt` (source of the planned file tree), `render.mjs`, `snapshot.mjs`, `BUILT.md` (what exists today, generated from git) and the searchable page. | Edit `structure.txt`, then run `render.mjs`, then `snapshot.mjs`. |
| `docs/DECISIONS.md` | The decision register, `D1`–`D73`. | **Read it before building any affected part.** An `Open` entry means nobody has chosen yet; do not guess. |
| `docs/DATA-MODEL.md` | Every prototype collection with its fields. | Input; the ERDs in `docs/diagrams/` supersede it. |
| `docs/SCREENS.md` | Every prototype screen and the file that holds it. | Map of the screens. |
| `docs/PLAN.md` | The build plan: two tracks (legal and technical), 5 phases over ~13 sprints, mapped onto the Jira epics, with the launch gate. | Rewritten 2026-11-27 as vertical slices. Start here to know what to build next. |
| `docs/ROADMAP.md` | The feature study: every feature of all six versions explained with the rule it carries, duration per version, the business flow each one adds, and the system-design rulings. | Written 2026-12-02. Read it to know *what* a version contains; `PLAN.md` says *when*. |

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

  Feature folder names are identical on both sides. The website is its own app (`frontend/apps/website/src/features/`); the three signed-in portals share one app and keep their own tree inside it (`frontend/apps/dashboards/src/portals/<portal>/features/`), built once per portal so no portal ships another portal's code (D34).
- **Data:** PostgreSQL + Prisma, one schema file per module. Money is an integer in minor units plus a currency; translated text is `jsonb` `{ en, ar }`; times are stored in UTC; trip dates are `date`.
- **Jobs:** pg-boss inside Postgres. Events are published in the same transaction.
- **Payments:** Paymob only, behind a `PaymentGateway` port. Stripe does not onboard companies registered in Egypt.
- **Messages:** email in the MVP; WhatsApp Cloud API later. **AI:** Claude API from the backend only.
- **Hosting:** VPS + Docker Compose + Caddy + Cloudflare, with S3-compatible storage (R2). Staging deploys on merge to `main`; production deploys on a release tag.
- **Sessions:** a session is a row in PostgreSQL (D13), so any instance serves any request and a deploy signs nobody out; an expiry job deletes old rows. The customer cookie is on `.tourpass.com` (shared by the website and the client dashboard); agent and staff cookies stay host-only.
- **Time:** store and compute in UTC; Cairo time only when rendering; trip dates are `date` (D12).
- **Migrations:** a CI step before the new containers start, run by a schema-owning database user; the app's user has no schema rights (D16).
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
  - **Named here 2026-12-09, after a check against the artifact found them unlisted:**
    `tour-money.js` (how the prototype holds and rounds money — **read it before `TP-90`**),
    `tour-deals.js`, `tour-i18n.js`, `tour-route.js`, `tour-stops.js`, `tour-places.js`,
    `tour-photos.js`, `site-layout.js`, `route-view.js`, `world-map.js`, `docs-kit.js`,
    `cms-groups.js`, `image-slot.js`, `voice-kit.js`, `qr-lib.js`, `visit-sample.js`.
  - **The sign-in and the forgotten-password flow are in `tourpass.html`, not in the client
    app, found 2026-12-30** (`TP-464`, `D68`). They are values of `bstep` rather than screens,
    which is why `docs/SCREENS.md` has never listed them and two decisions concluded they did not
    exist: `login` (`:1131`), then `reset` → `resetcode` → `resetnew`. The copy is
    `signInTitle`, `signInBody`, `signInBtn`, `loginIdLabel` ("Mobile number or email"),
    `passLabel`, `forgotPass`, `resetPickTitle`, `resetPickBody`, `resetCodeTitle`,
    `resetCodeBody`, `verifyBtn`, `sendCode`, `resetNewTitle`, `resetNewBody`, `noAccountQ` and
    `registerBtn` — all of them in English **and** Arabic. **`SCREENS.md` cannot be made to say
    so**: it is one of the files that come from the artifact and is byte-identical to it, so the
    note lives here and in `D68`.
  - **The accent switch is the admin's, and the client app's purple is its own `:root`** —
    corrected 2026-12-30 by `TP-465` after this said the switch was in `tourpass-app.html`.
    **`data-accent` does not appear in that file at all.** `html[data-accent="classic"]` is in
    `tourpass-admin.html`, where `:root` is the brand (`--brand: #2a514c`) and `classic` is the
    purple, chosen as `(s.accent || 'brand')`. The client app has no switch: its `:root` *is*
    `--brand: #696cff` (line 28). **Do not read that `:root` as the customer app's intended
    colour** — the app's own PDF invoice is drawn in `#1C2436` / `#2A514C` / `#EBFA9E`, which are
    `TP-426`'s tokens, so the purple is the look of the admin template that app was built on.
  - **Three more were still unlisted on 2026-12-15**, found by reading `index.html`:
    `tp-boot.js` and `tp-shell.js` (the entry shell, below) and **`app-lang.js`** — the client
    app's interface copy in **Spanish, German and French**, which nothing in this file had
    mentioned.
  - **`index.html` is the prototype's entry page, answered 2026-12-15** after standing open since
    the handoff. It is not a fifth design. It is the shell that runs the other four: `tp-boot.js`
    puts up a loading screen in the look of whichever part is opening, and `tp-shell.js` reads the
    hash and loads that part's design in place — `#/admin` and `#/agent` → Admin, `#/app` → the
    client app, `#/search|#/results|#/flow` → Booking, `#/a/CODE` → an agent's referral link
    (counted, remembered, then the page), `#/stop/TOKEN` → stop WhatsApp messages, anything else
    → the Website. Shared data is reachable only from this page, which is why the parts are
    loaded rather than navigated to.
    **Its 217 KB is a database, not code:** 204 KB of it is one inline
    `<script type="application/json" id="tp-published">` holding a published snapshot of the whole
    prototype store — 57 collections, published 2026-11-21T20:01Z. Compared against
    `seed/seed-db.json` field by field: **52 of 59 collections are byte-identical**, the seed has
    two collections more (`visits`, `waitlist`) and more rows in `audit` (21 v 18) and `notes`
    (12 v 9), and `bookings`, `deals` and `staff` differ in fields at the same row counts. So the
    snapshot is an **older publish of the same data** and `seed/seed-db.json` is the fuller one.
    **Nothing in the seed or the schema has to change for it**, and nothing should be built
    against it.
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

  Every use case is a story in its version from the start; sub-tasks are written when that version is refined (D32).

  **A sub-task carries a summary and no description, and that is on purpose (confirmed 2026-12-11).** All 271 have an empty description, while every epic, story and task has a full one. The six layers are defined in `docs/SDLC.md` and the acceptance criteria live on the parent story; the detail of a sub-task is written when its version is refined, as `D32` says. Do not raise this as a gap again.
- **Status as of 2026-12-26: every version is in Jira.** All 458 issues of `docs/backlog/backlog.json` exist — 6 versions, 32 epics (`TP-1`–`TP-32`), **105 stories** (one per use case: 53 MVP, plus `TP-372`–`TP-423` for the five later versions, D32), **40 tasks** (`TP-33`–`TP-109`, `TP-369`–`TP-371`, `TP-426`, `TP-439`, `TP-452` and `TP-453`–`TP-458`) and 281 sub-tasks (`TP-110`–`TP-368`, `TP-427`–`TP-438` and `TP-442`–`TP-451`, MVP only).
  **`TP-453`–`TP-456` were created on 2026-12-21**, on the standing instruction that a finding big
  enough to matter goes on the board at once rather than staying a paragraph in this file. All four were
  already written here and had no issue: **`TP-453`** availability and booking disagree about a family's
  size (`TP-6`) — `GET /departures` counts an unpriced child for `fitsGroup` and `CreateBookingCommand`
  takes no seat for one, which is `D43`'s open question and a real under-booking; **`TP-454`** one shape
  for "which field was wrong" (`TP-3`) — `details.fields` as a list against `details.field` as a
  string, found by `TP-431`; **`TP-455`** the website has no test of rendering and its own config claimed
  a Playwright suite that does not exist (`TP-1`); **`TP-456`** `release-please` cannot open its own pull
  request (`TP-1`), which left the repository half-released on 2026-12-17. **None of the four is ranked
  yet.**
  `TP-439`–`TP-451` were added on 2026-12-14, after a check against `docs/SCREENS.md` found three
  screens of the prototype with no issue at all: **the home page, the site shell and the
  destinations page**. They became `UC-W14` (`TP-440`) and `UC-W15` (`TP-441`) with ten sub-tasks,
  both ranked ahead of `TP-39` in `TP-4`, whose description now names the shell. `TP-439` is the
  thirteenth: the API documentation page, which nothing had asked for and nobody could open.
  `TP-452` was added on 2026-12-15 while closing `TP-440` and `TP-441`: **the photographs**, which
  nothing had an issue for although two acceptance criteria depend on them. Ranked after `TP-441`
  in `TP-4`.
  `TP-424`–`TP-438` were added on 2026-12-11: `UC-B15` and `UC-B16` with their 12 sub-tasks, which `D38` created and the import predates, and `TP-426` the design tokens task, which had no issue at all.
- **The Jira site:** `https://engmostafa155-1795701204047.atlassian.net`, cloudId `46846346-911b-40ad-b048-52ec34a8e549`, project `TP` (company-managed), board id `3`. Every created key, version id, issue-type id and the sprint are in `docs/backlog/jira-keys.json` — **read it first; a rerun must never duplicate.**
- **Sprint 1** (`id 6`, "TP Sprint 1 — Foundations") ran 2026-12-03 to 2026-12-17 and was **closed on 2026-12-21** with every issue in it Done — four days past its end date, because `TP-92` and `TP-93` landed late and `TP-85` was the last thing in it. `TP-85` moved to Sprint 2 before the close, so it was not dropped into the backlog. It held the 15 Phase 0 tasks `TP-82`–`TP-96`, plus `TP-104` since 2026-12-09. Goal: `pnpm dev` starts everything, CI is green, staging answers `/health` with a version, and `pnpm db:seed` loads the prototype's counts exactly.
- **Sprint 2** (`id 7`, "TP Sprint 2 — Full auth") is **active since 2026-12-21 and ends 2026-12-31**. Its stored window is still 2026-12-17 to 2026-12-31 — the fortnightly cadence from 2026-12-03 was kept rather than pushed, so it starts four days into its own window and has ten days left, not fourteen. It holds `TP-102`, `TP-103`, `TP-48`, `TP-54`, `TP-72` and `TP-426` with their 18 sub-tasks — 24 issues. (`TP-426`, the design tokens, joined on 2026-12-11: this is the first sprint with screens, so its frontend sub-tasks need them. Not Sprint 1, which had six days and six open items left and a goal that says nothing about the interface.) (`TP-104` moved to Sprint 1 on 2026-12-09: `D37` made it the task `TP-95` and `TP-96` depend on.) Goal: a customer signs in with an email link or OTP, a staff member signs in with 2FA, and every admin route enforces its permission. It depends on `TP-91`, `TP-95` and `TP-96` finishing in Sprint 1. Its QA sub-tasks needed `TP-85` (staging) and `D15` (the email provider); **`D15` was decided on 2026-12-17 — Resend in production, Mailpit in staging — so those sub-tasks can check what an email said without a domain existing**, and only the server is still missing. **It carries 25 issues now, not 24** — `TP-85` joined on 2026-12-21 — and eight of them were already Done when it started: `TP-48`, `TP-102`, `TP-426` and `TP-48`’s five build sub-tasks, all built ahead of the backlog between 2026-12-15 and 2026-12-19. So what is actually left in it is `TP-54`, `TP-72` and `TP-103` with their twelve sub-tasks, plus `TP-85` and three QA sub-tasks that no server can answer yet.
  **It carries 153 issues since 2026-12-28, and the reason is the thing to carry forward.** Thirty stories and tasks had been resolved **inside this sprint's window while sitting in no sprint at all** — the whole booking flow (`TP-41`, `TP-45`–`TP-47`), the client dashboard (`TP-49`–`TP-52`), the email (`TP-53`), the three jobs (`TP-76`–`TP-78`) and the findings `TP-452`–`TP-458`. The sprint had **stopped describing the work being done**: what was left in it was two stories nobody had started and one task waiting on a server, while the sprint was overtaken from outside. All thirty were added, with four more that are the next work — `TP-459`, `TP-460`, `TP-80` and `TP-75` — so 41 parents and 152 issues, of which **46 are not Done**: those four, `TP-54` and `TP-72` with their twelve build sub-tasks, `TP-85`, `TP-170` (open on purpose), and **26 QA-on-staging sub-tasks no server can answer**. Offered the alternative — close Sprint 2 early and open Sprint 3 — the founder chose to keep Sprint 2 and put everything in it.
  **`TP-461` joined on 2026-12-28**, which is the 42nd parent and the 153rd issue, 47 of them not Done: the
  sprint goal already promises what it builds — *"the audit log records each sign-in"* — and `TP-54`,
  which is in this sprint, cannot meet its fourth acceptance criterion until it exists.
  **And the 21 sub-tasks of `TP-54`, `TP-72`, `TP-75` and `TP-80` now carry full descriptions.** That does **not** contradict "a sub-task carries a summary and no description": `D32` says the detail is written **when its version is refined**, and committing it to a sprint is that moment. They are written **in Jira only** — `build.mjs` generates a sub-task with a summary and no description field at all, and this file says Jira is the source of truth once imported, so refinement detail belongs on the board and not in the import source. The other 149 sub-tasks are still bare, still on purpose.
- **Within an epic, the later-version stories are ranked by dependency** — the order is in `storyRankOrder` in `jira-keys.json`, verified in Jira. Re-rank with `editJiraIssue` + `rankAfterIssue` if it changes.
- **Backlog rank = the phase order in `docs/PLAN.md`** (epics `TP-5`, `TP-4`, `TP-6`, `TP-9`, `TP-7`, `TP-8`, `TP-10`, `TP-11`, `TP-12`, `TP-13`, `TP-14`). The top of the backlog is always what to build next. If `PLAN.md` changes, re-rank with `editJiraIssue` + `rankAfterIssue` and update `backlogRankOrder` in `jira-keys.json`.
- **If a new issue has to be added:** edit `docs/backlog/source.mjs`, run `node docs/backlog/build.mjs`, then create only the new issue and save its key to `jira-keys.json`. Never re-run a full import.
- **Connector limits found in practice:** there is no bulk-create, no bulk-rank and no component-create operation, so each issue is one `createJiraIssue` call, each reorder is one `editJiraIssue` call, and components are imported as `comp-*` labels (see `docs/DECISIONS.md` D8). Creating a version and managing a sprint both run through `executeDestructive`.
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
| `node docs/structure/snapshot.mjs` | Rewrites `docs/structure/BUILT.md`: the tree of what the repository holds today, against the plan. Run `render.mjs` first |
| `docker compose up --build` | Runs the whole product: database, API, worker, website and the three dashboards (D33). Needs `.env`, copied once from `.env.example` |
| `docker compose --profile backend up` | Database, storage, mail, API and worker only |
| `docker compose --profile frontend up` | The website and the three dashboards only; they render without the API |
| `npx newman run infra/postman/tourpass.postman_collection.json -e infra/postman/tourpass.postman_environment.json` | Smoke-tests a running stack: the API answers, the four apps serve their pages, Mailpit and MinIO are alive |
| `pnpm -C backend test:int` | The integration suite: the real app on a real port against the database in `DATABASE_URL`. Needs a migrated database; `pnpm test` needs nothing |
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

*Last checked against Jira, GitHub Actions and the working tree on 2026-12-15.*

**Design and planning — done**
- `docs/INFRASTRUCTURE.md`, `docs/SDLC.md`, `docs/PLAN.md` (vertical slices), `docs/ROADMAP.md`.
- 30 diagrams, 105 use cases, the backlog source and its tools, the structure source and its two tools.
- `docs/DECISIONS.md` **D1–D73**, with `D19` closed and `D44` added on 2026-12-16, `D15`
  closed and `D45` added on 2026-12-17, `D46` added on 2026-12-20 (`TP-92`), `D47`, `D48` and
  `D49` all on 2026-12-21 (`TP-76`, `TP-453` and `TP-369`), and **`D50` on 2026-12-22** (`TP-39`:
  the currencies are a settings row, browsing in one is not paying in it, and `v1.0.0` ships two
  languages), **`D51` on 2026-12-23** (`TP-454`: one shape for "which input was wrong"),
  **`D52` on 2026-12-23** (`TP-46`: what a voucher is in `v1.0.0`), **`D53` on 2026-12-23**
  (`TP-53`: a confirmation is a call inside the transaction, not an event), **`D54` on
  2026-12-24** (`TP-425`: a forgotten password is a six-digit code, and what a refusal may say —
  which also **closes `D44`'s last open follow-up**, the forgotten-password link) and **`D55` the
  same day** (`TP-49`: a trip is reached by reference **and** customer, and a refusal says nothing
  more — which `TP-50`, `TP-51` and `TP-52` inherit) and **`D56` on 2026-12-24** (`TP-371`: one
  invoice per booking, numbered from a counter row, and submitted outside its own transaction) and
  **`D57` on 2026-12-26** (`TP-51`: a credit note is its own `TPC` series, the PDF is rendered on
  demand and stored nowhere, and `@react-pdf/renderer`'s own `direction` does nothing — measured)
  and **`D58` the same day** (`TP-50`: a balance is paid **from the account that owes it** and
  **all of it at once**, it issues no second document, and a cancelled booking takes no money),
  **`D59` on 2026-12-27** (`TP-52`: a refund is the free window **or** a tier, out of the newest
  payment first), **`D60` on 2026-12-28** (`TP-460`: every route of the website is dynamic, so a
  client component may read the search) and **`D61` on 2026-12-29** (`TP-80`: a payment difference
  is an `audit_log` row, and the provider's figure is what was paid — except when it reports none,
  which is a parse failure and not a refund) and **`D62` on 2026-12-29** (`TP-54`: the password
  step answers a challenge and not a session, the TOTP secret is really encrypted, and the menu
  comes from the signer's own section levels), **`D63` the same day** (`TP-72`: nobody may grant
  a role that reaches further than their own, and an invitation is the only way a staff account is
  created) and **`D64` the same day** (`TP-75`: the activity log is paged by cursor and has no
  total, and its filters live in the address), **`D65` the same day** (`TP-55`: the save is a
  whole form, the version is not a field on it, and a conflict is answered with a screen) and
  **`D66` the same day** (`TP-56`: a day's place is a place and not a city, the bytes come
  through the API rather than a presigned link, and one stored size with every other piece of
  metadata stripped), **`D67` on 2026-12-30** (`TP-57`: a departure carries its own version,
  the seats already sold are read inside the saving transaction, and the waitlist is a queue
  nobody is given a number in) and **`D68` the same day** (`TP-464`: the prototype does have a
  sign-in screen — it is `bstep` inside the booking flow, which is why a screen inventory lost
  it and `D44` and `D54` each designed from scratch what was already drawn — so the auth pages
  wear the website's frame and its words) and **`D69` on 2026-12-30** (`TP-465`: the website's
  own corners and shadows, measured from its half of the prototype rather than from all of it)
  and **`D70` the same day** (`TP-38`: every word of the six written pages is a row in
  `cms_texts`, because criterion 2 is a publish with no deploy) and **`D71` the same day**
  (`TP-40`: an enquiry is a row the team is emailed about, where it is delivered is a settings
  row, and the website is a browser origin — which `ALLOWED_ORIGINS` had never said) and
  **`D72` on 2026-12-31** (`TP-58`: a payment term left empty is the company's, the preview prices
  rules nobody has saved, the rules are replaced rather than diffed, and the deal is upserted
  because `seats_sold` counts real bookings) and **`D73` the same day** (`TP-59`: publishing is
  its own permission, one command does both, the person writes the revision because a job cannot,
  and nothing has to be revalidated because nothing is cached),
  plus
  the `D29` rows for
  `@node-rs/argon2` (2026-12-15), `react-router` (2026-12-16), `nodemailer` (2026-12-17),
  `@aws-sdk/client-s3` (2026-12-22, `TP-452`) and `@vitejs/plugin-react` (2026-12-22, `TP-455`).
  **`D29` names every library** — one that is not listed there is not added without a new entry.
  **None of `TP-76`, `TP-453`, `TP-369`, `TP-98` and `TP-39` added a library at all** — `next-intl`
  has been in the table since the website was planned, and `@parcel/watcher` and `@swc/core` arrive
  only as its optional dependencies, both denied build scripts in `pnpm-workspace.yaml` because
  nothing here runs its message extractor. `TP-455`'s row is a
  correction as much as a choice: the package had been in `apps/dashboards` since `TP-272` and in
  no decision, which is the one thing that rule exists to stop.
- **Jira:** 458 issues, Sprint 1 (`id 6`, closed 2026-12-21) and Sprint 2 (`id 7`, active since 2026-12-21).

**Built — merged into `main`**
- `TP-82` workspaces · `TP-83` CI · `TP-84` Docker with profiles and a Postman smoke test · `TP-86` module boundaries.
- `D34`: the three dashboards are one app built once per portal. Configuration lives in `packages/config`, not in each app.
- `D38`: a customer gets a password at the end of booking (`45ee063`).
- `TP-88` the 55-table schema and its migrations · `TP-89` the seed: `pnpm db:seed` loads 12 programmes, 73 bookings, 25 customers, 116 add-ons — 18 tables, 694 rows at the time; 20 tables and 710 rows today, since `TP-104` added the 6 permissions and 10 role grants. **Both Done in Jira on 2026-12-11.**
- `TP-91` config validation, one error shape, request ids · `TP-104` the permission catalogue and
  `@RequirePermission` (`D37`) · `TP-95` sessions and portal guards (`D39`): the three cookies,
  `SessionService` on PostgreSQL rows, one middleware that sets `req.actor`, and two guards registered
  globally, with the repository's first 36 unit tests. **All three merged together in PR #12 on 2026-12-11**
  — the three branches stacked, so one merge carried all of them.
- `TP-96` one contract per portal and a generated client for each (PR #21) · `TP-90` the golden
  price file · `TP-94` pino, Sentry and `/health` (`D41`, PR #19) · `TP-87` husky, commitlint,
  lint-staged and release-please (`D42`, PR #20) · the `docker-build` fix · `TP-426` the design
  tokens (PR #22) · `TP-33` browse and filter programmes (PR #23).

**`TP-34`, `TP-35` and `TP-37` are on `main` (2026-12-14)** — re-landed as `#26`, `#27`, `#28`,
each based on `main` and merged in that order. All five stories of the catalogue slice are Done
in Jira with their verification comments: `TP-426`, `TP-33`, `TP-34`, `TP-35`, `TP-37`.

**How they came to be stranded, which is worth not repeating.** The first three were stacked
(`#23` → `main`, `#24` → `#23`'s branch, `#25` → `#24`'s branch) and merged bottom-up within
half a minute of each other, so `#24` went into a branch that had already been merged and `#25`
into another one. `main` held `TP-33` alone. **A stack is merged top-down, or each pull request
is retargeted to `main` before it is merged.**

**It happened twice more, and the rule above is the only thing that prevents it.** `#50` (`TP-41`)
was opened against `feat/TP-99-seat-locking`, that branch merged first, and `#51` had to re-land
it the same day. Then on **2026-12-21** `#56` (`TP-92`) merged at `16:43:13` into
`feat/TP-93-rate-limiting` — a branch `#55` had merged into `main` **seventeen seconds earlier**,
at `16:42:56` — so none of `TP-92`'s six commits was reachable from `main` and nothing said so:
the pull request reads `Merged`, the branch exists, the code is fine. Found by checking
`git merge-base --is-ancestor <commit> origin/main` before building on top of it, which is the
only cheap way to know. Re-landed as **`#57`**, with `TP-76` as **`#58`**, **both targeting
`main`** rather than stacking — two pull requests whose base is `main` cannot strand each other
whichever order they merge in, and the upper one's diff shrinks by itself when the lower one
lands. **Prefer that to a stack.**

**`contract-check` was red on `#23`, `#24` and `#25`, and they were merged anyway.** Two faults,
found while building `TP-37`:
1. **The contracts were never regenerated.** `backend/apps/api/openapi/website.json` on `main`
   holds **no paths at all** while three endpoints exist, and the generated clients are empty
   stubs. The check does exactly what it was built to do; nothing acted on it. GitHub allowed the
   merges because no check is required on this repository.
2. **`api-client`'s own fetch could not compile against its own generated code.** `apiFetch` took
   a single `{ url, method, data, params }` object — orval's *axios* shape — while the config says
   `httpClient: 'fetch'`, which calls `apiFetch(url, init)`. It had never been called by anything,
   because the contracts held no paths. The first generated endpoint failed to typecheck.

**`TP-36` is on `main` (PR #29, 2026-12-14)** — the price for chosen dates and travellers
(`UC-W04`), the first story of `TP-5`. A `pricing` module owns `pricing_rules` and every rule
that turns a base price into a charge; a small `promotions` module owns `deals`. `GET
/programmes/:slug/quote` answers with the list price, what each rule took off, the trip total,
the deposit and the day the balance falls due. **Every one of the 40 rows of the golden file is
reproduced field by field** (`test/golden/engine-matches-prototype.spec.ts`), and the hardest
row was then loaded into the database and asked of the running API: 21 of 21 fields identical.
See `D43` for the four rulings it needed first.

**`TP-439` is on `main` (PR #30, 2026-12-14)** — the API documentation page. Swagger UI at
`/api/docs/<portal>`, one page per portal, from the same documents `contract-check` compares,
with the raw JSON beside each page at `/api/docs/<portal>/json`. **Never served in production**
— the admin document is a map of the whole back office. No new library: `swagger-ui-dist`
already arrives inside `@nestjs/swagger`. Checked in both modes against a running build: all
four pages 200 outside production, `/api/docs/website` and `/api/docs/admin` both 404 inside it.

**`TP-440`, `TP-441`, the contract and `.mcp.json` are on `main` (2026-12-14)** — PRs `#31`,
`#32` and `#33`, all merged.

- `TP-440` the home page and the site shell (`UC-W14`).
  Three queries and three endpoints — `GET /cities` (each with how many programmes visit it),
  `GET /places` (all of them or one city's) and `GET /deals` (every live deal with the price
  before and after) — then the shell and the prototype's eleven sections, rendered from the
  real API. Checked running: the API answers 10 cities, 13 places and 5 deals, and the page
  renders every section from the deal bar through to the footer, with `/`, `/programs`,
  `/programs/cairo4` all wearing the shell and an unknown path still 404.
- `TP-441` the destinations page (`UC-W15`), after `TP-440`. **No new
  endpoint** — `GET /cities` already answers and `features/destinations/api.ts` already asks it.
  Ten cities, each a tile with one of the prototype's five tints, its name and its count, linking
  to its filtered list; the Destinations link is back in the header and the footer. Checked
  running: `/destinations` 200 with all ten, and `/programmes?city=luxor` narrows 12 to 3 while
  adding a type narrows it to 2, which is the criterion "filtered to that city with the type
  filter cleared".
- `.mcp.json` (PR #32): the Apidog MCP server over
  `openapi/website.json`, in `--oas` mode so no token is involved. Three read-only tools,
  checked by speaking to it. `INFRASTRUCTURE.md` §6.4 now names the three ways to read a
  contract. **A project `.mcp.json` server needs the user's approval once, from `/mcp`** — that
  is the security design, not a fault, and nobody but the user can give it.
- **The contract describes what it carries** (`TP-439`'s second pass).
  All eight website operations gained every query parameter, a response schema with an
  example, and the failures they answer with — `422` and `500` everywhere, `404` where there is
  something to look up — each one a `ProblemDetails`. Written from the **same zod schemas the
  request is validated against** (`z.toJSONSchema`, no new library), so the two cannot drift.
  The document went from 8 bare paths and 1 schema to 8 described paths and **17 named models**;
  orval now generates 31 typed models where it generated none.

**`TP-439` is finished and on `main` (PR #34, merged 2026-12-15)**

- **Every parameter now says what it is.** The
  pass above described the *responses* and left 14 of the 23 parameters as bare names: all ten
  `/programmes` filters, because `programme-list.query.dto.ts` kept its knowledge in comments and
  never put it in the contract, and `slug` on four operations, because Nest documents a `@Param`
  as a name with no type and no sentence. `ApiParamFrom` is the path-parameter twin of
  `ApiQueriesFrom`, the slug schema describes itself once for all four, and
  `openapi.contract.spec.ts` now **fails a parameter with no description**, so the sentence has
  to live on the zod schema that enforces it. 23 of 23 described, checked by asking the MCP
  server itself; the generated client carries each one as JSDoc, so it shows in an editor.

**`TP-48`, `TP-424` and `TP-102` are on `main` (PR #35, merged 2026-12-15 21:23 UTC)**

Seven commits on `feat/TP-48-customer-sign-in`, all nine checks green on the head. The api Docker
image built in CI, which is what proves `@node-rs/argon2`'s prebuilt binary works on
`node:22-alpine` — the reason it was chosen over the node-gyp `argon2` (`D29`), and until that
build a claim rather than a measurement. `TP-424` and `TP-102` are **Done** in Jira with
verification comments; **`TP-48` stays In Progress** for its third acceptance criterion, which
only `TP-93` can close. (`TP-93` landed on 2026-12-19, so it is closed and `TP-48` with it.)

- **Customer sign-in, the account, and sessions you can see and withdraw** — `TP-48` (`UC-B09`),
  `TP-424` (`UC-B15`) and the session half of `TP-102`, built together because none of them can
  be shown working alone: the seed writes `passwordHash = '!'` for all 25 customers on purpose,
  so without a way to create an account there was nothing to sign in as.
  - `modules/customers/`, the project's sixth domain module: `domain/password.ts` (eight
    characters and nothing else asked of it, `D38`), `domain/email.ts` (one spelling per
    account), `create-account.command.ts`, `sign-in.command.ts`, `me.query.ts`.
  - `portals/client-dashboard/`, the second portal, at `/api/v1/client`: `POST /auth/register`,
    `POST /auth/sign-in`, `POST /auth/sign-out`, `GET /auth/me`, `GET /sessions`,
    `DELETE /sessions`. `client.json` went from 0 paths to 5, and orval generates 6 typed
    operations with TanStack Query hooks where it generated nothing.
  - `platform/crypto/password-hash.ts` — argon2id for customers and staff alike, and a new
    **`D29` row** for `@node-rs/argon2`. The register had named no hashing library at all although
    `iam.prisma` already promised argon2id; `@node-rs/argon2` is a Rust napi binding with
    prebuilt binaries for Windows and for `node:22-alpine`, so nothing compiles on install.
  - `platform/http`: `ApiBodyFrom`, the body twin of `ApiQueriesFrom`, plus 401 and 409 on
    `ApiProblemResponses`. `openapi.contract.spec.ts` now reads **whichever 2xx an operation
    declares** instead of only 200 — asking for 200 passed every website endpoint and failed the
    first `POST` written, which was the check being narrower than the contract — and fails a
    request body with no schema.
  - `PHONE_TAKEN` is a new error code. `customers.phone` is unique and `D38` asks for the number
    at the same step as the password, so it is a path a real person reaches; without a code of
    its own it was a 500.
  - **865 tests pass** (up from 778), lint and `depcruise` clean (186 modules, 534 dependencies),
    and every acceptance criterion was checked against a running API — including the equal-time
    one, measured over three paired runs.
  - **`TP-48`'s third acceptance criterion is not met and that is stated on the issue:** six wrong
    attempts in a row all answered 401 and none answered 429. `@nestjs/throttler` is named in
    `D29` and not installed, `TP-93` is To Do, and **`D19` is Open**. Guessing a limiter would put
    the decision in a sign-in controller. *(All three were settled later: `D19` on 2026-12-16 and
    `TP-93` on 2026-12-19, which installed the library and met the criterion.)*

**Two defects found by running it, both the same mistake (2026-12-15)**
- **`SessionMiddleware` had never read a session, in any portal, since `TP-95` landed on
  2026-12-11.** It asked `audienceForPath(req.path)`, and Express moves the matched mount path
  into `req.baseUrl` — Nest mounts this middleware at the global prefix with a wildcard, which
  matches the whole route. So inside it `req.path` is `/`, the route is in `req.baseUrl`, and
  `portalOfPath('/')` is `undefined`: **every request looked signed out.** Nothing noticed because
  no route had ever required a session, and `portal-audience.spec.ts` passed throughout — it hands
  `audienceForPath` the full path by hand, which is the one thing the middleware never gets.
  `SessionMiddleware` had **no spec at all**; it now has ten, against a request double shaped the
  way Express actually hands one over.
- **A duplicate email answered 500, not `EMAIL_TAKEN`.** The handler read `meta.target`, the shape
  Prisma's old query engine used. Prisma 7 goes through a driver adapter and reports the
  database's own constraint name instead — `meta.driverAdapterError.cause.constraint.index` —
  and `meta.target` is not there at all. It type-checked and passed eight unit tests written
  against a hand-made error of the wrong shape.
- The lesson both share, worth more than either fix: **a test double is only worth having if it
  is wrong in the same places the real thing is.** Both fakes were plausible, both were fiction,
  and both made a green suite out of broken code. `app.module.spec.ts` catches an erased
  `import type`; nothing catches a fake that lies, except running the thing.

**Reading `index.html` found two things that change what `TP-39` and `TP-272` are (2026-12-15)**

- **The prototype supports 27 languages beyond English and Arabic, and three of them are
  switched on in the seed.** `design/tour-i18n.js` — listed since 2026-12-09 and never read —
  holds a `LANG_CATALOG` of 27, and `seed-db.json` has
  `settings.langs: [{es, on}, {de, on}, {fr, on}]`. `design/app-lang.js`, which nothing had
  named at all, holds the client app's whole interface in **Spanish, German and French**.
  The architecture is written in `tour-i18n.js`'s own header and is worth following: English and
  Arabic are **written into the data** (every text has `en` and `ar`), while any other language is
  **a layer over the English** — a flat map keyed by the text's path (`ui.heroTitle`,
  `prog.eg11.title`, `place.pyramids.body`), kept in `db.i18n[lang]`, written by the team or by
  the AI in the Admin, with anything missing falling back to English so a half-translated
  language still reads.
  **The schema already fits it**: `cms.prisma` is keyed `@@id([textKey, locale])`, which is
  exactly that overlay. So nothing is broken — but this file's rule says only "English and
  Arabic", and **four of the catalogue's languages are RTL** (`he`, `fa`, `ur`, besides `ar`), so
  `dir="rtl"` is not an Arabic-only concern. `db.i18n` is absent from the seed, so the three
  languages are switched on with no translations behind them. **Answered by `D50` on 2026-12-22,
  while building `TP-39`: `v1.0.0` ships English and Arabic only.** The other 25 stay an overlay
  the schema already fits, so adding one later unbuilds nothing; what decided it is that three are
  switched on in the seed with nothing behind them, which is a half-built site in three languages
  rather than a finished one in two.
- **`TP-272`, the sign-in page, has no screen in the prototype to copy.** `docs/SCREENS.md` lists
  the client app's views as "dash, trips, program, book, pay, custom, deals, vouchers, wallet,
  loyalty, invoices, messages, notif, profile" — no sign-in among them — and `tp-shell.js` routes
  `#/app` straight to the dashboard with no gate. `app-strings.js` has password copy only for
  *changing* one in the profile (`passwordCard`, `changePw`, `currentPw`, `errWrongPass`) and for
  the mobile number being "Verified and used to sign in".
  **The last two sentences of this paragraph were wrong for a fortnight and are corrected here,
  2026-12-30 (`TP-464`, `D68`).** They read *"The prototype never asks who you are. So the sign-in
  screen has to be designed rather than ported"*. It asks in `tourpass.html`, inside the booking
  flow: `bstep` takes `login` at `:1131`, with `reset`, `resetcode` and `resetnew` beside it — a
  three-step forgotten-password flow — and the copy for all four is in `tour-strings.js` in both
  languages. Everything above the correction is true: the client app really has no gate, and
  `docs/SCREENS.md` really does not list these, **because they are states of a flow rather than
  screens of their own**, which is how a screen inventory loses them and why `D44` and `D54` each
  decided from scratch what was already drawn. `frontend/apps/dashboards` holding only a
  placeholder was true at the time and `TP-272` is what changed it.

**`TP-319` and `TP-431` are on `main` (PR #37, merged 2026-12-16): the repository has an
integration suite now.** Both **Done** in Jira with verification comments.

`pnpm test:int` — the real app, started by the same `NestFactory.create` call `main.ts` uses, on
a port the OS picks, talked to over `fetch`. **14 tests, 1 `todo`.** `D29` reserved `.int-spec.ts`
for tests that need a database on 2026-12-10, `vitest.config.mts` excluded them, `backend-ci.yml`
said they "run after the migrations step below" and `structure.txt` planned eight of them. Four
places described a suite that did not exist; this is it.

- **`src/app.setup.ts`** holds the prefix and the error filter, and `main.ts` now calls it. This
  is the point of the whole exercise: `SessionMiddleware` is mounted at the global prefix, and
  its defect **only happens when the prefix is there**, so a test that skipped
  `setGlobalPrefix` would pass against the broken code and the fixed code alike.
- **No new library.** Not `supertest` (Node has `fetch`), not `@nestjs/testing` (nothing
  overrides a provider, and `NestFactory.create` is what ships), and **not Testcontainers**,
  which `structure.txt` and `SDLC.md` had both planned — `backend-ci.yml` already starts a
  PostgreSQL and already applies every migration to it, and a developer already has one from
  `docker compose`. Both documents now say so.
- **Proved by breaking it on purpose.** Each of the two defects of 2026-12-15 was reintroduced
  and the suite went red — the middleware one failed 4 tests, the Prisma error-shape one failed 3
  with the same `INTERNAL` that shipped — then both were restored and the suite went green. **A
  test nobody has watched fail is a test nobody should trust**, and this is cheap to do once.
- The criteria it covers are the ones a unit test cannot reach: *"refused before anything is
  saved"* (a claim about rows), *"records when and where the consent was given"* (Law 151 of
  2020), and *"the session is a row in the database and can be revoked"* — checked by reading
  `customer_sessions` and watching a withdrawn device get 401 **while still holding its cookie**.
- `TP-48`'s rate-limiting criterion is an `it.todo` naming `TP-93` and `D19`, not a test
  asserting six 401s. Asserting the gap would record it as intended and whoever lands `TP-93`
  would have to delete it. *(`TP-93` landed on 2026-12-19 and the `todo` became a sentence
  pointing at `sign-in-rate-limit.int-spec.ts`, which is where the criterion is now tested — it
  was left as a sentence rather than removed, because the criterion belongs to this story and a
  reader of this file should be told where its test went.)*

**Turbo passes a task only the environment variables it is told about, and a local run can miss
that entirely.** The first CI run of this suite failed with `DATABASE_URL: expected string,
received undefined` although the step sets it: `turbo.json` had no `env` list for `test:int`, so
Turbo stripped it. It passed locally because `pnpm test:int` **inside `apps/api`** calls vitest
directly and never goes through Turbo — the local check was not the check CI runs. Verify a new
task the way CI invokes it, from `backend/`, with the variables coming only from the shell.
(`pnpm db:deploy` was unaffected: it is `pnpm --filter`, not `turbo run`.)

**And the tests were wrong four times before they were right, each time by guessing a shape
instead of reading it** — the project's own recurring fault, this time in the test rather than
the code. `details.fields` is not top-level; `requestId` differs per response by design;
registering leaves a live session behind. All four were the test, not the app.

**One finding worth acting on: there are two shapes for "which field was wrong".** A validation
failure answers `details.fields: [{ path, message }]`, a list; a conflict answers
`details.field: 'email'`, a bare string. A form has to handle both. Asserted as it is rather than
as it ought to be, and written on `TP-431` — changing it changes the contract.

**`release-please` is failing on `main`** (run 49171612032): it builds the release branch and the
commit, then stops with `GitHub Actions is not permitted to create or approve pull requests`. The
fix is a repository setting — *Settings → Actions → General → Allow GitHub Actions to create and
approve pull requests* — or a PAT. Nothing in the code is wrong. The "commit could not be parsed"
lines in the same log are harmless: they are the history from before commitlint existed.

**It still fails, and on 2026-12-17 that left the repository half-released.** `CHANGELOG.md` on
`main` says `## 1.0.0 (2026-12-17)` and `.release-please-manifest.json` was bumped — PR #42 was
created by hand from the branch the action had pushed, and merged — but **no `v1.0.0` tag and no
GitHub release exist**, because the tag is the action's job and the action failed again at 04:51
UTC with the same permission error. A second release branch,
`release-please--branches--main--components--tourpass` at `e32c04e`, now sits on the remote with
**no pull request** for the same reason. So: the changelog says 1.0.0 shipped, git has no tag for
it, and **`deploy` never ran for production**, which fires on a `v*` tag. Merging a release PR by
hand does not finish a release. Enable the setting, or tag `v1.0.0` by hand to make the two agree.

**Tagged by hand on 2026-12-17 and the two now agree.** `v1.0.0` points at `204990a`, the merge
commit of PR #42, which is where `release-please` would have put it — everything `CHANGELOG.md`
lists under 1.0.0 is in that tree and nothing after it, `TP-42` (`60d0646`) included. The GitHub
release was created from the changelog's own 1.0.0 section. **The setting is still off**, so the
next release needs the same two manual steps, and the stale
`release-please--branches--main--components--tourpass` branch is still sitting on the remote
without a pull request.

**Fixed on 2026-12-23 (`TP-456`), and the branch was never stale.** The setting is on, and
`release-please` opened **`#69` `chore(main): release 1.1.0`** on the very branch the three
paragraphs above call stale: it is rebuilt on every run, and it held a release commit made
twenty minutes before anybody looked at it. Deleting it, which `TP-456` asked for, would have
thrown that commit away. See the entry below.

**`docker-build` had never passed — 20 runs, every one red, from the day `TP-84` created it.**
Found on 2026-12-11, two faults, one hiding the other:
1. The tag was `ghcr.io/${{ github.repository }}/<image>`, and the repository is `TourPassProject`.
   A Docker tag may not hold a capital letter, so buildx rejected it before building anything —
   which is why all five images failed identically on every branch. The path is lowercased now.
2. Behind it, the dashboards image could not build at all: the Dockerfile called `exec vite build`
   directly, so Vite never found the config that replaces `%PORTAL%` in `index.html`. The fix is
   the one the docs already described and nobody had written: `apps/dashboards/vite.config.ts`,
   re-exporting `@tourpass/config/vite/dashboards`. Now every caller runs plain `vite`, and
   the Dockerfile goes through the package's own scripts like `apps/website` does.

All five images were built locally to prove it: api, website, and client, agent and admin,
each serving only its own portal's bundle.

**`TP-90` found four things worth knowing before any pricing code (2026-12-11)**
- **`design/tour-money.js` is not the pricing engine.** It converts an already-computed USD price
  for display. The engine is `pxQuote` in `tp-store.js`.
- **The seed configures no pricing rule at all** — none of the twelve programmes has a child
  discount, single supplement, season, tier or vehicle price. The golden file's programmes are
  fixtures in `scripts/golden/cases.mts`; the arithmetic is still the prototype's.
- **A child on a programme with no child rule disappears**: `kids` is zeroed, so the child pays
  nothing, takes no seat and does not count towards a group tier. Recorded, not copied — decide
  it before `TP-5`.
- `pxPricing` defaults `balanceDays` to **2** while `settings.balanceDays` and `tour-money.js`
  both say **14**. The screen and the arithmetic disagree in the prototype.

**`TP-33` found four defects in work already called Done (2026-12-12)**
- **The seed wrote every city, place and programme type with an empty name.** `ProtoNamed`
  declared `en?: Translated`, so `city.en?.name` read `undefined` from the string `"Cairo"` —
  and TypeScript was satisfied, because the type promised a `.name`. A type that lies about the
  data stops the compiler helping.
- **Half the catalogue had the wrong length.** The seed read the first number out of `"8 hours"`
  and stored 8 days and 7 nights. `TP-89` was verified by counting rows, and twelve programmes
  is twelve programmes whether the values inside them are right or not.
- **`catalog.prisma` said the programme types were `classic, route, day`.** They have always been
  `package, route, day`. The comment was copied into a DTO enum, which then rejected the
  commonest type there is.
- **The `@/` alias has never worked in the website.** `nextjs.json` declared it with
  `${configDir}`, a TypeScript 5.5 feature Turbopack does not expand, so it type-checked and
  failed to build. Nothing had imported `@/…` until now.

**`TP-36` found three more defects in the seed and one in our own code (2026-12-14)**
- **Every hotel, cabin, camp, meal plan and the travel insurance was quoted at a fraction of its
  price.** The prototype charges add-ons six ways and `AddonUnit` held four, so the seed folded
  `personday` onto `per_day` and `personnight` onto `per_night` — dropping the per-person factor
  from 31 of the 116 add-ons. A four-person Nile cruise cabin was billed once, not four times.
  Fixed by the enum, a migration that re-maps the existing rows, and `D43`.
- **All five deals looked sold out.** `deal.seats` in the prototype is *seats left*, not a
  limit, and `deal.sold` is demo filler (`6 + i * 3` in `admin-data.js`) which exceeds `seats` on
  four of the five. The seed had stored both verbatim, so `seatsLeft` computed to zero or below.
- **`balance_due_days` defaulted to 2 on all twelve programmes.** The prototype's `pxPricing`
  default, not its settings, which have always said 14 (`D43` ruling 2).
- **`balanceDueOn` printed yesterday's date** for part of every evening. `toISOString()` gives
  the UTC day and Cairo is `+02:00`, so between midnight and 02:00 Cairo the quote dated the
  balance a day early. `cairoDay()` in `@tourpass/shared` is now the only way the backend asks
  what today is (`D12`).

**`TP-440` found a fifth seed defect, a gap in the schema, and a check that does not check (2026-12-14)**
- **The seed stored a place's name and threw the rest away.** `kicker`, `body`, `tip`, the
  opening hours and how long to allow for the visit were all read from the prototype and
  dropped, because `Translated` and `ProtoPlace` did not declare them — the same shape of fault
  as `TP-33`'s empty city names, where a type that lies about the data stops the compiler
  helping. `visitLength` had no column at all; `20261214210000_place_visit_length` adds it.
  That is the fifth defect found in `TP-89`, which was verified by counting rows.
- **`MediaAsset` has no relation to a city or a place**, only to a programme. Neither the
  destinations strip nor the places section can show a photograph until it does, so both are
  text today. Not a defect — nothing asked for it — but it is why those sections look plain.
- **A renamed stylesheet is invisible to the type checker.** Five sections were renamed to the
  names `structure.txt` gives them, their `*.module.css` imports were not, and `typecheck`,
  `lint` and all 18 website tests passed. `next build` found it in a second. `*.module.css` is
  an ambient module declaration, so any path at all type-checks — **build the website before
  believing a frontend rename**, the same way `app.module.spec.ts` is what catches an erased
  `import type` on the backend.

**`TP-439`'s second pass found that the contract was decorative, and addressed wrongly (2026-12-14)**
- **Nothing read the zod schemas.** `ZodValidationPipe`'s own comment said "the same schemas
  generate the OpenAPI contract, so the client cannot drift from what the server will accept".
  Swagger reads decorators, not zod, so the contract described eight paths with **no response
  shape at all** and `/programmes` with **none of its ten filters**. `ProblemDetails` sat in the
  document with nothing referring to it. Everything type-checked; every test passed; nothing had
  ever looked. `openapi.contract.spec.ts` now reads the committed files and refuses an operation
  with no schema, no error responses or no description — 34 assertions over whatever is there.
- **`servers` and the paths both carried the portal, so every address was wrong.** The contract
  said `servers: /api/v1/website` *and* `/website/programmes`, so Swagger's "try it", an API
  client and a generated SDK all asked for `/api/v1/website/website/programmes`. The generated
  client was wrong the other way: it built `/website/programmes` with no prefix at all. Neither
  had been noticed because nothing had ever called the API from its contract — the website's
  pages fetch with a base URL of their own, and `configureApi` had no callers. The paths are now
  relative to the server URL, and a test fails any path that repeats it.
- **zod's JSON Schema is not OpenAPI 3.0.** `.nullable()` comes out as `type: [T, "null"]`, or as
  `anyOf: [X, {type: "null"}]` where `X` is an object or a named model, and 3.0 accepts neither;
  `.meta({ id })` puts models in `$defs`, which orval refuses outright. Both are translated in
  one place, with the models hoisted into `components/schemas` so a reader and a generated client
  get `City`, `Place` and `Translated` by name. Publishing 3.1 instead would need no translation
  and is a decision, not a detail.

**Actually speaking to the contract through Apidog found two more (2026-12-14)**
- **An API client caches the document, and a stale cache is indistinguishable from a correct
  answer.** The Apidog MCP server went on serving `/website/programmes` — the doubled paths, from
  before they were fixed — while the file on disk said `/programmes`. Nothing looked wrong: what
  came back was a valid contract, just not this one. `refresh_project_oas_*` clears it. **After
  `pnpm openapi:generate` changes a contract, refresh whatever reads it**, and check a path you
  know changed rather than that an answer arrived.
- **Describing the responses had left 14 of the 23 parameters as bare names.** The first pass
  added `ApiQueriesFrom`, used it on the endpoints whose DTOs it had just written, and missed the
  one with the most filters: `programme-list.query.dto.ts` explained all ten in comments and put
  none of them in the contract. `slug` was worse — four operations, and Nest documents a `@Param`
  as a name with no type at all. In Apidog and in a generated SDK both read as a bare name, which
  is the state the whole task was meant to end. The spec now fails a parameter with no
  description, so the next one cannot be written in a comment instead.

**An editor is rewriting injected imports, and it breaks the app silently (three times now: twice on 2026-12-12, again on 2026-12-13)**
`import { ListProgrammesQuery }` becomes `import type { … }`, which erases the metadata
`emitDecoratorMetadata` writes. Nest then cannot resolve the constructor and refuses to start —
while `tsc`, ESLint and `nest build` all pass. `D29` records why `consistent-type-imports` is
off; `src/app.module.spec.ts` now builds the real module graph so the next one fails a test
instead of a deploy. **If your editor organises imports on save, turn that off for this repo.**

The third one, in `reviews.controller.ts`, is worth keeping as evidence that the guard works:
the rewrite split one import into `import type { GetProgrammeReviewsQuery}` plus a second line
for the type, `tsc --noEmit`, ESLint and `depcruise` all stayed green, and `app.module.spec.ts`
failed both its tests. The contract generator — which builds the whole `AppModule` — failed too,
with `the argument Function at index [0]`: that message means the metadata holds the global
`Function`, which is what an erased import leaves behind.

**`TP-85` staging: the server side exists, and writing it found three faults in the API
(2026-12-16)**

`infra/` now holds what `dashboard.Caddyfile` has been pointing at since `TP-84`:
`caddy/Caddyfile` (five hostnames, HTTPS, one file for both environments through `SITE_DOMAIN`),
`compose/compose.prod.yml`, the two `.env.*.example` files, and `scripts/deploy.sh`,
`rollback.sh`, `healthcheck.sh`. `.github/workflows/deploy.yml` deploys staging on every merge to
`main` and production on a `v*` tag — **one file, not the two `structure.txt` planned**, because
the steps are identical and only the tag and the environment differ.

- **Six images now, not five.** `api-migrate` is the same Dockerfile at a new `migrate` target.
  `prisma` is a devDependency, so `pnpm deploy --prod` strips the CLI and **the runtime image
  cannot migrate anything**; the two also run as different database users on purpose (`D16`).
  Proved by building it and running it against a throwaway PostgreSQL: all four migrations
  applied, 56 tables — the 55 plus Prisma's own.
- **The deploy order is `D16`'s and is the whole point:** pull everything, migrate, then replace
  the containers. `deploy.sh` calls `healthcheck.sh` itself and rolls back when it fails, so an
  unhealthy deploy does not sit waiting to be noticed. The health check asks the **public
  hostname over HTTPS**, not the container — a container that answers while the certificate is
  wrong or DNS points elsewhere is not a serving environment.
- **Rollback restores the code, not the database**, and that is written where someone will read
  it. There are no down migrations, so every migration must be one the previous release can
  still run against.

**Three faults in the API, each invisible until something sits in front of it:**

1. **There was no CORS at all.** The dashboards are separate hosts, so every call they make to
   `api.` is cross-origin **with a cookie**, which a browser refuses outright unless the server
   names the origin. Nothing had noticed because no dashboard had ever called the API — the
   website is Next.js and fetches on the server. `ALLOWED_ORIGINS` now says who may, and **an
   empty value means same-origin only, never everyone**: `origin: true` with credentials lets any
   site on the internet act as a signed-in customer.
2. **`req.ip` was the proxy's address.** It fills `customer_sessions.ip`, and Express reports the
   socket unless told otherwise — so every session row would have recorded Caddy, and `D19`'s
   per-IP limit would have treated the whole internet as one address: five failures by anyone
   locking out everyone. `TRUST_PROXY_HOPS` is a **count, not a boolean**, because
   `X-Forwarded-For` is a header any client can send.
3. **Every deployed dashboard would have called `http://localhost:4000`** — the visitor's own
   machine. `VITE_*` is replaced when the bundle is built and `docker-build.yml` builds with no
   value set, so the fallback was written into all three images. The origin is now derived from
   the hostname at run time, so one image serves every environment.

**And two things that were not about this task at all:**

- **`.gitignore` negates `.env.example` exactly**, so `.env.staging.example` and
  `.env.production.example` were silently excluded — the deploy instructions would have named
  files nobody had. `!.env.*.example` added; a real `.env.staging` is still ignored.
- **`frontend/apps/dashboards` had no tests at all** — no vitest, no script, no config — which is
  *why* fault 3 could ship: there was nowhere for a test of it to live. It has both now, and the
  first test ever written in it immediately failed: `127.0.0.1` has four labels, so counting dots
  turned it into `https://api.0.0.1`.

**Checked:** Caddy validates its own file (`Valid configuration`, after it rejected
`client_ip_headers` as a `reverse_proxy` subdirective — it is a server option); `docker compose
config` validates both compose files and confirms `migrate` appears **only** with its profile;
`shellcheck` clean on all three scripts; backend 882 tests and `depcruise` clean (188 modules);
frontend 60 tests across four packages, with `next build` and all three `vite build`s passing.
**Not checked, and cannot be:** an actual deploy. There is no server — `infra/README.md` lists the
seven things that must exist first, none of which is code.

**One flake seen once and not reproduced:** a single api test failed under `turbo` with `Could not
read the customer session: connection refused` in the log, then passed in three full runs and five
isolated ones. `app.module.spec.ts` builds the real module graph, so it can touch a real database
connection — which makes it environment-dependent. Recorded rather than called fixed.

**Seen a second time on 2026-12-21** (`TP-76`): **two** api tests failed in one `pnpm test` through
turbo, in a window where the Docker stack, a reseed and the integration suite were all using the same
PostgreSQL, then passed in three consecutive full runs through turbo and one direct `vitest run`.
**Which two was not captured, because the output was filtered through `grep`** — do not do that on a
run whose result you may have to explain. The cause is most likely the one above; it is not claimed
as the same, only as the same shape.

**`TP-370` the booking and payment state machines (2026-12-17), the first piece of `TP-6`**

`modules/booking/domain/booking.ts` and `modules/payments/domain/payment.ts`: one declared table of
allowed moves each, one function that throws on anything else, and 28 tests. **Nothing calls them
yet** — `TP-41` and `TP-45` will — and that is on the issue.

- **`D31 §2`'s own status lists were stale and are corrected.** It named a booking `draft` and a
  payment `initiated`, **neither of which has ever existed**, and omitted `pending_payment` and
  `expired`, which `booking.prisma` and `payments.prisma` have carried since `TP-88` and which 73
  bookings and 75 payments hold. `structure.txt` had written the real chain all along, so D31 was
  the only place that disagreed. Corrected inside D31 rather than in a new entry, because a reader
  of D31 has to see it.
- **Two rulings came out of reading the data rather than guessing.** There is **no way back from
  `pending_payment` to `held`**: all four bookings with a failed payment sit in `pending_payment`
  with their hold already lapsed, so a failed card does not un-ask for the money and a retry is a
  new `Payment` row. And **`expired` is not `failed`** — a kiosk code nobody paid is not a declined
  card.
- **A domain file that copies a database enum is the `TP-33` fault waiting to happen**, so each
  spec asserts its list *equals* `Object.values(PrismaEnum)`. **Both directions were watched
  failing**: adding a status the database lacks failed 2 tests, removing one it has failed 4 and 7.
  It then caught a mistake in my own restore, which is the best evidence it works.
- `PAYMENT_STATE_INVALID` is a new error code. A repeated webhook is **not** this — `providerEventId`
  already ignores those (`TP-101`); this is a provider reporting success after reporting failure.
- **A spec read a stale `@tourpass/shared`.** The new error code was in the source and not in
  `dist/`, so `error.status` came back `undefined` while `error.code` was right. `apps/api` resolves
  the package through `dist`, so **adding anything to `@tourpass/shared` needs
  `pnpm --filter @tourpass/shared build` before a spec in `apps/api` can see it.**
- Checked: 910 api tests (+28) and 14 shared, `depcruise` clean (193 modules, 550 dependencies),
  `typecheck` 5/5, `format:check` clean, and the integration suite still 14 passed 1 todo.

**`TP-42` the date and the travellers (2026-12-17), the first visible step of `TP-6`**

`UC-B02`, built as the full slice its six sub-tasks ask for: a domain rule, a query, a contract,
a page, and an integration test named with the key. **`/book/<slug>` exists** — the website could
browse, filter and quote and had nowhere for a visitor to go.

- **`domain/group-size.ts`**: `groupSizeProblem` (the trip's own minimum and the booking maximum,
  date-independent) and `dateHasRoomFor` (`min(maxPax, seatsLeft)`), ported from `submitDate` and
  the `+` buttons in `design/tourpass-booking.html`. Kept apart on purpose: a visitor meets both
  ceilings at the same moment and has to be told **which** one stopped them. Telling a group of
  twenty that "that date is full" sends them to try every other date for nothing.
- `GET /programmes/:slug/departures` gained **`travellers`**, and answers `limits`, `groupProblem`
  and per-date `fitsGroup`. The quote gained **`childAges`** — a page cannot ask a child's age
  without knowing which ages make a child here, and it is null on all twelve seeded programmes
  (`D43` ruling 3), so the form shows no children row at all rather than asking an age it would
  then ignore.
- **`fitsGroup` is the server's ruling, not the page's.** `seatsLeft` was already in the response,
  so a page could have compared it — and would have been wrong, because the real ceiling is the
  lower of the seats left and the booking maximum. Checked running: a date with **16 free seats
  refuses a group of 13**, and 21 Dec with 10 left is refused for 11 and allowed for 10.
- **A child takes a seat even when nothing is charged for them.** The quote zeroes a child on a
  programme with no child rule (`D43`), so `quote.pax` would have booked a coach with nowhere to
  put half a family. `seatsFor()` counts adults + children — **in the website since `TP-42` and in
  the API only since `TP-453`** (`D48`) — which is also what the prototype's own
  seat check does.
- **Watched failing in both directions.** Dropping `maxPax` from the ceiling failed 2 unit tests
  and 1 integration test; ignoring the seats failed 1 integration test. Both restored, both green.
- **Seen running, not only tested.** The page renders twelve dates, the traveller counts and a
  real server-computed total ($190, $38 deposit at 20%, $152 rest) **before any JavaScript**; one
  seat left on 21 Dec renders that date `disabled` with "Only 1 seat left" while 20 Dec stays
  enabled. The row was put back afterwards and the seed is byte-for-byte as it was.
- The programme page's "Book" button now goes to `/book/<slug>` instead of `#book`. The waitlist
  link became plain text until `TP-47` writes it: a link to a form nobody wrote collects nothing.
- Checked: 926 api tests (+16), 26 website tests (+7), **22 integration tests (+8)**, `depcruise`
  clean (195 modules, 554 dependencies), `typecheck` 5/5 both sides, `format:check` clean, and
  `next build` passes with `/book/[slug]` as a dynamic route.
- **It landed on `main` red, and the reason is this file's own recurring fault.** The integration
  test read a *seeded* programme, so it passed on a machine where `pnpm db:seed` has been run and
  failed in CI with `P2025` on `Programme`: no record. **`backend-ci.yml` migrates an empty
  database and never seeds it**, and says so in a comment — *"these tests create the accounts they
  need through the API, so they do not depend on demo data and cannot be broken by it changing"*.
  The rule was written in the file the check runs from, and the local run was not the run CI does.
  Fixed by building the programme, its schedule and four departures in `beforeAll` and deleting
  them in `afterAll`, which also made every assertion exact — three dates with every seat free and
  one with two left says what it is testing, while "whichever date the seed lists first" does not,
  and had to be put back afterwards.
  **Verified the only way it can be:** a throwaway `tp_int_empty` database, `pnpm db:deploy` into
  it, and the suite run against it — 22 passed. Then run again against the seeded database, also
  22, with nothing left behind in either.
  **An integration test may not read a seeded row.** It builds what it needs, or it is green only
  on the machine it was written on.

**`TP-43` the add-ons (2026-12-18), step two of the booking flow**

`UC-B03`, the full slice again: a domain rule, a query, an endpoint, the quote, a page and an
integration test named with the key. `/book/<slug>` now has two steps of four, and the step bar
moved into `booking-flow.tsx` — the state is held once and both steps are given it, because they
ask different questions and all of them change the same price.

- **`domain/addon-nights.ts`**: `offerableNights` (future, active, seats left, soonest first) and
  `isSoldByNight`. Two things disqualify a night and they are the same answer to a visitor — it is
  full, or it has already been. `AddonKind` has no `event` member (the prototype's thirteen kinds
  fold onto the schema's eight), so **having nights is what makes an add-on an event add-on**.
- `GET /programmes/:slug/addons` answers every active add-on with its **unit** — the only thing
  that says how to multiply the price — plus `selectedByDefault`, `locked`, `exclusiveGroup` and
  `nights`. **`nights: null` and `nights: []` are different answers**, so an add-on sold by the
  night with nothing left is not returned at all: it cannot be bought, and listing it invites the
  one question the page cannot answer.
- The quote takes `addons=code:qty,code` and prices them through `addonQuote`, **which nothing
  had ever called** — it was written for `TP-36` and exported into silence, like `TP-370`'s state
  machines. **The deal does not come off the extras**: `tp-store.js` computes
  `total = unit * pax + addons - credit`, so the per-head price has had every discount before the
  extras are added. Read out of the prototype, not guessed. The deposit is of the inclusive total,
  because the prototype's is.
- **Watched failing in both directions.** Dropping the past-night filter failed 2 unit and 2
  integration tests; dropping the exclusive-group rule failed 2 unit and 1 integration test. Both
  restored, both green.
- **Seen running.** `luxaswan5` offers four add-ons with their units; `cairo4` correctly does
  **not** offer `soundlight`, because all 21 of its nights ended on 2026-11-18. The quote moves
  `$1,380 → $1,620 → $1,895` as the balloon and the guide are picked, with the deposit tracking it
  (`$276 → $324 → $379`), and `balloon:1` charges one traveller instead of two. Step two renders
  grouped under "Things to do" with each price, its unit and "One of these only." on the guide.
- Checked: 943 api tests (+17), 26 website tests, **36 integration tests (+14)**, `depcruise`
  clean (200 modules, 576 dependencies), `typecheck` 5/5 both sides, `format:check` clean, and
  `next build` passes.

**`TP-43` found the sixth seed defect, and it is three things at once (2026-12-18)**

`ProtoAddon` declared none of `stars`, `cities`, `events`, `dflt` or `lock`, so the seed read a
116-add-on catalogue and threw four of its five extras away. **Third time for this exact fault** —
`TP-33`'s empty city names and `TP-440`'s dropped place fields were the same: *a type that does
not declare the data stops the compiler helping.*

| The prototype has | Belongs in | The seed wrote | Now |
|---|---|---|---|
| `stars` on 20 add-ons | `addons.stars` | **0** | 20 |
| `cities`, 139 links | `addon_cities` | **0 rows** | 139 |
| `events`, 21 nights on `soundlight` | `addon_events` | **0 rows** | 21 |

Until this, **nothing in the database knew which city an add-on was sold in**, and `UC-B03`'s
third acceptance criterion had no data to meet at all. `dflt` and `lock` are a different case and
were *not* a defect: of the 20 programme links, none carries either flag in the prototype either,
so 0 and 0 was right — but `seed.mts` wrote neither field, so they would have been dropped the day
one was set. Both are passed through now. **Checked before claiming**, which is the only reason
this says three and not five.

The 21 nights are all in the past (the demo data was written in October 2026), so the seed
honestly offers none. **The seed is a copy of the prototype's database, not a fresher version of
it** — a test that needs a future night builds one.

**And two more about the tests themselves**

- **`frontend/apps/website` has never had a single test of rendering, and said it did.**
  `vitest.config.mts` read "Rendering is covered by the Playwright suite, which runs against a
  real server". There is no Playwright suite — no config, no spec, and the library is in no
  `package.json`. The sentence is why nobody looked; it is corrected in the file. Writing even a
  `renderToStaticMarkup` spec is blocked: `tsconfig.json` sets `jsx: "preserve"` for Next, Vite
  will not parse that, and overriding it through `esbuild` does nothing now Vitest is on rolldown.
  The ways out are `@vitejs/plugin-react` or the browser suite that was claimed, and **both are
  `D29` entries nobody has written**, so `TP-43` stopped rather than add a library on its own
  account. Step two was verified by rendering it from a running build instead.
  *(This became `TP-455` and was closed on 2026-12-22: `@vitejs/plugin-react` is the `D29` row,
  the app has 138 tests where it had 45, and the guard written with it found two classes the
  stylesheets had never declared. Playwright is still not written and `D29` now says so.)*
- **A comment of mine lied in exactly the way this file keeps warning about.** `afterAll` deleted
  the add-ons first, saying "`ProgrammeAddon` and `AddonEvent` both cascade from the add-on".
  Only `AddonEvent` does; `ProgrammeAddon` cascades from the *programme*. The cleanup failed on
  `programme_addons_addon_id_fkey` and left 32 add-ons and 4 programmes behind across four runs.
  Order corrected, rows cleared, and the comment now says which end actually cascades.

**`TP-44` the traveller details (2026-12-18), step three of the booking flow**

`UC-B04`. Three steps of four now exist. Two of its three criteria are met in full; the third is
met **as far as it can be without a booking to attach anything to**, and that half is built and
tested.

- **This step is designed, not ported.** The prototype asks for the lead traveller only and fills
  the party in as `'Traveller ' + (k + 1)`. The criterion asks for each traveller's name and age
  group, and it is right to: a guide meeting fourteen people at an airport cannot work from a
  list that says "Traveller 7". `booking_travellers` has had `full_name` and `age_group` as
  **required** columns since `TP-88`, so the schema always expected what the prototype never
  collected.
- **There were two phone formats in the project and they would never have met.** `TP-48`'s
  register stores E.164 (`+201001234567`); the prototype's booking form asks for `01001234567`.
  `Customer.phone` is unique, so those are two people — the visitor who booked with one and
  registered with the other would be told nothing matched, and **`UC-B04`'s third criterion would
  never have fired and never failed a test either**, because both halves are internally
  consistent. `modules/customers/domain/phone.ts` is now the only thing that decides what a
  number means, and everything is normalised to E.164.
- **International numbers are accepted, and that widens the criterion on purpose.** It says
  "Egyptian mobile formats are accepted" and the prototype enforces `/^1[0125]\d{8}$/` — Egyptian
  only. TourPass sells tours in Egypt to people who do not live in Egypt, and `D45`'s whole
  subject is the visitor abroad; refusing them at the last step but one is a defect, not
  compliance. Said on the issue rather than done quietly.
- **No endpoint answers "does this email have an account", and that is the design.** An anonymous
  visitor who could ask it could ask it about anybody's — an account-enumeration oracle, and a
  public booking form would be a free one. `FindCustomerByContactQuery` is called inside the
  booking (`TP-41`) and its answer never travels on its own. `POST /auth/register` answering
  `EMAIL_TAKEN` is different: that is somebody submitting a password for an address they claim.
- **The integration harness can reach a provider now** (`api.get`), which is what let the rule
  above be tested at all. Still `app.get` and not `@nestjs/testing` — nothing overrides a
  provider, so the graph `main.ts` builds is the graph under test.
- **`partyProblem` checks the age groups, not just the count.** Three adults where the quote
  priced two adults and a child adds up to three seats and the wrong money, and nothing further
  down would notice.
- **Watched failing.** Skipping the phone normalisation turned **5 integration tests red** — and
  the E.164 one **passed while broken**, which is the whole lesson: a test written against one
  spelling would have shipped it.
- **Seen running.** Step three renders the three lead fields with the hint that names the country
  code, then one row per traveller from the group chosen in step one — "Adult 1 · lead traveller"
  and a **blank** "Adult 2", not the prototype's prefilled "Traveller 2".
- Checked: 989 api tests (+46), 45 website tests (+19), **47 integration tests (+11)**,
  `depcruise` clean (205 modules, 588 dependencies), `typecheck` 5/5 both sides, `format:check`
  clean, `next build` passes.
- **Passports are deliberately not asked for.** `BookingTraveller.documentId` is nullable and the
  column is encrypted (Law 151 of 2020); the most sensitive thing on the form has no business
  being collected for a booking nobody has paid for yet.

**`TP-99` seat locking (2026-12-18), and the test the issue asked for would have passed a broken one**

`SELECT … FOR UPDATE` on the departure row, in `modules/availability/application/commands/take-seats.command.ts`,
with a concurrency suite of 12 integration tests. **This is the defect the whole stored-`Departure`
design exists to prevent**: the prototype computes its dates on every page load and has no row to
lock, so two people can book the last seat at the same moment and both succeed, and nobody finds
out until a guide counts heads at the airport.

- **A lock, not the `version` column**, although `Departure` has one. Optimistic locking answers
  "did this change under me" by failing the loser, which is right for an editor saving a form and
  wrong for a checkout: the second booker would be told to try again at the exact moment the seat
  they wanted went. A lock makes the second transaction **wait**, then read the truth.
- **It takes the transaction rather than opening one.** Seats and the booking row have to move
  together — a lock released before the booking is written is a seat sold to nobody — so `TP-41`
  is what wraps both. `platform/database/transaction.ts` names `Prisma.TransactionClient` so a
  command can ask for one in its signature.
- **No new error code.** `DEPARTURE_FULL` and `DEPARTURE_CLOSED` have been in `@tourpass/shared`
  since the start and say exactly this. Closed is checked before the seats, because a visitor told
  "full" asks when the next one is while one told the date is closed knows it is not running.
- **The criterion as written would have passed a command with no lock in it.** The issue says
  *"an integration test books the last seat twice at once and only one succeeds"* — so that test
  was written, and then `FOR UPDATE` was deleted to watch it fail. **It passed, three runs out of
  three.** Two racers is a narrow window, and `increment` takes a write lock of its own, so the
  *count* survives even when the *check* does not. The test now runs the race **twelve times** and
  fails every time without the lock; a second test puts six bookings on a coach of three and
  catches it on its own. **A concurrency test that has not been watched failing is decorative.**
- Checked: 989 api tests, **59 integration tests (+12)**, `depcruise` clean (207 modules, 596
  dependencies), `typecheck` 5/5, `format:check` clean.
- **Nothing calls it yet** — `TP-41` is the booking — and that is on the issue.
**Reviewing `#45` and `#46` found six things, two of them money or privacy (2026-12-18)**

Both were already merged, so these are follow-ups rather than blocking comments. Every finding was
checked against the prototype before being acted on, and one of them changed what the fix is.

- **The public quote published TourPass's own cost on every extra.** `AddonLine.costMinor` says in
  its own description "What it costs TourPass. Never shown to a traveller", and
  `GET /programmes/:slug/quote` — public, unauthenticated — returned the domain's line verbatim.
  Anybody, competitors included, could read the margin on the whole catalogue. The DTO schema is
  documentation, not a serializer, so stripping it needed a `PublicAddonLine` shape the query maps
  to. An integration test now asserts the field is absent.
- **Every night-priced extra was billed one night too many**, and `addon-quote.ts`'s own unit test
  asserted the wrong figure, so the suite could not catch it. The quote passed `programme.days`
  and `addonQuote` used that one number for `per_day`, `per_night`, `per_person_per_day` and
  `per_person_per_night` alike. **The prototype states the right rule outright** in `compQty` —
  `personnight` is `pax * n`, `personday` is `pax * d` — while its *other* path, `addonQuote`,
  handles only the day units and multiplies a night unit by nothing at all. `compQty` is the
  intended rule and is what is ported; the picker's silence was the gap. On a 3-day, 2-night trip
  a $50/person/night hotel for two charged $300 and now charges $200.
  **The golden file did not catch it either, because no golden case picks a night-unit add-on** —
  all 242 pass before and after. A reference that does not exercise a unit cannot defend it.
- **`test/` is excluded from `tsconfig.json`**, so no spec is typechecked. The golden spec went on
  passing a bare number to `addonQuote` after its signature changed to an object, and only failed
  at run time with `NaN`. Worth a pass of its own; not fixed here.
  **Half of this was wrong and was corrected on 2026-12-20 by checking rather than reasoning.**
  `test/` is excluded from `tsconfig.json` and is covered by `tsconfig.tools.json`, which
  `pnpm typecheck` runs — proved by putting `const deliberatelyWrong: number = "a string"` in
  `test/setup/test-app.ts` and watching `typecheck` report it. `apps/api`'s specs under `src/`
  are checked too. What was genuinely unchecked was **every spec in `@tourpass/shared`**, whose
  `tsconfig.json` excluded `src/**/*.spec.ts` while its own comment claimed they were "typechecked
  but never shipped"; `TP-92` added `packages/shared/tsconfig.spec.json` and watched a deliberate
  error fail it. So the golden spec's `NaN` had another cause, and this bullet should have been
  one sentence of evidence rather than three of inference.
- **`locked` did not mean what the contract said it meant.** The description claimed the add-on is
  "part of the trip… what the price already includes", and the code charges it — correctly, since
  `ProgrammeAddon.locked` only says a traveller cannot remove it. **The prototype has two flags
  where the schema has one**: `it.on` for an item the trip includes and `it.lock` for one that
  cannot be changed. The wording is corrected rather than the pricing, and an add-on that should
  cost nothing needs a price of 0 until there is a column for "included".
- **Asking for the same extra twice charged for it twice**, and gave the summary two rows with one
  React key. `addonPicksFrom` now keeps the first mention of a code and caps the list at 40.
- **A reply to a stale question could overwrite the price.** `requote` fired one unsequenced fetch
  per change and `setQuote` wrote whichever landed last, so ticking two add-ons quickly could
  leave the price for one of them under both ticks, with nothing marking it stale. A request
  counter now drops any reply that has been overtaken.
- `#45`'s own rank exception **listed three of the five issues it moved** while its reason named
  all five, so a rerun reading the list would have put the Paymob gateway and its webhook back
  behind the pay story — the one thing the entry exists to prevent. It now carries the full
  `order` and the anchor to replay it from.

**`TP-41` book a trip (2026-12-18) — the write, and the end of the road the website stopped at**

`UC-B01`. `POST /api/v1/website/bookings`: the seats are locked and taken, the customer is found
or created, the quote is recomputed and **snapshotted**, and the booking is written **`held`**.
All four steps of `/book/<slug>` now exist. **1,010 api tests, 84 integration tests.**

- **The order inside the transaction is the point.** Seats first, so a booking row never exists
  for seats somebody else got. `TP-99`'s lock is what decides a race, and this is the first thing
  that calls it: two bookings for the last three seats of four, and one gets `DEPARTURE_FULL`
  while the coach ends up full rather than oversold.
- **It is never created `confirmed`.** `D31 §2` says a held booking becomes confirmed only
  through a payment event, so `TP-45` and `TP-101` are what move it on. The page says **"Your
  seats are held"**, not the prototype's "Booking confirmed" — the prototype can say that because
  it takes the money on the step before, which we do not yet, and saying it here would be the one
  lie a booking page must not tell.
- **The reference keeps the prototype's shape and drops its arithmetic.** `TP-EG11-3201` is in the
  seed and in the issue, so the shape is ported; `3200 + db.bookings.length` is not. It tells
  anybody who books how many bookings TourPass has ever taken, and gives two simultaneous bookings
  the same reference. The number is random, the unique index is the authority, and
  `REFS_PER_PROGRAMME` records that four digits is only 9,000 per programme.
- **Idempotency is built, because criterion 2 cannot be met without it.** `platform/idempotency/`
  inserts the key row **before** the work runs, so the primary key is the lock and a second
  request cannot start. Three answers to a repeat: the stored response, `409` while the first is
  still running, and `422` for the same key with a different body. `TP-93` is the task that makes
  it a decorator over every unsafe route and adds the expiry job. *(`TP-93`, 2026-12-19, built the
  decorator and made the TTL real; the expiry **job** landed with `TP-92` on 2026-12-20.)*
- **No password is asked for.** `D38` puts that at the end of booking and `TP-424` built it, so a
  visitor who has never booked gets a customer row with `passwordHash = '!'` — exactly what the
  seed writes for all 25 of its customers, and nothing argon2 produces can match it.
- **Watched failing.** Disabling the idempotency key turned 3 integration tests red; skipping
  `takeSeats` turned 4 red. Both restored, both green.
- **Running it found the one real defect, and it was in the half nothing covered.** Booking
  `abusimbel` with an add-on wrote no `BookingAddon` row — because `abusimbel` sells no add-ons at
  all, so the pick was correctly ignored and the run proved nothing. No test booked an extra
  either. The latent bug behind it: a line with no catalogue entry fell back to `addonId: ''`,
  which is not a UUID, so PostgreSQL would have refused the insert and **taken the whole booking
  down after the seats were already locked**. Such a line is dropped now, and two tests cover it.
  Re-run against `luxaswan5`: `TP-LUXA-5231`, balloon ×2 travellers at $120 and guide ×5 days at
  $55 with qty 1, trip $1,380 + extras $515 = **$1,895, deposit $379** — the same figures `TP-43`
  reported, from a different direction.
- Checked: 1,010 api tests (+19), 84 integration tests (+22), 45 website tests, `depcruise` clean
  (218 modules, 641 dependencies), `typecheck` 5/5, `format:check` clean, `next build` passes.
- **What is still open on the issue:** criterion 1's *"confirmed after the payment webhook"* is
  `TP-45` and `TP-101`, and criterion 4's *release* of an expired hold is `UC-J01`, a job. Setting
  `heldUntil` is done; emptying it is not. Both are said on the issue rather than counted as met.
  *(Both are closed now: `TP-45` and `TP-101` landed the same day, and `TP-76` emptied `heldUntil`
  on 2026-12-21.)*

**Two things about the development database, both worth knowing**

- **`seats_sold` across all departures is 12, not 17, and nothing is wrong.** The seed links a
  booking to its departure only when `startDate >= today`, so the total drops as the calendar
  moves past a seeded booking's date. A measurement of it is a measurement of the day it was
  taken.
- **A booking made by hand against the running API broke a test**, because `Customer.phone` is
  unique and the suite cleared customers by email only. The fixture's number is unique per run
  now. Clean up a demo booking with `pnpm db:seed` rather than by hand: it is deterministic, and
  guessing which rows to restore is how `seats_sold` ended up looking wrong above.

**`TP-100` Paymob behind the port (2026-12-18), and what is honestly unverified in it**

`D28`'s four parts: the `PaymentGateway` port, a scriptable `FakeGateway`, a `PaymobGateway`,
and the environment switch with the rule that the fake **must never be selectable in
production**. 52 tests in `modules/payments`, 8 more on the switch.

- **The port carries no Paymob vocabulary** — no intention, no integration id, no client secret.
  The day Paymob renames something, the change stops at the adapter. `verifyAndParse` takes the
  raw request rather than a parsed body, because a signature is over bytes and anything that
  re-serialises JSON before checking it has already changed what was signed.
- **`FakeGateway` does the four things `D28` names in the words it names them**: succeed, fail,
  time out, and send the same webhook twice. The fourth matters most — `TP-101` must ignore a
  repeat, and it can only prove that if the repeat is genuinely identical. Each of the four has
  a test, because a fake whose own behaviour is untested is a fake nobody should test against.
- **The production guard is the rule with money attached**, and it is in `env.schema.ts` where
  it can stop the process. `PAYMENT_GATEWAY=fake` with `NODE_ENV=production` refuses to start —
  including the dangerous case where nobody set the variable at all, since `fake` is the
  default. Watched failing: disabling the guard turned 2 tests red, disabling the signature
  check turned 2 more.

**The honest part, and it is the point of this entry.** `PaymobGateway` is written from
Paymob's **own Postman collection** and their Create Intention page (read 2026-12-18) —
`POST https://accept.paymob.com/v1/intention/`, `Authorization: Token <key>`, amount in cents,
`billing_data` with `phone_number` required, `special_reference` coming back as
`order.merchant_order_id`. **Nothing in it has been run against Paymob**, because `D27` has
produced no company, so `D18` has produced no merchant account, so there are not even sandbox
credentials. An adapter written from a published contract and checked against nothing is a
different thing from a working integration.

Three gaps are written down rather than filled in:

| | |
|---|---|
| **The HMAC field order** | **Not published by Paymob.** Four official pages tried; the one the navigation points at serves the docs overview. The 20 fields, their order, SHA-512 and lower-case hex come from **two independent third-party SDKs that agree exactly** — `SENESO/Paymob.Net` and `some-of-cs/some-paymob`. Agreement between two readers of the same unreachable spec is consistency, **not confirmation**. The first real sandbox callback settles it. |
| **Where the signature arrives** | Paymob's one sentence says "query parameter"; one of the two SDKs reads it from the body. **Both are accepted and both are verified** — refusing a real callback over that disagreement is the costlier mistake. |
| **Refund, void, transaction inquiry** | **Not built.** Their pages were not reachable. An invented refund endpoint is worse than none, because it would look finished. *(Corrected on 2026-12-21 by `TP-76`: all three are in Paymob's **own** Postman repository, which this adapter was already written from. The inquiry is now built; refunds and voids still are not, because nothing asks for one — not because they cannot be found.)* |

A missing field is reported in the refusal (`missingFields`), because a callback that will not
verify is the first thing to look at when `D27` finally clears and a real one arrives.

- Checked: **1,057 api tests (+47)**, 84 integration tests, `depcruise` clean (227 modules, 670
  dependencies), `typecheck` 5/5, `format:check` clean.
- **Nothing calls the port yet** — `TP-45` creates the intent and `TP-101` handles the webhook.
  `backend/.env.example` documents all five variables.

**`TP-101` the payment webhook (2026-12-18), and a race test that passed a broken version twice**

`/api/v1/webhooks/paymob` — the **third portal**, and the only one with no human on the other
end. Its three requirements are an order, not a list: the signature is verified, then the event
is stored, then it acts.

- **Signed, not authenticated.** Anyone on the internet can POST here and the HMAC is the only
  thing separating a real callback from a forged one. Nothing is written until it passes — a
  forged callback must leave no trace, or `payment_events` becomes a table anybody can write to.
- **`rawBody` is now on, and in one place.** A signature is over the bytes the provider sent, and
  Nest hands a controller the parsed object; re-serialising it gives a string equal to a reader
  and different to a digest. `NEST_APP_OPTIONS` lives in `app.setup.ts` so `main.ts` and the
  integration harness cannot drift — the same reason `configureHttp` is a function (`TP-319`).
- **The repeat is caught by the unique index, not by a query.** `PaymentEvent.providerEventId` is
  unique and the insert is what detects a duplicate. The endpoint answers **200** either way:
  anything else and the provider retries for ever, and from Paymob's side the second delivery
  *was* handled — by the first.
- **A declined payment does not move the booking back to `held`.** `D31 §2`, read out of the
  seed: all four bookings with a failed payment sit in `pending_payment` with their hold already
  lapsed. A retry is a new `Payment` row. And a provider reporting success *after* reporting
  failure is refused by name — `PAYMENT_STATE_INVALID`, from `TP-370`'s state machine.
- **A confirmed booking has its `heldUntil` cleared**, or `UC-J01` would release the seats of a
  booking somebody has paid for.

**The finding, and it is the same one `TP-99` made:** the concurrency test passed a broken
version **twice** before it was worth anything.

| What was tried | Against query-then-insert |
|---|---|
| Two HTTP requests at once | **passed** |
| Six HTTP requests × 8 rounds | **passed** |
| Six calls to the command at once | **failed**, every run |

Two reasons, both worth knowing. HTTP requests to one Node process **do not overlap** the way a
test intends: each transaction commits before the next one looks, so the window never opens.
And the first "break" was not a break at all — a query *added in front of* insert-and-catch is
still correct, because the catch is still there. A break has to remove the thing being tested.

- Checked: 1,057 api tests, **94 integration tests (+10)**, `depcruise` clean (231 modules, 689
  dependencies), `typecheck` 5/5, `format:check` clean.
- **`TP-45` is what creates the `Payment` row this consumes.** Until it lands, the tests build
  one directly, which is why they can exist at all.

**`TP-45` pay the deposit (2026-12-18) — and `TP-41`'s first criterion is closed**

`POST /bookings/:ref/payments` and `GET` the same path, plus the pay step and the return page.
A booking now goes **held → pending_payment → confirmed**, end to end, with the confirmation
coming only from a signed webhook. **107 integration tests.**

- **The body says `deposit` or `full` and nothing else.** What that comes to is read from the
  booking's `policySnapshot` — the percentage as it was *agreed*, not as the programme reads
  today, which is what `TP-41` snapshotted it for. A request carrying a figure changes nothing,
  and a test sends one to prove it (`D7`).
- **The deposit is offered once.** A second one is not a smaller payment, it is a
  misunderstanding that would leave a booking permanently short of its own total; after it, the
  rest is the **balance** — the same money, a different line on an accountant's report.
- **`notificationUrl` is built from configuration, never from the request.** A caller who could
  choose it is a caller who can point our payment callbacks at their own server. `PUBLIC_API_URL`
  and `PUBLIC_WEBSITE_URL` are new for exactly this, and cannot be derived from a request:
  the callback URL is sent to the provider *before* any request from it exists.
- **The return page believes nothing it was sent with.** Paymob redirects the browser back with
  the result in the query string and their own documentation says *"Don't use the transaction
  response callback to update your order status"* — anybody can open that URL with
  `?success=true`. The page reads only the reference and **polls the API** for what the webhook
  made true, then after fifteen seconds says where the answer will be instead of spinning. The
  redirect usually beats the callback, so "still pending" is the normal first answer and not a
  failure.
- **A retry is a new `Payment` row.** `failed` is final (`TP-370`) and a declined card does not
  un-ask for the money, so the history of what was tried survives.
- **Watched failing:** letting the deposit be taken twice turned 1 unit test and 1 integration
  test red.
- **Seen running** on the Docker stack: `TP-ABUS-9178` booked, deposit started at $19 of $95,
  `pending_payment` → webhook → **`confirmed`, `deposit_paid`, $76 outstanding**; the same
  webhook again answered 200 and changed nothing.
- **Not built, and said on the issue:** criterion 2's *"an invoice is issued"*. `D31 §3` made
  that `TP-371` — an invoicing module with a submission port and a locked counter row, because
  `D11` may require every sales invoice to go to the ETA portal. Half an invoice now would be
  the rewrite that decision exists to avoid.

**A check of mine that was not a check.** Several times I ran `npx tsc … | grep -E "error TS"`
and read silence as success. **tsc colours its output**, so the bytes are
`…[91merror[0m[90m TS2339…` and that pattern never matches. It surfaced when
`config.service.ts` read two environment variables the schema did not define and the grep said
nothing; `pnpm typecheck` then reported 2 errors at once. **Use `pnpm typecheck`** — it goes by
exit code — and never a grep for a word a tool may colour.

**`TP-272` the sign-in screen (2026-12-19) — the repository's first interface behind a password**

`D44`, built as the minimum shell it names: a router, the sign-in route, one protected page and
sign-out. **`frontend/apps/dashboards` went from an `app.tsx` with one paragraph of text to a
working portal** — and `@tourpass/ui` from the tokens of `TP-426` to its first three components.
**145 frontend tests (+85), 60 of them in this app, which had 6.**

- **Designed, not ported, and that is `D44`'s whole subject.** The prototype has no sign-in
  screen: `tp-shell.js` routes `#/app` straight to the dashboard with no gate, `docs/SCREENS.md`
  lists fourteen client views and none of them is a sign-in, and `app-strings.js` has password
  copy only for *changing* one in the profile. The copy and the layout are ours.
- **The guard is a loader, not a component.** `requireSession` asks `GET /auth/me` before
  anything is drawn, so a signed-out visitor never sees a flash of the page they are not allowed,
  and the redirect is a value a test reads rather than a tree it renders — which is the reason
  `D29` chose `react-router`'s declarative form in the first place. `structure.txt` planned
  `require-session.tsx`; **a route with children and no `Component` already renders its
  `<Outlet/>`**, so the component would have been three lines doing what the router does by
  default, and the file is `.ts`.
- **`TP-48`'s first acceptance criterion is met and it is a pure function.** `return-to.ts`:
  `signInPathFor` remembers `pathname + search`, `returnTo` reads it back. **It accepts a path on
  this site and nothing else** — an absolute URL, a protocol-relative `//host`, a backslash host
  or a `javascript:` all fall back to the dashboard. A sign-in form that redirects wherever its
  query string points is an open redirect, which is the most convincing phishing link there is:
  the address bar shows the real `app.tourpass.com/sign-in`, the form is genuine, and the visitor
  lands on somebody else's copy of it afterwards. Watched failing: dropping the same-site check
  turned 6 tests red.
- **The catch-all is inside the guard.** This portal is private end to end, so an unknown address
  is only ever answered to somebody signed in — whether a path exists here is not something to
  tell an anonymous visitor — and the remembered destination therefore works for *every* address
  from the day `TP-49` adds one, with no route list to keep in step.
- **English and Arabic, with `lang` and `dir` on `<html>`.** Not on a wrapper: `dir` has to be
  above everything for the page to mirror, a portal included. `language.ts` holds which languages
  there are and which way each runs, because **four of the prototype's 27 are RTL** and
  `=== 'ar'` written at each site is the version that breaks on the fifth. The switch names each
  language **in itself**, so somebody can find their own on a page they cannot read.
- **Seen running, against the real API.** `GET /auth/me` with no cookie → 401; the wrong password
  → 401 `SIGN_IN_INVALID`; the right one → 200 with a `tp_customer` cookie; `/auth/me` with it →
  200; sign out → 204; `/auth/me` after → 401. And the page itself was rendered in both languages
  and the markup read: label bound to input by `htmlFor`/`id`, `aria-describedby` pointing at each
  hint, `type="email"`/`type="password"`, `dir="ltr"` on the address inside an RTL page, no
  translation key printed anywhere, and no forgotten-password link — which `D44` holds back until
  `TP-425` can send one. *(`TP-425` landed on 2026-12-24, so the link is there now and the test
  that asserted its absence asserts its presence.)*
- **`D34` holds, measured on the built bundles.** The client bundle carries both languages of its
  own copy (498 KB); the agent and admin bundles carry **none of it** (214 KB each).
- Checked: frontend 145 tests, `typecheck` 5/5, `lint` clean, `format:check` clean, all three
  `vite build`s and `next build` passing.

**`TP-272` found four things, two of them in work that had been green for a year**

- **No generated API function had ever been called, and the first one would not have worked.**
  orval's fetch client types every call as `{ data, status, headers }` with each failure status
  unioned in; `apiFetch` returns the **parsed body** and throws an `ApiError` on anything but 2xx.
  Both were true since `TP-96` and nothing noticed, because the website fetches with a base URL of
  its own and `configureApi` had no callers — `CLAUDE.md` has recorded that fact since 2026-12-14
  without anyone drawing this conclusion from it. The compiler could not help: `apiFetch<T>` is
  generic, so it was *told* the wrapper was what came back. Fixed at the source —
  `includeHttpResponseReturnType: false`, `forceSuccessResponse: true` — so the generated type is
  `Promise<Customer>`, which is what the function actually resolves to.
- **The generated client exported its endpoints and neither its models nor its zod schemas.**
  `endpoints.ts` imports both and re-exports neither, and nothing else was in the package's
  `exports`, so the sign-in form could name neither the type it collects (`SignIn`) nor the schema
  `D44` asks it to validate against. Eight entry points added, and `ensure-portal-entry.mjs` keeps
  three files per portal rather than one — watched working by deleting the agent portal's two and
  running it.
- **A `*.module.css` declaration makes any path type-check, and `@tourpass/ui` has no build to
  catch it.** `TP-440` lost five stylesheets to exactly this with `next build` as the only thing
  that found it; this package has nothing of the kind. So the declaration arrived with a guard
  beside it: `stylesheets.spec.ts` reads each component as text and asserts the stylesheet it
  imports exists and that every class it reaches for is declared inside it. Watched failing both
  ways — a renamed import failed 2 tests, a renamed class failed 1, and `tsc` was green for both.
- **A `var(--tp-…)` that does not exist fails silently too**, and it did: the sign-in card's title
  was written with `--tp-text-2xl` while the scale stops at `--tp-text-xl`, so the browser would
  have dropped the declaration and inherited a size that looked almost right. `styles.spec.ts`
  now asserts every token this app reads is one `@tourpass/ui` declares. Watched failing.

**And three smaller ones, each the same lesson this file keeps writing down**

- **A `describe.each` body runs while vitest is collecting, which is before `beforeAll`.** The
  first version of the page spec rendered outside its tests and failed on an i18next that had not
  been initialised yet.
- **React 19 emits `autoComplete="email"` verbatim in static markup** while it lowercases
  `autoFocus`. The assertion was wrong, not the page: HTML attribute names are case-insensitive,
  so a browser reads both the same. Checked against `react-dom` 19.3.1 directly rather than
  assumed.
- **`packages/ui`'s `tsconfig.spec.json` did not include the ambient declaration**, so
  `tsc -p tsconfig.json` passed and `tsc -p tsconfig.spec.json` failed on the same files: a spec
  reaches a component through `index.ts`, and **an ambient declaration is only in a program if a
  path matches it, never by being imported**. `apps/dashboards` gained the same two-config split,
  which is also what keeps Node's types out of the app and in the spec that reads files.


**`TP-93` idempotency keys and rate limiting (2026-12-19) — the last thing `TP-48` was waiting for**

`D19`, built as it is written: **five failures in fifteen minutes, per address and per IP**, cleared
the moment a sign-in succeeds, `429` with `Retry-After`. Plus the half of idempotency `TP-41` had
left in a controller. **1,095 api tests, 96 integration tests.** `TP-48`'s third acceptance
criterion is met at last, and its `it.todo` is gone.

- **The per-address count is a table, and that is the whole ruling.** `sign_in_attempts` is owned by
  `modules/customers`, because a counter in the process's memory is right with one instance and
  **silently wrong with two** — the exact failure `D19` was opened to prevent. The address is stored
  as a **SHA-256 hash, never in plaintext**: a public sign-in form collects the addresses of people
  who have no account here, and a table of them would be a list of who tried (Law 151 of 2020).
  There is no IP column, because nothing reads one.
- **The count is identical for an address with an account and one without**, which is what keeps
  `TP-48`'s "one refusal for every reason" true. A 429 that only ever arrived for real customers
  would answer the question the 401 refuses to.
- **`Retry-After` is set by `ProblemDetailsFilter`, from `details.retryAfterSeconds`.** Not by the
  controller: every future limit — OTP, booking, contact, each on its own issue (`D19`) — then gets
  the header without anyone remembering to add it.
- **The per-IP layer is `@nestjs/throttler`, installed six weeks after `D29` named it, and it is not
  global.** `RateLimitModule` is imported by the portal that uses it, so a limit shows in the file
  that has it. In production this layer is Cloudflare's, at the edge, where a flood never reaches
  the server at all; in-process counting is accepted here *because* the real answer is the edge.
- **`@Idempotent('scope')` replaces twenty lines in `bookings.controller.ts`.** `TP-41` wrote the
  service and called it by hand from the one controller that needed it — the task's own words are
  "makes it a decorator over every unsafe route", and this is that. The `Idempotency-Key` header,
  its rule and its three failure answers are documented once and appear in the contract for every
  route that asks.
- **The TTL was a comment, not a behaviour.** `expiresAt` was written and never read, so an expired
  key was indistinguishable from a live one — and a first draft of this fix said an expired row
  "lets the caller retry and insert cleanly", which is false: the row is still there and the insert
  fails again. `once()` now deletes a spent key for that scope before it inserts. **The sweep that
  keeps the table from growing is `TP-92`**, which landed on 2026-12-20: `expire-idempotency-keys`,
  hourly.
- **Watched failing, all three.** Removing the per-address guard turned **6 integration tests** red;
  removing `@UseGuards(IpRateLimitGuard)` turned **2** red; removing `@Idempotent` turned **14** of
  the booking suite red. All three restored, all green.
- Checked: 1,095 api tests (+10 over the suite that landed with `TP-272`), 14 shared, **96
  integration tests**, `depcruise` clean (238 modules, 708 dependencies), `typecheck` 5/5 both
  sides, `lint` and `format:check` clean, 145 frontend tests, and the contract regenerated so
  `client.json` carries the 429 and its `Retry-After` header.

**`TP-93` raised one thing for the founder rather than deciding it (`D19` open item 1)**

Five per *IP* is the same number as five per *address*, and per IP it means **one person's five
typos locks out everyone behind that address for fifteen minutes** — an office, a hotel, a
university, any carrier-grade NAT. TourPass sells to travellers, who are on hotel Wi-Fi more often
than not. It is built at five, exactly as `D19` says, and made configurable
(`RATE_LIMIT_IP_MAX`, `RATE_LIMIT_IP_WINDOW_MINUTES`) rather than quietly raised, because the
number is a decision. Nothing is blocked: the per-address table is the layer that defends an
account, and Cloudflare does not exist until there is a server.

**And a guard written for those two variables found a defect nobody had looked for (2026-12-19)**

`env.schema.spec.ts` now asserts that **a blank line in `backend/.env.example` means the same as no
line at all** — nothing is listed in it, both cases are read off the schema. It failed on four
variables the moment it was written, and two of them predate this task:

| | |
|---|---|
| `RATE_LIMIT_IP_MAX=`, `RATE_LIMIT_IP_WINDOW_MINUTES=` | mine: `z.coerce.number()` makes `''` into `0`, which fails `.min(1)` |
| `LOG_LEVEL=` | on `main` since `TP-91`: `''` is not in the enum, so **a fresh clone that copied `.env.example` as `INFRASTRUCTURE.md` instructs got an API that refused to start** |
| `SENTRY_DSN=` | on `main` since `TP-94`: `.url()` refuses `''`. Worse than the example file — **`compose.prod.yml` renders `SENTRY_DSN: ""` for the api and the worker alike**, confirmed with `docker compose config`, so a staging or production deploy with no Sentry account would have refused to start and `deploy.sh` would have rolled it back |

Fixed in one place: `readEnv` drops a variable whose value is the empty string, so a blank is an
absence. Every source these values come from renders "unset" as `''` — `KEY=` in a dotenv file,
`${KEY:-}` in compose, an unset secret in a GitHub Actions `env:` block — so treating a blank as a
*value* was the fault, not the four files that tripped over it. A required variable is unaffected:
blank or absent, it is still missing, and the message says so either way.

**`TP-92` the event bus and the jobs (2026-12-20) — the last task of Sprint 1, and the first
thing in this repository that runs on its own**

pg-boss, behind a `@Job` decorator and an `EventBus` that cannot publish outside a transaction,
plus the three sweeps that were written down as missing: `expire-sessions` (`D13`),
`expire-idempotency-keys` (`TP-93`) and `expire-sign-in-attempts` (`D19`). `src/worker.ts` and
`src/worker.module.ts` were placeholders that said "wired in TP-92"; they are the worker now.
**1,158 api tests, 125 integration tests.** The four rulings it needed are `D46`.

- **The queue has its own schema and the deploy step installs it.** `JOBS_SCHEMA`, default
  `pgboss`, never `public`. Installing it is DDL and `D16` gives the app's user no schema rights,
  so the API and the worker run with `migrate: false` and **refuse to start until the step has
  run** — which is the intended way to find out a deploy skipped it. `pnpm db:deploy` is now both
  halves (`prisma migrate deploy` then `scripts/deploy-queues.mts`), so CI, the migrate container
  and `deploy.sh` all got it with no change to any of them.
- **`compose.dev.yml` gained a one-shot `migrate` service** that the API and the worker wait for
  (`service_completed_successfully`). Without it the first `docker compose up` on a new machine
  starts an API that exits, and the fix would be a line in the README somebody has to read.
- **A claim I made in three comments was wrong, and checking it is why it is not in the code.**
  "Creating a queue is DDL — pg-boss runs `CREATE TABLE … PARTITION OF`" is what the first draft
  said. Reading pg-boss's own `plans.js` shows `create_queue` is an `INSERT … ON CONFLICT DO
  NOTHING`, and the partition DDL only for a queue asked for with `partition: true`, which none
  of ours is. The decision does not change — the schema install really is DDL, and the list
  belongs beside it — but the reason did, and `D46` records both.
- **`JobRunner` refuses to start on a `@Job` for a queue `queues.ts` does not declare.** A
  misspelled queue name is otherwise a subscription pg-boss answers with an error nobody reads
  and a sweep quietly undone for a month.
- **Only the worker consumes, and the split is one import.** `JobsModule` enqueues;
  `JobConsumerModule` provides `JobRunner` and `WorkerModule` alone imports it. The API holds the
  same decorated methods — they arrive with the modules that own their tables — and subscribes to
  none. `worker.module.spec.ts` asserts **every sweep `queues.ts` declares has a handler in that
  graph**: a queue with nothing handling it is a table nobody empties, and it is silent.
- **The cron is UTC, checked rather than assumed.** pg-boss parses a schedule with
  `{ tz: timezone || 'UTC' }` in `timekeeper.js`, so `D12` holds with no `tz` passed anywhere.
- **Watched failing, six times.** Unwiring the sign-in sweep failed 2 unit tests; disabling the
  undeclared-queue refusal failed 1; publishing outside the transaction failed 1 integration
  test; unwiring the idempotency sweep failed 1; dropping `deadLetter` from `QUEUE_DEFAULTS`
  failed 1; putting the log context back in the stack slot failed 1. All six restored, all green.
- **Nothing publishes an event yet** — `TP-41` and `TP-101` are where `BookingHeld`,
  `BookingConfirmed` and `PaymentSucceeded` come from — so the three event queues exist and are
  empty, and that is on the issue. `UC-J01`, the job that releases an expired hold, is `TP-76`
  and not this task. *(`TP-76` landed on 2026-12-21 and publishes `BookingCancelled`, the fourth
  queue and the first event anything sends.)*
- Checked: 1,158 api tests (+38), **18 shared (+4)**, **125 integration tests (+6)**, `depcruise`
  clean (270 modules, 846 dependencies), `typecheck` 5/5, `lint` (now over `src`, `test` and
  `scripts`) and `format:check` clean, `docker compose config` valid for both files, `shellcheck`
  clean.

**`TP-92` found three things, and two of them only by running it**

- **`@tourpass/shared` had never had a spec typechecked, and the guard it broke was mine.** A
  compile-time check that every `DomainEventName` is listed in `DOMAIN_EVENT_NAMES` was written,
  then broken on purpose — and `pnpm typecheck` stayed green. `packages/shared/tsconfig.json`
  excluded `src/**/*.spec.ts` while its own comment said the specs were "typechecked but never
  shipped". `tsconfig.spec.json` added, the break re-applied, `TS2322` reported, restored. (This
  also corrects a bullet from the `#45`/`#46` review that said `apps/api`'s `test/` is not
  typechecked: it is, by `tsconfig.tools.json`, proved by planting an error in it.)
- **The dev migrate container failed on the first `docker compose up`**, with
  `Cannot find module …/@tourpass/shared/dist/index.js`. `deploy-queues.mts` reads the queue list
  from `queues.ts`, which reads the event names from that package, and the `dev` image never runs
  a build — `pnpm dev` does not hit it because turbo builds the dependency first, and this command
  does not go through turbo. No test would have found it.
- **A log line put the context in the stack field, and only a running worker showed it.**
  `PinoLogger.error` is Nest's `(message, stack, context)` while `log` is `(message, context)`,
  so `logger.error(msg, 'JobRunner')` logged `stack: "JobRunner"`. Both of this task's `error`
  calls had it, and `pg-boss.service.ts` was throwing away a real stack as well. The spec now
  asserts the **position**, and was watched failing with the bug put back.
- **Seen running, on the Docker stack.** The worker logs
  `Running 3 job handlers: expire-sessions, expire-idempotency-keys, expire-sign-in-attempts`;
  one planted expired key, one week-old sign-in attempt and one expired session were deleted by
  their own sweeps (`Deleted 1 … / Deleted 65 expired sign-in attempts`, the 65 left behind by the
  integration suite); and a job put on the dead-letter queue was logged at `error` level with
  `context: "JobRunner"`. The hourly cron fired on its own at 21:40 UTC without being asked.
- **`nest start --watch` did not pick up a source edit across the Windows bind mount** — no "File
  change detected" line, and the old code went on answering. `docker compose restart worker` is
  what applied it. Worth knowing before concluding that a fix did not work.
- **And running it then broke the test it had just proved.** The dead-letter test subscribed to
  the product's own `dead-letter` queue — so once a worker was running in `docker compose`,
  `JobRunner` was subscribed to it too and the two consumers raced for the job. The file passed
  alone and failed in the full suite, about half the time. It has **its own** dead-letter queue
  now (`tp92-dead-letter-proof`), which nothing else consumes; three consecutive full runs with
  the worker up, 125 each. **An integration test that consumes a production queue is testing what
  happens to be running**, the same lesson as "an integration test may not read a seeded row".
- **`test/` and `scripts/` were never linted, and `lint` now covers them.** `pnpm lint` was
  `eslint src` only; widening it found one real error immediately — an unused `reply` in
  `book-a-trip.int-spec.ts`. `scripts/**/*.mts` joins `src/seed/**` in the `no-console` exception,
  because a deploy step that creates queues says what it did and a CI log is the only place
  anybody reads it.

**`TP-76` expire unpaid holds (2026-12-21) — `TP-41`'s fourth criterion, and the first thing that
cancels a booking on its own**

`UC-J01`. Every five minutes the worker finds the holds past `heldUntil`, **asks the provider about
each one first**, and only then gives the seats back and cancels. **1,189 api tests, 136 integration
tests.** The four rulings are `D47`.

- **The order is the criterion.** *"…then Paymob is checked first."* `ReconcilePaymentCommand` asks,
  `ExpireHoldCommand` releases, and the job calls them in that order — because a **missed webhook**
  is not rare and the booking it happened to is the one booking whose seats must never be taken
  back.
- **Three answers, not two.** `findPayment` is new on the port and returns a record, `null` for a
  reference the provider has nothing against, or **throws** when the question could not be answered.
  An unreachable provider therefore **blocks** the cancellation rather than causing one, and the next
  run tries again. A late hold costs a seat; a cancelled paid booking costs a customer.
- **`pending_payment` is on the list as well as `held`, and that is the half a careless version
  misses.** Nothing extends `heldUntil` — `CreatePaymentIntentCommand` leaves it exactly where
  `CreateBookingCommand` put it — so a traveller who reaches the checkout and stops there holds
  seats just as surely as one who never gets that far. The seed says the same: its bookings with a
  failed payment sit in `pending_payment` with their hold already lapsed.
- **An inquiry and a callback are the same event.** Both paths now go through one
  `ApplyPaymentEventCommand` and both put the **provider's own transaction id** in
  `providerEventId`, so whichever arrives second collides on `payment_events.provider_event_id` and
  is ignored. Watched failing by giving the fake a different id: the late webhook then answered
  **409** (`assertPaymentMove` refusing `succeeded → succeeded`), which is Paymob retrying for ever.
  The inquiry's event row carries `signature_valid = false`, honestly — we asked, so there was no
  signature — and it is the only thing in the database that says why a booking is confirmed with no
  webhook behind it.
- **Paymob's transaction inquiry exists in their own repository and `TP-100` said it did not.**
  `Transaction Inquiry API.postman_collection.json` in `PaymobAccept/API-Postman-Collections` gives
  `POST /api/ecommerce/orders/transaction_inquiry` with `{"merchant_order_id": …}` — read
  2026-12-21 — and **the refunds and voids that entry also called unreachable are in the same
  repository** with `Authorization: Token <secret key>`. They are still not built, because nothing
  asks for one. What is *not* settled is written in the adapter: the inquiry request in their
  collection carries **no Authorization header at all**, and its response shape is published
  nowhere reachable.
- **The job lives in `payments`, not `booking`.** `PaymentsModule` already imports `BookingModule`
  and `depcruise` refuses a cycle; an event cannot serve, because the job needs the answer before it
  decides. So the orchestration sits in the only module allowed to see both halves — 277 modules and
  886 dependencies, still no violation.
- **Watched failing, four times.** Never asking the provider → 5 integration tests red; folding
  "could not ask" into "unpaid" → 1 red; dropping `pending_payment` from `HOLDABLE_STATUSES` → 3
  unit and 5 integration tests red; giving the inquiry a different event id → 1 unit and 1
  integration test red. All restored, all green.
- **Seen running on the Docker stack.** The worker logs `Running 4 job handlers: … expire-holds`;
  booking `TP-GIFT-2852` (two adults, `giftun`, 28 Dec) was made through the real API, its hold was
  put a minute into the past, and **the cron fired on its own at 17:25:00 UTC**:
  `Holds past their time: 1 — released 1, confirmed 0 …`. Afterwards the booking is `cancelled`
  with `heldUntil` null, the departure went `seatsSold 2 → 0`, and `event.BookingCancelled` is on
  the queue carrying `seats: 2, reason: hold_expired`.
- **The email is not built and the criterion says so.** Nothing in this product can send one:
  `D15` chose Resend and `TP-53` is unbuilt, and there is no notifications module or table. The job
  publishes `BookingCancelled` inside the transaction instead — the event the sequence diagram has
  always had the mailer and the waitlist (`UC-J03`) reading — and that is written on the issue
  rather than counted as met. It is also **the first event anything in this repository publishes**;
  `TP-92` built the bus and deliberately published nothing.

**`TP-76` found two things, and one of them is in this file**

- **`CLAUDE.md` described the opposite of what the code did.** `TP-42`'s note here reads *"A child
  takes a seat even when nothing is charged for them … `seatsFor()` counts adults + children"*, and
  `CreateBookingCommand` took `quote.pax` seats, which is `adults + payingChildren(…)` — zero
  children on a programme with no child rule (`D43`). So an unpriced child took **no** seat at
  booking, while `GET /departures` counted them for `fitsGroup`: the availability check and the
  booking disagreed about the size of a family. Raised as `TP-453` on 2026-12-21 and **fixed the
  same day** (`D48` — a child takes a seat); the note is true now.
  **One sentence of this was wrong, and it was mine.** It said "there is **no `seatsFor` anywhere
  in the repository**". There is: `frontend/apps/website/src/features/booking/group.ts` has
  exported one since `TP-42`, with a comment stating this exact rule — *"an unpaid child still
  sits somewhere"*. I had grepped the backend only, and the conclusion I drew from it was the
  wrong way round: **the website was right all along and the API was the end that was wrong.**
  Two copies of a rule are one copy and one bug, and the way to find the other copy is to search
  both workspaces, which this repository's own structure makes easy and I did not do.
- **The seed holds exactly one booking with a hold, and it lapsed in October 2026.** `seed.mts`
  writes `heldUntil` only for `held === true`, which is one row of the prototype's 73. So any
  environment running the worker cancels that booking within five minutes of seeding and frees its
  seat. Correct behaviour on stale demo data rather than a defect — the seed is a copy of the
  prototype's database, not a fresher version of it — and `pnpm db:seed` puts it back. Worth
  knowing before reading a `seats_sold` total or that booking's status as evidence of anything.

**`TP-453` a child takes a seat (2026-12-21) — the decision, and the two paths made to agree**

`D48`, decided by the founder: **an unpriced child takes a seat.** It answers the half of `D43`
ruling 3 that was left open, and only that half — **the price is untouched** and all 242 golden
rows pass unchanged, because `D17` makes that file the reference. **1,198 api tests, 147
integration tests.**

- **The defect was invisible because both halves were internally consistent.** `GET /departures`
  counted adults + children for `fitsGroup`; `POST /bookings` took `quote.pax`, the *charged*
  heads, which is zero children on every programme we have. So the site told a family of four a
  date had room and reserved two seats — the coach counted wrong **in the opposite direction from
  overselling**, which is why nothing ever complained.
- **Two more consequences came from the same mistake.** The booking row stored the quote's counts,
  so it said nobody brought a child while `booking_travellers` listed two of them; and
  `seatsHeldBy` reads that row, so an expired hold gave back **two seats of four** and left two
  sold to nobody for ever. `TP-76` flagged exactly this and could not fix it, because the seats
  that come back must equal the seats that went.
- **`seatsFor` is one rule now**, in `booking/domain/travellers.ts`, and `seatsHeldBy` is that
  function over the booking's own row rather than a copy of the arithmetic. The booking row
  records **the party that travels**; what was charged is still in `priceSnapshot`.
- **The booking endpoint enforces the group limits, which nothing did at all.** `GET /departures`
  has reported `groupProblem` since `TP-42` while `POST /bookings` checked no minimum and no
  maximum, so a party of twenty was told it did not fit and could book anyway — and the frontend
  never decides a limit. `groupLimitsOf` is the one place both read them from. No new error code:
  `VALIDATION_FAILED` with `details.group`, beside the existing `details.party` and `details.lead`.
- **A test in `TP-41` changed answer, and the new answer is the better one.** "Refuses a group the
  coach cannot take" expected `409 DEPARTURE_FULL` and now gets `422 above_maximum`: five
  travellers exceed this programme's maximum on *every* date, and "that date is full" sends them
  to try all the others for nothing — which is the reason `group-size.ts` keeps the two ceilings
  apart. A second case was added for the refusal it used to stand in for: within the maximum, no
  room on the coach, still `DEPARTURE_FULL`.
- **Watched failing, three times, and the fourth is the one that matters.** Taking `quote.pax`
  seats → **4 integration tests** red; storing the charged party → **2** red, *including the hold
  release*, which reported `expected 2 to be +0` — two seats stranded sold to nobody; removing the
  group-limit check → **1** red. All restored, all green. The release case exists because
  `TP-76`'s own suite books adults only and could never have caught it.
- Checked: 1,198 api tests (+9), 18 shared, **147 integration tests (+11)**, `depcruise` clean
  (277 modules, 887 dependencies), `typecheck` 5/5, `lint` and `format:check` clean, contracts
  regenerated and unchanged (the 422 was already declared).

**`TP-98` the pricing rules read themselves (2026-12-21) — and the issue was half built and half
contradicted**

`PricingRule`, one implementation per rule, and `pricingRulesOf` reduced to the list of rules and
the order they are read in. **1,193 api tests, 136 integration, and all 242 golden rows pass
unchanged**, which is the acceptance criterion and the only thing that proves a pricing refactor
changed no price.

- **Two thirds of the issue were already done and the last third contradicted itself.**
  `domain/rules/` has held one file per rule since `TP-36`, every golden quote already passed, and
  `quote.ts` carries a written argument against the thing the issue names: *"Five rules applied in
  a fixed order read as six lines of arithmetic; as a chain of strategies they read as a framework,
  and the order — the only part that is hard to get right — stops being visible anywhere."*
  **`structure.txt` said the same**, independently — *"Plain functions, not a strategy interface"* —
  so two places in the repository agreed and only the issue disagreed. That argument is kept, and
  the reading is written on the issue rather than taken quietly.
- **What was genuinely missing is that the rules did not own themselves.** `pricing-rules.ts` was
  106 lines holding all five rules' defaults, clamps, sort orders and the "a day trip has no night"
  exclusion, so each rule's file described behaviour it did not contain — `group-tier.ts` said
  *"`pricingRulesOf` sorts them by head count"* — and **`DEFAULT_CHILD_PCT` was declared twice**,
  exported from `child.ts` and declared again as a private const that never imported it. They
  agreed at 70 and nothing made them go on agreeing. **Two copies of one rule is one copy and one
  bug**, which is `TP-76`'s lesson about `seatsFor`, two weeks later and inside one module.
- **So the interface is the parse layer, which is where it is honest.** The six rules do not share
  a shape — the season and the tier multiply a price, the child rule changes the head count and
  yields a second price line, the single room adds a flat amount after every discount, and the
  vehicle replaces the per-seat price while skipping the tier on purpose. One `apply(ctx) → ctx`
  over those makes the context object the real interface and moves the order into an array.
- **`deal.ts` is the sixth file with no rule behind it, and that is written in it.** A deal is a row
  in `deals`, which promotions owns; by the time a price reaches pricing it is one percentage. So
  `PricingRuleKind` has five members and the folder has six files, and giving `deal.ts` an empty
  `read` to make the folder look uniform would put a `deal` kind in the database's vocabulary that
  the database does not have.
- **The guards are what the split buys.** `PRICING_RULE_KINDS` is asserted equal to the Prisma enum
  — the same guard `booking.spec.ts` puts on the status list, and nobody had put it here — and
  `PRICING_RULES` is asserted to cover each kind exactly once, so a sixth kind added to
  `pricing.prisma` with no rule to read it fails a test instead of being silently ignored.
- **Watched failing, three times.** Dropping a kind from the list → **2** red; dropping a rule from
  the registry → **1** red; handing every rule all the rows instead of its own → **83 red,
  the golden file among them**, which is the strongest evidence available that the filter is the
  price itself. All restored, all green.
- **The twenty existing `pricingRulesOf` tests were not touched**, on purpose: they are the
  regression guard, and the refactor is only trustworthy because they passed without being edited.
- Checked: 1,193 api tests (+4), 18 shared, 136 integration, `depcruise` clean (278 modules, 894
  dependencies), `typecheck` 5/5, `lint` and `format:check` clean, contracts regenerated and
  unchanged.

**`TP-98` found that the planned file count has been one too high**

`docs/structure/structure.txt` had one comment wrapped onto a second line, and **`render.mjs` has no
continuation-line handling at all**: it reads a comment with `indexOf(' # ')`, which never matches a
line that *starts* with `#`, so the whole line became a file named `# are applied in a fixed order
…`. Every count quoted from `BUILT.md` has carried that phantom since the line was written. The
format is one long line — `deal-offers.query.ts`'s comment is proof — so the wrap is removed rather
than the parser changed, and the planned total is **1,878 with `rule.ts` added**, which is where it
stood before. Writing a second wrapped comment is what surfaced it: the count jumped by three for
one new file.

**`TP-369` the stored quote (2026-12-21) — the browser can no longer name a price, and now it
cannot name a stale one either**

`D31 §1` and `D7`. `POST /api/v1/website/quotes` prices a request and **writes it down**;
`POST /bookings` takes a `quoteId` and is refused unless that quote is still live, still for the
same request, and still for the same money. **1,212 api tests, 161 integration tests.**

- **The gap this closes was never that the browser sent a total.** `TP-41` already recomputed the
  price server-side and ignored anything the body claimed. The gap is that **nothing recorded what
  the visitor was shown**, so a price that moved between the quote and the Continue button was
  charged silently — the visitor saw $190 on step four and was billed $240, and no row anywhere
  said otherwise. A recomputation is not an agreement.
- **Four ordered checks, and the order is the rule.** Unknown id or wrong programme → `NOT_FOUND`;
  expired → `QUOTE_EXPIRED`; a different request → `VALIDATION_FAILED` with `details.quote` naming
  the **first** field that differs; the total moved → `QUOTE_CHANGED` carrying
  `quotedTotalMinor`, `totalMinor` and `differenceMinor`. Expiry is checked before the request,
  because telling somebody their party changed when their quote is simply old sends them to re-edit
  a form that was already right.
- **Every refusal hands back a fresh `quoteId`.** A dead end here is a lost booking: the page
  shows the new price, the visitor accepts it, and the second attempt uses the quote the refusal
  minted. `QUOTE_EXPIRED` and `QUOTE_CHANGED` are the two new error codes, both `409`.
- **The sweep deletes by `createdAt`, never by `expiresAt`.** `expire-quotes` keeps seven days and
  runs at 03:20 UTC. Deleting a quote the moment it expires turns `QUOTE_EXPIRED` — which says what
  happened and hands back a new price — into a `404`, which says the booking never existed. Watched
  failing: sweeping by `expiresAt` turned **both** sweep tests red.
- **The quote stores the request as it was asked, not as it was priced.** A child on a programme
  with no child rule is zeroed by the quote (`D43`), so storing the priced party would compare a
  booking for two adults and two children against a stored "two adults" and refuse a request that
  never changed.
- **Watched failing, four times.** Removing the price comparison → **5** integration tests red;
  removing the expiry check → **2**; removing the request-match check → **3**; sweeping by
  `expiresAt` → **2**. All four restored, the suite green at 23 again.
- **Seen running on the Docker stack.** `POST /quotes` for two adults on `abusimbel`, 22 Dec →
  `$190.00`, `expiresAt` thirty minutes out, one `stored_quotes` row; the booking against it →
  `TP-ABUS-5752` **held at $190**. Then a second quote at $190, the programme's base price moved
  from $95 to $120, and the booking against the stale quote **refused**: `QUOTE_CHANGED`,
  `quotedTotalMinor 19000`, `totalMinor 24000`, `differenceMinor 5000`, with a fresh `quoteId` —
  which then booked `TP-ABUS-6917` **at $240**. An expired quote answered `QUOTE_EXPIRED`. So the
  database holds two bookings, each at the price its own quote agreed, and **nothing was ever
  charged at a price nobody saw**. Restored with `pnpm db:seed`: 0 stored quotes, `abusimbel` back
  at 9500, 73 bookings.
- Checked: 1,212 api tests (+19), 18 shared, **161 integration tests (+25)**, `depcruise` clean
  (285 modules, 921 dependencies), `typecheck` 5/5 both sides, `lint` and `format:check` clean,
  `next build` compiled, 145 frontend tests, and the contract regenerated — `website.json` went
  from 11 paths to **12** and from 24 models to **25**, with `POST /quotes` and `StoredQuote` in it.

**`TP-369` found three things, and one of them is a container nobody had rebuilt**

- **Three existing booking suites broke the moment `quoteId` became required, each for a real
  reason, and two of them became new tests rather than edits.** *"Pressing Pay twice"* failed
  because the helper minted a **new** quote for the retry, so the idempotency key arrived with a
  different body — the endpoint was right and the test was wrong; it now agrees once and sends the
  same payload twice, **and** a new test asserts the 422 a retry with a different quote earns.
  *"Refuses a date with no departure"* became unreachable, because `POST /quotes` 404s first; it
  split into a quote-level test and a new `TP-41 refuses a booking whose departure went after it
  was quoted`, which quotes, deletes the departure, books, and puts it back in `finally`.
- **The dev API container cannot see a new Prisma model, and `restart` will not fix it.**
  `compose.dev.yml` mounts `src` but masks `src/generated` with an anonymous volume — on purpose,
  so the API and the worker never generate into the same host folder — and it does not mount
  `prisma/` at all. So the container's client **and its schema** are both baked in at build time,
  and `docker compose restart api` left it failing to compile with three `Property 'storedQuote'
  does not exist on type 'PrismaService'` — the same three errors `prisma generate` had already
  fixed on the host. **`docker compose up -d --build` is the fix**, and the compose file's own
  comment already says so for a dependency or a config file: a schema is one.
- **`afterAll` could not delete its programmes**, because `bookings` and `departures` are
  `ON DELETE RESTRICT`. Deleted in dependency order now, with the reason beside it — the third time
  this project has learnt which end cascades the hard way.
- **The plan already had `quotes.controller.ts` in it**, written by an earlier session with
  `(TP-369)` and the note "pricing a page is a read". Two of its DTO names predate the read/write
  split and are corrected to what the convention produces (`quote.body.dto.ts`,
  `stored-quote.response.dto.ts`), and `agreed-quote.query.ts` is planned with **no** unit spec on
  purpose: each of its four refusals needs a real row, and a fake repository here would be exactly
  the test double that lies this file has twice been caught by.
- **`contract-check` is two halves, and running one of them turns it red.** `#62` failed on
  `The contracts or the generated clients are out of date` — the contracts had been regenerated
  and the clients they generate had not. **Both commands, every time a contract changes:**

  ```
  pnpm -C backend openapi:generate
  pnpm -C frontend --filter @tourpass/api-client api:generate
  ```

  This is the same check and the same fault as `#23`, `#24` and `#25` above, where it was red and
  the pull requests were merged anyway. The difference is only that this one was fixed rather than
  ignored, which is the whole value of the check being there.

**`TP-452` the photographs (2026-12-22) — the first file this product has ever stored**

`UC-W15`'s first acceptance criterion, *"every city shows with its photo"*, which had no data
behind it: the seed created **no `MediaAsset` at all**, and `MediaAsset` reached a programme, a
document, an invoice and a post but **no city and no place**, so neither could have held one.
Now `platform/storage/` exists, the fifteen bundled photographs are in the bucket, and
`GET /cities` and `GET /places` answer an address a page can use. **1,262 api tests, 177
integration tests.**

- **No URL is written down anywhere, and that is the design.** The API sends the **whole
  address**, built from `STORAGE_PUBLIC_URL`, and never a bare key — so putting the catalogue
  behind a CDN is one environment variable and a restart, with no page rebuilt and no row
  changed. A page that joined a base URL to a key would need redeploying to follow the bucket,
  and the website and the three dashboards would each need their own copy of the rule. An
  integration test serves **the same stored row from two different hosts** by moving that one
  variable, which is the only way to prove it.
- **It is inert when nothing is configured**, the same shape as `SENTRY_DSN` (`D41`). All four
  bucket variables or none — three is refused at startup, because three is a bucket that accepts
  a file and cannot be read, and that fails on the first upload rather than on boot. With none:
  the API starts, `/health` reports storage **`skipped`**, `pnpm db:seed` says it stored no
  photographs, and every card renders the tint it wore before. **CI configures no bucket**, so
  that is the state the whole suite runs in and it had to be a state that works.
- **`/health` asks the bucket now.** It has said `storage: skipped, "platform/storage is not
  built yet"` since `TP-94`; it sends `HeadBucket` and reports `failed` with the error's **name
  only** — a bucket's message carries the endpoint and sometimes the key id. The two checks run
  together, not one after the other, on a path a balancer polls every few seconds.
- **The maps are copied out of the prototype and a spec keeps them equal to it.**
  `photos.spec.mts` reads `design/tour-photos.js` as **text**, lifts `CITY_PHOTOS` and
  `PLACE_PHOTOS` out of it and asserts ours still match — it cannot be imported, because it
  reaches for `import.meta.url`, `window.TPData` and `URL.createObjectURL` the moment it loads.
  **Two copies of one rule is one copy and one bug** (`TP-76`'s `seatsFor`, two days later);
  watched failing by changing one entry, which turned 2 tests red.
- **The sizes are measured, not typed.** `jpeg-size.mts` is a 25-line reader of the one segment
  that carries them, because `media_assets.width` and `.height` exist so a page can reserve the
  space, and a wrong number there is a visible jump. A table of fifteen dimensions copied by
  hand is right until somebody replaces a photograph. No library: `sharp` is named in `D29` for
  resizing on upload, which nothing has built.
- **The alt text is ours, in English and Arabic.** The prototype has none — it draws every
  photograph as a CSS background, which needs no alt and tells a screen reader nothing. Keyed by
  slug, so the Citadel photograph is described once and worn by both the city of Cairo and the
  place `citadel`.
- **Eight cities of ten and twelve places of thirteen, and the gap is the prototype's.** It names
  a file for Hurghada, Marsa Alam and Bahariya that it **never bundled**; `design/photos/` holds
  fifteen, one of which (`sphinx-and-pyramids-of-giza-panorama`) belongs to a programme and not
  to this task. A spec asserts exactly those four ids are the ones left without, so a missing
  photograph is a recorded fact rather than something nobody noticed.
- **Only the 1000-pixel copies are stored.** `design/photos/s/` holds a 480-pixel twin of each,
  which the prototype needs because it has no server to resize anything. The column for a second
  size does not exist, and a plain `<img>` with `width`, `height`, `loading="lazy"` and
  `decoding="async"` is what the pages use — **not `next/image`**, whose optimiser wants the
  bucket's hostname in an allowlist and `sharp` in the production image, and that is a `D29`
  entry nobody has asked for.
- **`@aws-sdk/client-s3` is the one new library**, with a `D29` row: chosen over the `minio`
  client because the bucket in production is **R2, not MinIO** — MinIO is only the local stand-in
  — and over hand-rolling SigV4. **`@aws-sdk/s3-request-presigner` is deliberately not added**:
  a public catalogue photograph must not have an expiring URL, and `D21`, which is Open, is what
  decides how a private file is served.
- **Watched failing, three times.** Changing one map entry → 2 unit tests red; ignoring
  `storage.configured` in `photoFrom` → 1 unit and 1 integration test red; building the public
  URL from the endpoint instead of the variable → **4 unit and 3 integration tests** red. All
  three restored, all green.
- **Seen running.** `pnpm db:seed` stored 15 photographs (1.55 MB) and linked 8 of 10 cities and
  12 of 13 places; `/health` answered `storage: ok` against the real MinIO; `GET /cities` carried
  `http://localhost:9000/tourpass/catalog/photos/great-sphinx-of-giza-2.jpg` with its alt text in
  both languages and `1000 × 746`; that URL fetched **anonymously** returned `200 image/jpeg
  105,029 bytes` and an unknown key returned 404; `/destinations` rendered **8 `<img>` tags and
  kept the tinted "Photo" placeholder for Hurghada and Marsa Alam**, and the home page rendered
  12, every one of them lazy and carrying its dimensions.
- Checked: **1,262 api tests (+50)**, 18 shared, **177 integration tests (+16)**, 145 frontend,
  `depcruise` clean (298 modules, 972 dependencies), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract
  halves regenerated — `website.json` went from 25 models to **26**, with `Photo` in it.

**`TP-452` found three things, and two of them were only found by running it**

- **Node's type stripping refuses a parameter property, and `pnpm db:seed` is what says so.**
  `StorageClient` was written `constructor(private readonly settings: …)`, which `tsc`, ESLint and
  every unit test accept; the seed is an ES module Node runs from source, and it failed with
  `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`. That is also why the class carries **no `@Injectable()`**
  and `StorageModule` builds it with a factory, the way `ConfigModule` builds `ConfigService`: a
  decorator cannot be stripped either, and the seed has to be able to load the same client the
  API serves URLs with, or the key it writes and the key it reads are two copies of one rule.
- **`minio/mc` is not on Docker Hub any more**, so the bucket service pulls `minio/minio` — the
  server image, which already carries `mc` and is already pulled, because its own healthcheck
  calls `mc ready local`. One image fewer, and it cannot drift from the server's version.
- **A bucket needs an anonymous download policy or every `<img>` gets a 403.** `createbucket`
  does both steps — `mc mb` then `mc anonymous set download` — and neither is something the API
  may do: the credentials it holds are deliberately not allowed to create a bucket, because a
  process that can make one can make one nobody is watching. R2's is created by hand
  (`infra/README.md` item 9).

**And one thing about this machine, not about the code.** Docker Desktop stopped being able to
create *new* containers with a bind mount from `D:` — `mkdir /run/desktop/mnt/host/d: file
exists` — while the containers created 35 hours earlier went on running with the same mount. The
api and worker containers could not be recreated for the new Prisma model. Everything above was
therefore verified with the API and the website **run on the host** against the same PostgreSQL
and the same MinIO, which is the documented second way to run the stack (`infra/README.md`). It
needs a Docker Desktop restart, and nothing in the repository causes or fixes it.

**`TP-455` the website's rendering tests (2026-12-22) — and the harness found two live defects in
the first second it ran**

`frontend/apps/website` had **no test of rendering at all** and its `vitest.config.mts` said
rendering was "covered by the Playwright suite, which runs against a real server". There is no
Playwright suite — no config, no spec, and neither it nor `@axe-core/playwright` is in any
`package.json`. **That sentence is the whole finding**: it is why nobody looked for three weeks,
and why `TP-43` verified a step of the booking flow by rendering it from a running build instead
of writing a test. **239 frontend tests now (was 145), 138 of them in this app, which had 45.**

- **The decision first, as the issue asks.** `@vitejs/plugin-react` and `renderToStaticMarkup`,
  the same harness `apps/dashboards` has had since `TP-272`. **The library was already in this
  repository and absent from `D29`** — `TP-272` added it on 2026-12-19 and the table's own rule
  says a library not listed there is not added — so the entry records that as much as the choice.
  Not `jsdom`, not `@testing-library/react`: these pages are server-rendered, so the markup *is*
  what the visitor receives, and reading a string needs neither. Playwright stays planned for
  behaviour, and `D29` now says plainly that it does not exist.
- **The plugin is what compiles the `.tsx` here.** `tsconfig.json` sets `jsx: "preserve"` because
  that is what Next.js wants; Vite will not parse it, and overriding it through `esbuild` has had
  no effect since Vitest moved to rolldown. No `tsconfig.spec.json` split was needed, unlike the
  dashboards': the website's ESLint config already scopes Node globals to this app and `next-env`
  brings the rest, so `pnpm typecheck` covers the specs through the one config it already runs.
- **`src/core/stylesheets.spec.ts` asks the two questions that fail silently**, as text, rendering
  nothing. Does the `*.module.css` a component imports exist, and is every `styles.x` it reads
  declared inside it — the `TP-440` fault, where five renamed stylesheets passed `typecheck`,
  `lint` and all 18 tests and `next build` caught them. And is every `var(--tp-…)` one
  `@tourpass/ui` declares — the `TP-272` fault, which **not even a build reports**: the browser
  drops the declaration and the element inherits whatever was above it. This app reads 52 tokens
  across 31 stylesheets and nothing had ever checked one.
- **It went red on its first run, twice, and both were real.**

  | Where | What | What a visitor saw |
  |---|---|---|
  | `text-sections.tsx:22` | `styles.pillar`, and the stylesheet declares `.pillars`, `.pillarTitle` and `.pillarBody` — **no `.pillar`** | The home page's three claims rendered `class="undefined"` |
  | `programme-page.tsx`, three places | `styles.failed`, declared only in the *sibling* `programmes-page.module.css` | The one text shown when the API cannot answer was the one text with no styling |

  **The pillars one is bigger than a missing class.** The prototype draws each claim as a white
  card on the dark band (`background:#fff; box-shadow:0 14px 36px …; padding:clamp(28px,3vw,44px)`)
  with dark text; what shipped is white text directly on the band. The card being absent is *why*
  `.pillarTitle` inherited white and `.pillarBody` was written `rgb(255 255 255 / 0.82)` —
  readable by accident, and wrong the moment the card exists. Fixed to the prototype's own rule
  from the tokens that already match it (`--tp-surface`, `--tp-shadow-md`, `--tp-text`,
  `--tp-text-muted`), rather than raised as an issue: it is two declarations and a colour, found
  by the guard built in the same task.
- **The first test of a form on this site.** `CLAUDE.md` asks for "a label on every control" and
  **nothing anywhere enforced it** — a missing label type-checks, lints, builds, and looks right
  to anyone who can see the placeholder. `step-travellers.spec.tsx` counts every `<input id>` and
  every `<label for>` and asserts the sets agree, then checks the `aria-describedby` that carries
  the hint *and* the error together, and that the party opens as blank rows rather than the
  prototype's prefilled "Traveller 2".
- **`UC-W15`'s first criterion is a test now, not a `curl`.** `city-card.spec.tsx` asserts the
  whole address the API sent, the real dimensions, `loading="lazy"` and the alt text — and, for a
  city the prototype never bundled a photograph for, the tinted slot with **no `<img>` at all**.
  `TP-452` proved that by starting the site and counting `<img>` tags, which proves the day it
  was run.
- **Watched failing, four times.** A token renamed to one that does not exist → 1 red; a `<label>`
  with its `htmlFor` removed → 1 red, naming all six controls; a `<img>` with its `width` dropped
  → 1 red; a stylesheet import renamed → 1 red saying which file is imported and missing. All
  four restored, all green. The two real defects above are stronger evidence than any of them.
- Checked: **239 frontend tests** (9 shared, 32 ui, 138 website, 60 dashboards), `typecheck` 5/5,
  `lint` 0 errors, `format:check` clean, and `next build` compiled with all seven routes.

**`TP-455` found one thing it deliberately did not fix**

**`formatMoney` rounds a part-dollar amount away, and every case in its spec was a whole dollar.**
`$190.50` reads as **`$191`** — fifty cents more than is charged — because the formatter is
`maximumFractionDigits: 0`, which the file documents as deliberate ("TourPass prices trips in
whole dollars"). The premise holds today and was checked rather than assumed: the pricing engine
rounds every step with `wholeUnits`, and the one path it leaves unrounded on purpose — an add-on
multiplied to the cent — starts from a whole-dollar price in **all 116 seeded add-ons**. So it is
pinned by a test in `money.spec.ts` that says what it does and names the condition that would make
it wrong. The day an add-on is priced at $12.50 the question is whether a trip is quoted in whole
dollars at all (`D26`, `D43`), which is a decision and not a format string.

**`TP-39` the language and the currency (2026-12-22) — the website speaks Arabic, and a price
answers in the currency it was asked in**

`UC-W07`, and the last story of `TP-4`. English at `/`, Arabic at `/ar`, `dir="rtl"` above
everything, Arabic-Indic digits, and **every figure converted by the server that produced it**.
The four rulings are `D50`. **1,299 api tests, 189 integration, 300 frontend tests** — 172 of them
in the website, which had 138 (`TP-457` landed six of those while this branch was rebased onto it).

- **The enabled currencies are a `settings` row, and that is the whole of `D26`'s "a settings
  change, not a rewrite".** `modules/settings` is the ninth domain module; it owns
  `money.currencies` and `money.defaultCurrency` and nothing else reads them.
  **`modules/pricing/domain/currency.ts` is deleted**, because it held a hard-coded
  `ENABLED_CURRENCIES` — a constant in a compiled bundle is exactly what the decision asked not to
  be built. Enabling EGP was then **watched happening by writing one row**: no restart, no deploy,
  and the switch appears on the next request.
- **`GET /settings` carries a code and a name, and no rate and no `roundTo`.** The frontend never
  decides money, and a browser holding a rate is a browser that can print a price the server would
  not charge. Six read queries convert at the edge instead, so a currency is applied once per
  response and never twice.
- **Browsing in a currency is not paying in it.** A visitor may read the catalogue in pounds while
  the card is charged in dollars, because `D26`'s open item 1 — *can Paymob process in USD?* —
  cannot be asked until `D27`. So the four booking steps show the **charge** currency with one
  sentence naming it, and **no sentence at all** when the two already agree. Carrying the browsing
  currency into the checkout is `D26`'s own documented failure case: the number agreed is not the
  number charged.
- **A converted deposit is converted from its own figure.** `$780 → EGP 37,910` and
  `$156 → EGP 7,580`, which is **not** 20 % of 37,910. 20 % of a rounded total and a rounded 20 %
  are different numbers, and the deposit is the one a card is actually charged.
- **`v1.0.0` ships two languages, and that is now written down.** `CLAUDE.md` has carried the
  27-language finding since 2026-12-15 with the question open; the answer is English and Arabic,
  because the seed switches Spanish, German and French on with **no translations behind them**.
  The other 25 are an overlay `cms.prisma` already fits, so nothing has to be unbuilt to add one.
  `LANGUAGES` in `@tourpass/shared` is the one list and `directionOf` is asked rather than
  `=== 'ar'` written at each site — four of the catalogue's languages run right to left.
- **`language.ts` moved out of `apps/dashboards` into `@tourpass/shared`.** `TP-272` wrote it
  there and its own comment said `TP-39` would decide; when the website needed the same answers the
  choice was one file or two copies drifting apart, and this file has recorded what two copies cost
  three times.
- **The catalogue has a guard, because next-intl fails silently.** A missing key and an unfilled
  placeholder both render **the key path**, with `typecheck`, `lint` and every test green.
  `src/core/messages.spec.ts` reads the components as text and asserts: both languages hold the
  same 317 keys, every key a component asks for is answered in both, every placeholder is filled in
  both, and — for a key built at run time, like `` t(`pillar${n}Title`) `` — that the **pattern**
  matches something in each language. Watched failing four ways: a key in English only → 1 red; a
  key a component asks for deleted → 2 red; an unfilled placeholder → 2 red naming both languages;
  an empty Arabic message → 1 red.
- **The Arabic is the prototype's own, not a fresh translation.** `PX_L` in
  `design/tourpass-booking.html` and `booking-strings.js` already hold these phrases; where they do
  not, the words are written and said to be ours.
- **Seen running**, the real API on `:4000` and the site on `:3210` against the Docker PostgreSQL
  and MinIO. `<html lang="ar" dir="rtl">`; `‏٢٥٬٢٧٠ ج.م.‏` for `$520`; `السبت، ٢٦ ديسمبر ٢٠٢٦`;
  the Arabic switch naming each currency in Arabic (`دولار أمريكي` / `جنيه مصري`); **with one
  currency enabled the switch is not drawn at all** (criterion 2). Then a final sweep of **20 page
  renders** — ten paths × two currencies in both languages — with **no leaked translation key
  anywhere**.
- Checked, after rebasing onto `main` with `TP-455` and `TP-457` on it: 1,299 api tests, 18 shared,
  189 integration, **300 frontend tests** (50 shared, 32 ui, 172 website, 46 dashboards),
  `depcruise` clean (307 modules, 1,020 dependencies), `typecheck` 5/5
  both sides, `lint` and `format:check` clean, `next build` with all seven routes under
  `[locale]` and `ƒ Proxy (Middleware)` registered, and both contract halves regenerated —
  `website.json` went to **13 paths and 28 models**, with `GET /settings` and `typeName` on both
  programme schemas.

**`TP-39` found five things, and `next build` found three of them after everything else was green**

- **`typecheck`, `lint` and 160 tests all passed while the build failed three ways.** An
  `./i18n/routing.js` extension Turbopack will not rewrite; `next/headers` pulled into a **client**
  bundle because `features/programmes/api.ts` imported `currencyParam` from the module that also
  reads the cookie — which is why `core/lib/currency-choice.ts` is its own file, holding only what
  is safe in a browser; and then, with both fixed, prerendering stopping on *"Couldn't find
  next-intl config file"*, because **`createNextIntlPlugin` has to wrap the Next config** and
  nothing else says so. The same lesson as `TP-440`'s five renamed stylesheets: **build the website
  before believing a frontend change.**
- **`booking.adultsMany` printed on the live booking page**, and the cause is this file's own
  recurring fault. `booking-summary.tsx` had its own copy of the party counter, building keys as
  `` t(`${kind}One`) `` against the `booking` namespace while the eight keys live in `pricing` —
  six of the eight simply did not exist. **Two copies of one rule is one copy and one bug**, for
  the fourth time (`seatsFor`, `DEFAULT_CHILD_PCT`, the photo maps, this). One
  `features/programmes/travellers-text.ts` with **literal** keys now answers for both, and
  `messages.spec.ts` grew the run-time-key check *because* a built key is the one shape it could
  not otherwise see.
- **`destinations.programmesOne` rendered as its own key path.** The English was
  `'{count} programme'` and `city-card.tsx` calls `t('programmesOne')` with no values; the Arabic
  was already `'برنامج واحد'` with no placeholder, so the **English** was the wrong one. Found by
  the guard in the same task, before a visitor could.
- **An address or a number inside an Arabic page was rendered backwards**, and no test had ever
  looked. `+20 100 123 4567` reads as `4567 123 100 20+` in an RTL paragraph. The sign-in screen
  has set `dir="ltr"` on those fields since `TP-272`; this form had not, and the new case in
  `step-travellers.spec.tsx` **was red before the fix** — a real defect, not a planted one.
- **The root ESLint config was the only one being read.** A flat config is chosen by where ESLint
  is *started*, not by which folder a file sits in, so `packages/api-client/eslint.config.mjs` was
  never loaded by `eslint .` from `frontend/`. The scripts exception it was meant to carry is now
  in `frontend/eslint.config.mjs`, where it is actually applied.
- And two smaller ones: **`middleware.ts` is deprecated in Next 16.5** and is `proxy.ts` now; and
  `Intl` had to be measured rather than assumed — `Intl.NumberFormat('ar')` gives **Latin** digits
  and only `'ar-EG'` gives Arabic-Indic, which is why `LANGUAGE_LOCALE` and
  `LANGUAGE_PROSE_LOCALE` are two different maps.

**`TP-97` the catalogue and availability domain (2026-12-23) — and the departure calendar can now
refill itself, which nothing had ever done**

The last issue of `TP-4`. The catalogue half was already built — days, the guide and the rating
have been in `GetProgrammeQuery` since `TP-34`/`TP-35`/`TP-37` — so what this task found was all
on the availability side, and the largest piece of it was **a job the whole stored-departure
design has been resting on and never had**. **1,316 api tests, 196 integration tests.**

- **Nothing but `pnpm db:seed` had ever created a `Departure`.** `TP-99` locks one, `TP-41` takes
  seats on one and `TP-76` gives them back, and `ListDeparturesQuery`'s own comment has said
  *"generating them is the seed's job today and a job's when `TP-92` lands"* since `TP-42`.
  `TP-92` landed on 2026-12-20. The horizon counts forward from **today**, so a seeded catalogue
  loses a date off the far end every midnight and gains nothing: a package programme seeded today
  offers its last date 180 days from now and **nothing at all the day after**. It fails in the
  worst possible way — the list simply gets shorter, and a programme with no dates looks exactly
  like one that is fully booked. No error, no empty state, nothing in a log.
  `GenerateDeparturesCommand` and the daily `roll-departure-horizon` job are that, and the job is
  in `SCHEDULED_QUEUES` rather than `SWEEP_QUEUES` because **nothing compensates for it**: unlike
  a sweep, whose window the reading query enforces anyway, if this does not run the catalogue
  empties.
- **It only ever adds, and never deletes.** By the time it runs again a row may carry `seatsSold`,
  a guide, a price the team set or a `closed` status somebody chose. Removing a date is an admin
  action with a customer to answer for, not something a job does at three in the morning. So a
  date that has since fallen inside a blackout **keeps its row and stops being offered** — which
  is `isBookable`'s answer, asked on every read.
- **`blackout_periods` had a table, an index and no reader at all.** `isBlocked` has existed and
  been unit-tested since `TP-35`, and **both call sites passed `[]`** — `scheduledDates` in the
  seed and `isBookable` in the query — so a blacked-out date was generated and then offered. Both
  read the real rows now.
- **Three copies of the schedule defaults had grown, and they disagreed.** `seed.mts` wrote the
  prototype's numbers by hand; `ListDeparturesQuery` built the same object again as a literal
  **with `weekdays: []`**, true only because `isBookable` happens not to read them; and
  `availability.prisma`'s column defaults said something different from both. `scheduleFrom(row,
  type)` is the one reader now. **Two copies of one rule is one copy and one bug** — the fifth
  time (`seatsFor`, `DEFAULT_CHILD_PCT`, the photo maps, `travellers-text`, this) — and three
  copies is that twice.
- **Two column defaults were wrong, and one of them sold four seats too many.** `max_pax`
  defaulted to **16** while every path with no schedule row at all falls back to **12**
  (`groupLimitsOf`, `FALLBACK_MAX_PAX`, the prototype's own `+` buttons): the same programme
  allowed a different largest booking depending on whether its row existed. And `mode` defaulted
  to **`dates`**, which generates nothing — a schedule row created without naming a mode would
  have published a programme with **no date on it and nothing saying why**. Migration
  `20261223003000_schedule_defaults` changes only the defaults and touches no row: all twelve name
  every field, and rewriting a schedule somebody set by hand would be a migration deciding their
  programme.
- **The defaults are the behaviour of the whole catalogue, not a corner case.** The prototype
  configures **no schedule at all** — the same thing `TP-90` found for pricing — so all twelve
  programmes take `pxSched`'s numbers. `schedule-defaults.spec.ts` therefore reads
  `design/tp-store.js` **as text** and lifts `pxSched`'s own ternaries out of it, the way
  `photos.spec.mts` keeps the photo maps equal to `tour-photos.js`; it cannot be imported, because
  it reaches for `window.TPData` as it loads. It reads `availability.prisma` the same way, so a
  column default and a domain default that drift apart fail a test.
- **Watched failing, six times.** The command ignoring blackouts → 2 integration tests red; the
  query ignoring them → 1 red; the command overwriting an existing row instead of only adding →
  1 red (`seatsSold 4 → 0`, a guaranteed departure reopened and a price erased); the job dropped
  from `AvailabilityModule` → 2 unit tests red, naming the queue; `max_pax` put back to 16 → 1
  red; and **the prototype's own `cutoffH` default changed from 12 to 6 in `design/tp-store.js`**
  → 1 red, which is the only way to know the text guard reads what it claims to. All six restored,
  `design/` put back with `git checkout`.
- **Seen running on the real worker**, started on the host against the Docker PostgreSQL. It logs
  `Running 6 job handlers: … roll-departure-horizon, …` where it logged five; the three furthest
  departures were deleted by hand (487 → 484), a job was sent to the queue, and the worker
  answered **`Departure horizon: 12 programmes read, 3 new dates`** with `context:
  "RollDepartureHorizon"`. All three dates are back at `0/16 seats open` and the count is 487
  again. Reseeded afterwards: 12 programmes, 73 bookings, 25 customers, 116 add-ons, 487
  departures, 15 photographs.
- Checked: **1,316 api tests (+17)**, 18 shared, **196 integration tests (+19)**, `depcruise`
  clean (310 modules, 1,036 dependencies), `typecheck` 5/5, `lint` and `format:check` clean.

**`TP-97` found two things about running it, neither of them in the code**

- **A new queue does not exist until the deploy step creates it, and the worker says so by
  refusing to start.** Adding `roll-departure-horizon` to `ALL_QUEUES` turned
  `events-and-jobs.int-spec.ts` red with `Queue roll-departure-horizon not found` — which is
  exactly `D46`'s design working: the API and the worker run `migrate: false` and will not install
  pg-boss's own schema, so a deploy that skipped the step is found at boot rather than by a queue
  going quiet. `pnpm jobs:deploy` (inside `pnpm db:deploy`) fixed it in one run, and CI needed no
  change because it already runs that command. **Adding a queue means running the deploy step
  locally before the suite will pass.**
- **`pg-boss` has no default export.** A throwaway script written with `import PgBoss from
  'pg-boss'` failed at load; the app imports `{ fromPrisma, PgBoss }`, which is what the package
  actually exports. Worth knowing before concluding that a queue is unreachable.

**`TP-454` one shape for "which input was wrong" (2026-12-23) — six shapes, in four modules, for
one question**

`D51`. `details.fields` is now **always a list of `{ path, reason, message }`** and the only place
an error names an input; a conflict about one field answers a list of one, and a fact about the
failure keeps its own key. **1,324 api tests, 22 shared, 203 integration.**

- **The issue named two shapes and there were six.** `ProblemDetails.details` is
  `Record<string, unknown>` and has to be — it carries the seats left, `retryAfterSeconds`, a slug
  and a fresh quote id as well as a field name — so nothing type-checks what goes in it, and each
  shape was written by somebody looking at the error in front of them: `fields: [{ path, message }]`
  from the validation pipe and again from the password rule, `{ lead }`, `{ party }` and
  `{ group, seats }` from the booking command, `{ quote: 'single_rooms' }` from the quote check,
  and `{ field: 'email' }` from the two conflicts. **A form that handled one was silently broken on
  the other five.**
- **Nothing in the frontend read any of them**, which is the only reason this could be changed at
  no cost. `features/booking/api.ts` reads `details.quoteId`, `totalMinor` and `differenceMinor`
  and nothing else. Checked before deciding, not after.
- **The path is a dotted path into the body, and the rule that refused it owns the path.**
  `travellerFieldProblem` and `groupFieldProblem` live beside their rules, because a command that
  decided `lead_email_invalid` means `lead.email` would be a second opinion about a rule it does
  not own — the fault this file has now recorded six times. The switch in `travellerFieldProblem`
  carries **no `default`**, so a seventh reason fails to compile rather than reaching a client as
  a field problem with no field.
- **A domain rule keeps its reason vocabulary.** `groupSizeProblem` still answers
  `'above_maximum'`, because `GET /departures` reports it as `groupProblem` on a **successful**
  read: it is a fact about a group, not only a refusal, and the contract has carried those words
  since `TP-42`.
- **The contract declares it.** `FieldProblem` is a named model in **all four** documents and
  `ProblemDetails.details.properties.fields` points at it, so a generated client now gets
  `fields?: FieldProblem[]` where it had an untyped bag. Keeping it needed one real fix: the
  pruner added `ProblemDetails` by name *after* walking the refs, so the two portals with no paths
  kept a schema whose `$ref` had been pruned — a dangling reference orval refuses outright. It is
  a **root** of the walk now.
- **The guard is the one this repository already uses for a rule outside the type system**
  (`photos.spec.mts`, `schedule-defaults.spec.ts`): `field-problem-shape.spec.ts` reads every
  source file as text and fails if one of the five removed spellings comes back, or if a file
  writes `fields: [` by hand instead of going through the helper. **It caught my own `password.ts`
  on its first run.** What it does not catch is said in it: a new word nobody has used yet.
- **The real test asks the running API.** `field-problems.int-spec.ts` drives a pipe refusal, a
  domain refusal, two unique-index conflicts and a two-field body through HTTP and asserts them
  all with **one** `expectOneShape`, which is the claim no single-case test can make: that a 422
  from a pipe, a 422 from a domain rule and a 409 from an index carry the same thing. Watched
  failing four times — the bare `field` key put back → 1 unit and 2 integration red; the contract
  pruner reverted → 1 red naming `agent`; `single_rooms` restored → 1 unit and 1 integration red;
  a path naming the rule instead of the field → 1 red.
- Checked: **1,324 api tests (+8)**, **22 shared (+4)**, **203 integration (+7)**, 300 frontend
  unchanged, `depcruise` clean (312 modules, 1,042 dependencies), `typecheck` 5/5 both sides,
  `lint` and `format:check` clean, and **both** contract halves regenerated — all four documents
  gained `FieldProblem`, and `website.json` went from 28 models to 29.

**`TP-454` found two things, and one of them is a test that was not testing what it said**

- **`assertPasswordAllowed`'s `too_short` is unreachable through `POST /auth/register`.** The DTO
  bounds the password with the same constants `domain/password.ts` exports, so the pipe refuses
  first with zod's `too_small` — and `customer-register.int-spec.ts` had asserted
  `message: 'At least 8 characters.'` with no reason, which passed because **both layers write the
  same sentence**. It has never tested the domain rule. Both name `password`, which is the point
  of the whole task: one path, whichever layer refuses. The rule stays as the defence for a caller
  that does not come through that DTO, such as `D38`'s account at the end of a booking. The same
  is true of the booking's lead: `z.email()` and `.min(1)` in the DTO shadow `leadTravellerProblem`
  entirely, so the integration test uses a **party mismatch** instead — one adult declared, two
  travellers listed, which no schema can see.
- **`quotedRequestMismatch` answered `'single_rooms'`, a spelling no field on any request has.**
  Harmless while it was a reason code under `details.quote`; a real defect the moment it became a
  `path` a form looks a control up by. It is `keyof QuotedRequest` now, so it is the body's own
  spelling and cannot drift from it.

**`TP-456` the release that could not open its own pull request (2026-12-23) — 44 runs, one
success, one checkbox**

**The workflow had run 44 times and succeeded exactly once — today, after the setting was
changed.** 42 of those runs failed and 24 of the failures are since 2026-12-17; each one built the
release branch, pushed the release commit and then failed on the last call it makes. The fix is one repository setting and no code at all, so
what this task is really about is the two guards that would have said something while it was
broken. **1,326 api tests, 203 integration.**

- **The setting is on, and only the half that was needed.**
  `can_approve_pull_request_reviews` was `false`; it is `true` now.
  **`default_workflow_permissions` was left at `read`**, which is where it should be: the run log
  proves `contents: write` already worked — it created a tree, created a commit and moved a ref —
  because a workflow's own `permissions:` block grants **above** the repository default. The
  checkbox is the one thing a `permissions:` block cannot override, which is why it is the whole
  fault.
- **The pull request opened, and that is the proof the issue asked for.** Re-running the failed run
  `51247281418` went from `failure` to `success` and **`#69` `chore(main): release 1.1.0`** is open,
  authored by `app/github-actions`. The same run had ended at
  `##[error]release-please failed: GitHub Actions is not permitted to create or approve pull
  requests` twenty minutes earlier.
- **The branch the issue asked to delete was not stale, and deleting it would have destroyed work.**
  `release-please--branches--main--components--tourpass` held
  `chore(main): release 1.1.0`, committed by `github-actions[bot]` at **2026-12-23T04:29:37Z** —
  release-please force-pushes it on every run, so it had been current for six days while looking
  abandoned. What it lacked was never content; it was the pull request in front of it. Said on the
  issue rather than done quietly.
- **A PAT is ruled out by this file's own rule**, not by preference: *"never ask the user to paste
  passwords or tokens … secrets live only in server environment variables"*. So the setting was the
  only acceptable fix, and `docs/SDLC.md` §3 now says that where somebody will read it.
- **The setting is safe today and will not always be.** It also lets a workflow *approve* a pull
  request. `main` has **no branch protection** (`Branch not protected`, checked) so an approval
  grants nothing that is not already free, and **only `release-please.yml` asks for
  `pull-requests: write`** of the seven workflows (checked). The day a required review is added,
  this is worth revisiting.

**The two guards, because a silent half-release is the thing that actually cost two days**

- **`infra/scripts/check-release-tag.sh`**, run by a new `tagged` job in `release-please.yml` on
  every push to `main`. It fails when the version `.release-please-manifest.json` says is released
  carries no `v<version>` tag — exactly the state of 2026-12-17, where the changelog said 1.0.0,
  nothing was tagged, and `deploy.yml` (which fires on a `v*` tag) had therefore never run for
  production with **nothing anywhere saying so**. It also fails when the tag names a commit this
  branch has never seen, because `v1.0.0` was tagged by hand and a hand-made tag can land anywhere.
  `needs: release` with `if: always()`, because the release failing is the case it is for.
- **`released-version.spec.ts`**, in `platform/health/` because `/health` is what reports the
  number. It asserts `BACKEND_VERSION` equals the manifest, and that the
  `// x-release-please-version` comment is still on the line. That comment is how the updater finds
  it and the only way it finds it: take it away and release-please **stops writing the version with
  no error, on a release that still succeeds**, so the API reports a stale number for ever.
- **Watched failing, four times.** The manifest claiming an untagged version → the script exits 1;
  a tag on a commit with no path to `HEAD` → exits 1; the constant edited by hand → 2 tests red;
  the annotation removed → 1 test red. All four restored, all green.
- **What could not be proven from a branch was the job itself, and it is proven now.**
  `release-please.yml` triggers on `push: branches: [main]` only, so the `tagged` job could not
  run until this merged. The script itself was run locally, green and red both ways, and the job's
  wiring was validated by parsing the YAML. **It first ran on 2026-12-26** and passed, reporting
  `Released 1.2.0, tagged v1.2.0 at daa37bf` — and the three things it exists to keep in step all
  agree: `.release-please-manifest.json` says `1.2.0`, `v1.2.0` is a real tag, and
  `BACKEND_VERSION` is `'1.2.0'` with its `x-release-please-version` annotation intact. `v1.1.0`
  and `v1.2.0` were both cut by the action with no manual step, which is the half-released state
  of 2026-12-17 not happening again. The production `deploy` fired on the tag and **failed at its
  first step naming the missing secrets**, which is the intended behaviour until a server exists.
- Checked: **1,326 api tests (+2)**, 22 shared, 203 integration, `depcruise` clean (313 modules,
  1,045 dependencies), `typecheck` 5/5, `lint` and `format:check` clean. The frontend is untouched
  and the contracts are unchanged.

**`TP-456` found three things, two of them in files it was already editing**

- **`release-please.yml`'s own header named a workflow that has never existed.** *"Merging it …
  triggers `release.yml`, which deploys production"* — there is no `release.yml`; the file that
  fires on a `v*` tag is `deploy.yml`, confirmed by reading its triggers. Anybody following that
  comment to find out what a release actually does would have found nothing.
- **`git rev-parse v1.0.0` does not give the commit.** `v1.0.0` is an **annotated** tag, because it
  was created by hand, so `rev-parse` answers the tag object (`a9561e0`) and not the commit
  (`204990a`) that `CLAUDE.md` says it points at. release-please's own tags come through the
  releases API and are lightweight, so a check written against one kind silently measures the
  wrong thing on the other. The script peels with `^{commit}`, which is right for both.
- **`@tourpass/shared` is deliberately Node-free and the guard was written there first.**
  `tsconfig.spec.json` says it outright — *"`@types/node` is deliberately not a dependency …
  no NestJS, no database, no business rules, and no Node"* — and `pnpm typecheck` refused
  `node:fs`, `node:path` and `process` the moment the spec arrived. The spec moved to `apps/api`,
  where file-reading specs already live, rather than the rule being broken for it. It reads both
  files **as text** for a second reason: importing `BACKEND_VERSION` resolves `@tourpass/shared`'s
  `dist`, so a build nobody had rerun would fail the test for a reason that has nothing to do with
  a release.

**`TP-46` apply a voucher (2026-12-23) — four seed defects in one table, and the first thing in
this repository that reads an event**

`UC-B06`, the last story but one of `TP-6`. A code typed into the booking form is checked, priced,
spent with the booking and **given back when the booking is cancelled** — which is the third
criterion and the first time anything here has consumed a domain event. The six rulings are `D52`.
**1,353 api tests, 222 integration, 325 frontend.**

- **Reading the prototype against the seed before writing anything is what this task was.** The
  prototype has three kinds of voucher and four scopes; the schema has two kinds and three scopes
  and **no column saying which programme or which customer**. The seed had been papering over the
  gap four ways: every **expiry date was NULL** (`ProtoVoucher.expires?: number` against string
  data — the **fourth** time a type that does not declare the data has stopped the compiler
  helping, after `TP-33`, `TP-440` and `TP-43`); `limit: 0` meaning *no limit* was stored as a
  limit of nought, so `TP-WELCOME10` with 214 uses read as **used up**; `scope` lost which segment
  it named; and `kind: 'addon'` — a free add-on capped at its own line — was folded onto `fixed`,
  which made **`TP-BALLOON` $120 off any booking at all**.
- **So the seed now refuses rather than guesses.** `addon`, `residents` (`D9`) and `groups` are not
  ported, and `pnpm db:seed` prints the three vouchers it left out **with the reason by name**:
  five of the prototype's eight are stored. A seed that silently stores something as a thing it is
  not is worse than one that stores nothing.
- **The prototype never applies a percentage or a fixed voucher to a price at all** — its booking
  page handles only the add-on kind, and `pct` and `flat` sit in the data and the admin with no
  code behind them. So for the two kinds `v1.0.0` sells there was **no rule to port**, and the
  founder decided both halves: percent and fixed, on everything or on one programme
  (`vouchers.programme_id` is new), and a percentage is **of the trip price only** — which matches
  the deal, read out of `tp-store.js` by `TP-43` as `total = unit * pax + addons - credit`.
- **A refusal is reported on the quote, never thrown.** `GET /programmes/:slug/quote` and
  `POST /quotes` answer `voucher: { code, applied, refusal, discountMinor }`, so a visitor who
  mistypes a code sees the trip's real total **and** why the code did not work. A 422 would leave
  the page with neither. The six reasons are one published list — `VOUCHER_REFUSALS` derived from
  `VOUCHER_PROBLEMS` — which the contract's enum, the generated client and the website's message
  map all read, so none of them can drift.
- **`AgreedQuoteQuery` gained a fifth ordered check, ahead of the total, and it was decided by
  watching it the other way round.** A code that runs out between the quote and the booking makes
  the price go up, so the total comparison fired first and answered `QUOTE_CHANGED` — *"the price
  has changed"*, which is true and tells the visitor nothing they can act on. It now answers
  `VALIDATION_FAILED` naming `voucher` and the reason, with a fresh quote to accept. The condition
  compares against **what the stored quote made of the code**, not just what today's does: a code
  that was already refused when the price was agreed changed nothing, and refusing that booking
  would refuse a visitor who was shown the full price and accepted it.
- **The use is spent inside the booking's own transaction, under `FOR UPDATE`** — `TakeSeatsCommand`'s
  argument, for the same reason: "the first 100 bookings" is a promise with money behind it. The
  voucher is re-read there rather than trusted from the quote, because a quote lives half an hour
  (`TP-369`) and the last use can go inside that.
- **`ReleaseVoucherOnCancelJob` consumes `event.BookingCancelled`.** `TP-92` built the bus and
  deliberately published nothing; `TP-76` made this the first event anything sends; this is the
  first thing on the other end. Deleting the redemption row is what makes it idempotent, which a
  handler has to be — pg-boss delivers at least once. It is a **job and not the planned
  `listeners.ts`**: `TP-92` made `@Job(eventQueue(…))` the one way anything consumes an event.
- **`codes.controller.ts` was planned and is not built.** `POST /codes/validate` would answer "yes"
  and leave the page to work out what the code was worth — which is the one thing the frontend may
  not do. The quote answers both questions in one request.
- **The website shows six messages where the prototype shows one.** `promoBad: 'That code is not
  valid.'` is not an answer to somebody holding a code whose date they can read. The arrangement is
  the prototype's own — a closed "Have a promo code?" that opens a box with Apply — and the box
  keeps a refused code so a typo can be corrected rather than retyped.
- **Watched failing, five times.** Deleting `FOR UPDATE` → the race test red (3 redemptions where 1
  is allowed); removing the voucher-before-price check → 1 integration test red (409 for 422);
  keeping the redemption row instead of deleting it → 2 red; dropping the cap on the discount → 3
  unit and 1 integration test red; unwiring the listener from `PromotionsModule` → 1 unit test red,
  naming the queue. All five restored, all green.
- **Seen running.** All five seeded codes asked of the real API on `luxaswan5` at $1,380:
  `TP-WELCOME10` 10 % → **$1,242, deposit $248**; `TP-FRIEND75` → $1,305; `TP-RAMADAN15` and
  `TP-SPRING05` **inactive**; `TP-NILE250` **expired**; an unknown code **not_found** — each with
  the full price still in the answer. Then the whole of criterion 3 through the real bus: booking
  `TP-LUXA-2024` at $1,242 with a redemption of $138 and `used_count` **214 → 215**; the hold moved
  a minute into the past; the worker logged `Running 7 job handlers: … event.BookingCancelled`,
  released the hold, and the handler answered
  `Booking TP-LUXA-2024 was cancelled (hold_expired), so its voucher use was given back` — leaving
  **no redemption row and `used_count` back at 214**. Reseeded afterwards; the page renders "Have a
  promo code?" in English and «لديك كود خصم؟» in Arabic with no leaked key.
- Checked: **1,353 api tests (+27)**, 22 shared, **222 integration (+19)**, **325 frontend (+25)**,
  `depcruise` clean (323 modules, 1,087 dependencies), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` with all seven routes, and both contract halves regenerated —
  `website.json` went from 29 models to **30**, with `QuotedVoucher` in it.

**`TP-46` found two things about the tests themselves**

- **A concurrency test through `POST /bookings` cannot see the voucher lock at all**, and the first
  version of it passed with `FOR UPDATE` deleted. `TakeSeatsCommand` locks the **departure** row
  first, so six bookings onto one departure are already serialised by the seat lock and the voucher
  is never read concurrently. Two bookings on *different* departures share no such lock, and an
  `all`-scoped code is exactly what two unrelated bookings reach for at once — so the racers book
  with **no date**, which is the cheapest way to have no departure in the way. Then the broken
  version fails every run. This is `TP-99`'s and `TP-101`'s lesson for the third time: **a
  concurrency test that has not been watched failing is decorative.**
- **A clamp hides a broken release, so the test had to start from two uses.** "Changes nothing the
  second time the same event arrives" was written from `usedCount: 0`, where `Math.max(… - 1, 0)`
  keeps the answer at 0 whether the row was deleted or not. From **two** — which is where a real
  voucher is, because other people have used it — a handler that decremented on every delivery
  reads 1 instead of 2, and the test goes red.
- And one about the messages: **`messages.spec.ts` cannot see a key built from a variable.** The
  component writes `t(voucherMessageKey(refusal))`, which is neither a literal nor a template, so
  the catalogue guard is blind to all six keys and a missing one would print
  `booking.voucherExpired` on a live page in the one language nobody checked. The map is data, so
  `voucher.spec.ts` reads it against both catalogues directly — a better check than any text scan.

**And one gap in `docs/DECISIONS.md` itself: `D50` and `D51` were never added to its index.**
Fixed here with `D52`, since this task was editing the file anyway. The index is the first thing
anybody reads and two decisions were invisible from it.

**`TP-47` join the waitlist (2026-12-23) — `TP-6` is finished, and the dead end `TP-42` left is closed**

`UC-B07`, the last story of the booking epic. A date the party cannot book is no longer a button
that does nothing: it opens the prototype's own panel, and one entry per address per departure is
stored with the unique index as the check. **1,370 api tests, 242 integration, 340 frontend.**

- **The waitlist opens for any date the party cannot have, not only a literally full one**, and
  that is the whole of the broadening. `TP-42` left a party of four looking at a date with two
  seats being told "Only 2 seats left" by a disabled button — the trip runs, they want it, and the
  site offers them nothing. `waitlistJoinProblem` therefore reads `dateHasRoomFor`, the same rule
  `fitsGroup` is computed from, so **the ceiling is the lower of the seats left and the booking
  maximum** and the page never compares `seatsLeft` itself. The prototype's own reminder loop says
  the same thing from the other end: `pxRemind` skips any entry whose `pax` exceeds `dep.left`, so
  it already knew a waiting party is measured against the seats and not against "full".
- **The closed check comes before the seats check, and only a wrong test made that look arbitrary.**
  Swapping the two **passed**, three runs out of three — because both fixtures used a closed date
  that was *also* full, where the seats branch is false either way. The unit fixture now asserts
  `{ seatsLeft: 8, status: 'closed' }` and the integration fixture's closed departure has **every
  seat free**; both then failed under the swap. Seen running afterwards on the real API: a closed
  date with 16 free seats answers `DEPARTURE_CLOSED`, not `WAITLIST_NOT_NEEDED`. Telling somebody
  there is room on a date nobody can book sends them back to a button that will refuse them.
- **The duplicate is caught by a unique index, not by a query** — `@@unique([departureId, email])`,
  which `waitlist_entries` has never had although criterion 3 is exactly that. The insert *is* the
  check (`payment_events.provider_event_id`, `TP-101`), so two taps at once cannot write two rows:
  the loser catches `P2002`, re-reads, and answers the entry that exists. **Watched failing**:
  removing the catch turned **6 integration tests** red.
- **An entry taken off the list comes back, and its stale offer is cleared.** `alreadyWaiting`
  covers `waiting`, `offered` and `booked`; `expired` and `removed` are somebody who should be able
  to ask again. Reviving writes the new party and language **and nulls `offeredAt` and
  `offerExpiresAt`**, because `TP-78` reads those to decide who has already been offered a seat —
  leaving them would make a fresh entry look like one that had its chance. Watched failing: not
  clearing them turned 1 integration test red.
- **The email is required and the phone is extra**, where the prototype has one field reading
  "WhatsApp number or e-mail". Criterion 2 offers the seat **by email**, `waitlist_entries.email`
  is NOT NULL, and WhatsApp is `v1.4.0` — so an entry with only a number could be offered nothing
  at all. Both are normalised by `modules/customers`' own rules, so `Nadia.Farouk@Example.COM`
  and `NADIA.FAROUK@example.com` are one person and `01001234567` is stored as `+201001234567`.
  Watched failing: dropping `normalizeEmail` turned 1 integration test red.
- **No queue position is published.** `waitlist-entry.response.dto.ts` carries the entry's id and
  the date and nothing else: `TP-78` offers a freed seat to whoever still *fits*, so a party of
  six is not third in line behind two couples — it is not in that line at all. A number would be a
  promise nothing keeps.
- **`customerId` stays null.** The website is anonymous and nothing reads the column; filling it
  would mean this module asking `customers` who an address belongs to, which is the
  account-enumeration question `TP-44` already refused to answer in public.
- **`POST /waitlist` is rate-limited per IP**, the API's own configured number. It is the first
  public endpoint whose entire purpose is to store an address the product will later email, so
  without it the list is a mailbox anybody can stuff. Watched failing: removing the guard turned
  1 integration test red — and it then fired for real during the live walk-through, 429 with
  `retryAfterSeconds: 900`, which is the finding below.
- **Seen running**, the API and the website both on the host against the Docker PostgreSQL. One
  seat left on `luxaswan5`'s 26 Dec: the date renders **"Only 1 seat left · Join the waitlist"**
  in English and **«مقعد واحد فقط متبقٍ · انضم للانتظار»** in Arabic, as a live button with no
  `disabled` attribute, and a party of four joining writes one row — `nadia.farouk@example.com`,
  `+201001234567`, `pax 4`, `waiting`, `customer_id` null. The same address in another spelling
  answered the **same `entryId`** with `alreadyWaiting: true` and wrote nothing. A date with room
  answered `WAITLIST_NOT_NEEDED`, a date with no departure `NOT_FOUND`, a bad address
  `VALIDATION_FAILED` with `D51`'s one shape, and a closed date with every seat free
  `DEPARTURE_CLOSED`. Removing the entry and asking again revived **the same row** at
  `pax 2`, `locale ar`, `waiting`, with the offer fields cleared. Reseeded afterwards: 487
  departures, 0 closed, 0 waitlist entries.
- **Criterion 2 is not met and is not pretended to be.** Offering a freed seat by email is
  `TP-78` (`UC-J03`), its own story with its own four sub-tasks, ranked after `TP-52` — and
  nothing in this product can send an email yet (`D15` chose Resend, `TP-53` is unbuilt, there is
  no notifications module). The sequence diagram has always had that job reading
  `BookingCancelled`, which `TP-76` publishes and `TP-46` already consumes. Said on the issue.
- Checked: **1,370 api tests (+17)**, 22 shared, **242 integration (+20)**, **340 frontend
  (+13)**, `depcruise` clean (329 modules, 1,116 dependencies), `typecheck` 5/5 both sides, `lint`
  and `format:check` clean, `next build` with all seven routes, and both contract halves
  regenerated — `website.json` went from 13 paths to **14** and from 30 models to **31**, with
  `POST /waitlist` and `WaitlistEntry` in it.

**`TP-47` found three things, and one of them was on a live page in English**

- **"Only 1 seats left."** Step one has said that since `TP-42` — `onlySeatsLeft` and
  `fillingFast` both take a count and have no singular — while the programme page has had
  `seatsLeftOne` since `TP-35`. Two screens show the same number and only one of them can count.
  Fixed here rather than filed, because it is two keys and a ternary in a file this task was
  already editing and it reads wrongly in both languages. **Arabic's dual is still not handled**
  by either screen: `{count}` with 2 wants مقعدان, and neither `seatsLeftMany` nor `onlySeatsLeft`
  can say it. That is ICU plural syntax and a change to the catalogue guard, so it is noted and
  not done.
- **Five requests per IP in fifteen minutes is the sign-in number, and a refusal spends one.**
  The live walk-through hit 429 after six calls, four of which were refusals telling me something
  true. A visitor who is twice told there is room, mistypes an address once and then joins has
  used four of five — and on hotel Wi-Fi the five are shared by the whole hotel. This is **`D19`
  open item 1**, already on the register as the founder's number to set, with a second route as
  evidence for it rather than a new paragraph with no owner. It is configurable
  (`RATE_LIMIT_IP_MAX`) and was not quietly raised.
- **`tsx` cannot start this application, and the error reads like the import fault this file keeps
  warning about.** `npx tsx src/main.ts` fails with `Nest can't resolve dependencies of the
  HandleWebhookCommand (?, Symbol(PaymentGateway))` — which is exactly what an erased
  `import type` produces, and is why it is worth writing down that it is **not** one. esbuild does
  not implement `emitDecoratorMetadata`, so every injected class is `undefined` at runtime. The
  ways to run the API are `pnpm dev` (`nest start`), or `pnpm build` then `node dist/main.js`,
  which is what the walk-through above used.

**`TP-103` the email outbox and its templates (2026-12-23) — the first thing this product can send**

`D15`'s own follow-up 3, and the prerequisite `TP-53` was ranked *behind*. Nothing here could send
an email: no notifications module, no outbox table, no mail client. Now a message is a row written
in the same transaction as the thing that caused it, six React Email templates render it in English
and Arabic, and the worker sends it with retries. **1,476 api tests, 43 shared, 254 integration.**

- **`TP-53` cannot be built without this, and the backlog had them the wrong way round.** The same
  shape as `TP-46`/`TP-41` on 2026-12-17: the story that needs the mechanism was ranked ahead of
  the mechanism. `TP-103` was moved ahead of `TP-53` rather than `TP-53` being built against an
  outbox that does not exist.
- **The row is written in the caller's transaction and sends nothing.** That is the whole of `D36`'s
  outbox and the reason for the split: a send inside the transaction could succeed and then be
  rolled back — an email about a booking that does not exist — or fail and roll back a booking
  somebody has paid for. Neither is recoverable; a row waiting to be sent is. Watched: a caller
  that throws after `notify` leaves **no row at all**.
- **Nothing here stops the same message being written twice, on purpose.** Whether a confirmation is
  owed is the caller's question: `TP-101` already ignores a repeated webhook by its
  `providerEventId`, and `TP-53`'s reminders are kept to one each by `BalanceReminder`'s own
  `@@unique([bookingId, kind])`, which has been in the schema since `TP-88`. A guard here would be
  a second opinion about a rule somebody else owns — the fault this file has now recorded six times.
- **The dispatcher claims before it sends, in one statement.** `UPDATE … WHERE id IN (SELECT …
  FOR UPDATE SKIP LOCKED) RETURNING`, which counts the attempt in the same write. `D13`'s argument
  applied again: a read-then-write dispatcher is right with one instance and **silently wrong with
  two**, and silently wrong here is a customer receiving their confirmation twice. Watched failing:
  replaced with read-then-write, two dispatchers racing over six messages sent **eight**.
- **Delivery is at least once and never exactly once**, and that is a property of the world: a
  provider can accept a message and the write that records it can then fail. Sending twice is a
  nuisance, losing it is a customer who paid and heard nothing, so the trade is made in that
  direction and written in the file rather than discovered later.
- **Four attempts — 1 minute, 5, 15, then `failed`.** Not "keep trying": a message that has failed
  four times over a quarter of an hour is not failing because of a bad minute, and going on buries
  the real failure. `failed` is a row somebody can see. The attempt is counted **before** the send,
  so a message that crashes the worker is not retried for ever. Watched failing: removing the
  increment turned **5 integration tests** red.
- **With no transport configured nothing is claimed at all.** CI configures none, and a clone that
  copied `.env.example` as it stands has none either — claiming would spend all four attempts within
  fifteen minutes and mark every waiting message `failed`. The API starts, the row is still written,
  and the dispatcher reports `skipped`. Watched failing: 1 integration test.
- **The language is decided when the row is written, not when it is sent.** A customer who changes
  their preference between booking and the job that mails them still gets *that booking's*
  confirmation in the language they booked in.
- **Three of the six templates are the prototype's own words**, read out of `seed-db.json`'s `notes`:
  "Booking confirmed · TP-CAIR-3263" / «تم تأكيد الحجز», "Your balance is due soon" / «باقي المبلغ
  مستحق قريبًا» and its `due` twin, and the receipt. `sign_in_link`, `seat_available` and
  `hold_expired` have no prototype copy at all and are ours — the prototype has **no email**, only
  in-app notes, and no sign-in screen either (`D44`).
- **One `balance_due` template with a `kind`, not two files.** `BalanceReminder` has had
  `soon` and `due` since `TP-88`; the difference is a sentence and a date, and two files would be two
  things to keep saying the same thing. A test asserts they really do read differently.
- **The plain-text part is derived from the HTML**, never written twice. A text alternative somebody
  forgot to update is worse than none, and a message with no text part scores worse with every spam
  filter there is.
- **Staging is on SMTP to Mailpit and that is a requirement, not a saving.** `CLAUDE.md` says staging
  never holds real personal data, and an environment that *can* email a real customer is one that
  eventually does. `compose.prod.yml` gained a Mailpit behind a `mail` profile that **`.env.staging`
  switches on with `COMPOSE_PROFILES`** — so the difference between the two environments stays in the
  env file, where every other difference is, and `deploy.sh` needs no flag. Its page is published on
  **the loopback only**: Mailpit has no password and its inbox is every message the product has sent,
  so it is read through an SSH tunnel (`infra/README.md` item 8).
- **No mail check on `/health`.** That endpoint's own rule is that it reports only what it actually
  contacted, and neither transport can be contacted cheaply on a path a balancer polls every few
  seconds. The outbox row is the signal: a message that is not `sent` is the thing to look at.
- **`['en', 'ar']` had been written out by hand in four backend files** — two request DTOs, the
  programme search and the programme response. `@tourpass/shared/i18n/language.ts` is the one list
  now, with `formatMoney`, `formatDay` and `formatCount` beside it, because an email has no screen:
  the server writes the final text, so the server does the formatting every page does. The website
  keeps its own copy and that is the architecture — the two workspaces share no code by design — so
  each side's spec pins the exact strings and a drift is visible rather than found by a customer.
- **Seen running**, the real worker on the host against the Docker PostgreSQL and Mailpit. It logs
  `Running 8 job handlers: … dispatch-outbox` where it logged seven; two messages written straight
  into the table were claimed by the cron at **10:22:13** — `Outbox: 2 claimed — sent 2, failed 0` —
  and both are in Mailpit, each row `sent` with the server's own message id. The Arabic one is
  `lang="ar" dir="rtl"`, «تم توفر مقعد في تاريخك», «مرحبًا عمر،», `٢٦ ديسمبر ٢٠٢٦`, `٤` seats; the
  English one `$1,380`, `$276` paid, `26 December 2026`. Cleared afterwards: 0 outbox rows, 0
  messages in Mailpit.
- Checked: **1,476 api tests (+106)**, **43 shared (+21)**, **254 integration (+12)**, 340 frontend
  untouched, `depcruise` clean (**365 modules, 1,235 dependencies**), `typecheck` 5/5, `lint` and
  `format:check` clean, both compose files valid with and without the `mail` profile, and the
  contracts regenerated and **unchanged** — this task adds no HTTP at all.
- **Nothing calls `notify` yet** — `TP-53` is the confirmation, `TP-78` the waitlist offer, `TP-425`
  the sign-in link — and that is on the issue, the same as `TP-370`, `TP-99` and `TP-100` before it.

**`TP-103` found a defect that had silenced a job for two nights, and it was in the platform**

- **`JobRunner` handed every scheduled job `null`, so no handler's default parameter ever applied.**
  pg-boss stores `data: null` for a job with no payload, the runner passed `job.data` straight
  through, and a default parameter applies to `undefined` **only** — so
  `run(now: Date = new Date())` was called with `null` and threw on the first use of `now`.
  **`expire-quotes` had failed that way on both of the two nights it had ever run**, 22 and 23
  December at 03:20 UTC, deleting nothing, with the identical `TypeError` in `pgboss.job.output`
  and nothing anywhere saying so — the sweep is documented as not load-bearing, so its silence
  looked exactly like success. One `?? undefined` in the runner fixes every present and future
  handler; `job-runner.spec.ts` now asserts that a job with `data: null` lets the handler's own
  default apply, and was watched failing with the old line put back. **Found by running it**, which
  is the only thing that could have found it: every unit test of those jobs passes a date in.
- **Prettier had never seen a `.tsx` and the backend had never had one.** `pnpm format` globbed
  `{ts,mts,mjs,json,md}`, so all seven templates were formatted and checked by nothing. ESLint
  *does* lint them — proved by planting an unused variable and watching it reported — but its
  Nest rule block matched `**/*.ts` alone, so the app's own rules did not reach the app's own
  files. Both widened. The same shape as `TP-455`'s "the website said it had tests": a checker that
  cannot see a file reports nothing and looks like a pass.
- **`pnpm typecheck` is three `tsc` runs and `tsc -p tsconfig.json` is only the first.** Setting
  `jsx` in `tsconfig.json` left `tsconfig.tools.json` — which covers `test/` and `scripts/` — still
  reporting `TS6142: --jsx is not set` for every template the integration suite imports, and the
  direct `tsc` call I had been running after each file was green throughout. **Run the command CI
  runs**, which is this file's own recurring lesson about turbo and `DATABASE_URL`.
- **An Arabic email was mixing two digit systems**, found by reading one that had been delivered:
  the date said `٢٦ ديسمبر ٢٠٢٦` and the seat count beside it said `4`, because one went through
  `Intl` and the other through `String()`. `formatCount` is the fix and a test pins both languages.
  The greeting had the same shape of fault — `مرحبًا عمر,` with a Latin comma — so it is one line
  per language with the name inside it rather than `{greeting} {name},` assembled in JSX.
- **`kill` in this shell does not stop a backgrounded Node process and `pkill` does not exist**, so
  two stale workers ran for half an hour against a `dist` I had already rebuilt — one of them
  logging the success I was looking for into a log file I was not reading, while the other went on
  throwing the `null` TypeError into `pgboss.job`. Stop them with PowerShell
  (`Get-CimInstance Win32_Process … | Stop-Process`) and check nothing is left before reading a log
  as evidence.

**`TP-53` the confirmation, the receipt and the reminder (2026-12-23) — the first email a customer
of this product will ever get**

`UC-B14`, and the whole of `TP-9`. `TP-103` built the outbox, the six templates and the sending;
what was missing was anything that writes a row. Now a confirmed deposit writes one, a later
payment writes a receipt instead, a balance falling due writes a reminder nobody gets twice, and a
bounce comes back through a signed webhook. **1,506 api tests, 272 integration, 43 shared.** The
rulings are `D53`.

- **It is a call inside the transaction and not an event, and that is the decision.** `TP-92`'s bus
  declared `BookingConfirmed` and `PaymentSucceeded` and published neither, and the sequence
  diagrams draw an arrow from the event to the mailer — so the event looked like the settled
  answer. **pg-boss delivers at least once**: a handler that writes an outbox row can be handed the
  same event twice and write two confirmations, and nothing in the row tells the second apart from
  a genuinely separate email. The confirming transaction is **already guarded**
  (`payment_events.provider_event_id`, `TP-101`), so a row written inside it is written exactly
  once or not at all. The two event names stay declared and unpublished, with their comments in
  `@tourpass/shared` now saying why instead of implying a wiring job nobody did.
- **Which email depends on the booking, not on the amount.** The event that *confirms* writes
  `booking_confirmed`; any later payment on an already-confirmed booking writes `payment_receipt`.
  A second "booking confirmed" for a trip somebody has already been told is confirmed is the one
  email that makes a product look broken.
- **A defect came out of reading it, and it had money attached.** A balance payment's webhook
  answered **409 and credited nothing** — `assertBookingMove` refuses `confirmed → confirmed`, and
  a balance payment arrives at a booking that is already confirmed. The provider had taken the
  money, `paid_minor` was never credited, the `Payment` row rolled back to `pending`, and Paymob
  would have retried for ever. **Nothing had ever sent that second callback**: `TP-45`'s own suite
  starts a balance payment to check it is *called* a balance and stops there. Watched failing first
  — `expected 409 to be 200` — then fixed in the one place that decides it.
- **The reminder is a sweep, because nothing happens at the moment a balance falls due.** There is
  no request, no callback and no state change to hang a publish on. `send-balance-reminders` runs
  daily and is in `SCHEDULED_QUEUES`, not `SWEEP_QUEUES`: nothing else chases a balance, so if it
  does not run nobody is asked for the money.
- **Its "once" is `balance_reminders`'s unique index, not a query.** `@@unique([bookingId, kind])`
  has been in the schema since `TP-88` with nothing writing to it; the insert is the check and
  `P2002` means somebody else sent it — the same shape as `payment_events.provider_event_id` and
  `waitlist_entries`'s pair.
- **Only `confirmed` bookings are reminded**, which is narrower than the prototype's `pxRemind` on
  purpose. A `held` booking has paid no deposit and a `pending_payment` one is mid-checkout;
  asking either for a balance chases money against a booking that may be cancelled within the hour.
- **`reminderDays` is read live from the programme and `balanceDueOn` from the booking.** The date
  the balance falls due is a **term of the agreement** and was snapshotted when the booking was made
  (`D7`); how many days before it we choose to write is an operating preference that should change
  the next reminder with no migration.
- **Every link in an email comes from `PUBLIC_APP_URL`**, a third public address beside the API and
  the website, with no production default and a refusal to start on a localhost value outside
  development. An email outlives the deploy that sent it, so a hard-coded host is a dead link in
  somebody's inbox for ever.
- **The bounce is signed, not authenticated** — `/api/v1/webhooks/resend`, the same argument as the
  Paymob callback. A forged bounce would mark a real customer's address dead and silence every
  email they are owed, so **with no secret configured the endpoint refuses everything**. The scheme
  is Svix's, which Resend uses, hand-rolled over `node:crypto`, and **Svix publishes a test vector
  which the spec asserts** — so it is checked against the scheme's author rather than against
  itself, one better than `TP-100`'s Paymob HMAC, whose field order came from two third-party SDKs
  that happened to agree with each other. It is matched by `provider_message_id`, which is the only
  thing of ours a bounce carries and which `TP-103` wrote a comment about and never read.
- **200 to anything it verified**, including an event we do not act on and a bounce about a message
  we have no record of — two environments sharing one Resend account is the ordinary cause of the
  second, and anything else makes Resend retry for ever a callback nothing can act on. Only a bounce
  is recorded: an open or a click would turn the outbox into a tracking table nobody asked for (Law
  151 of 2020), and a spam complaint is a different fact that `outbox_status` has no member for.
- **Watched failing, five times.** The `confirmed → confirmed` fix reverted → `expected 409 to be
  200`; the email call removed from `ApplyPaymentEventCommand` → **10 integration tests** red;
  `if (payment.confirmedNow)` forced true → 1 red, the receipt one; `balanceReminder.create`
  removed → **2** red; the signature refusal skipped → **2** red, the unsigned and the forged. All
  five restored, all green.
- **Seen running**, the real worker and the real API on the host against the Docker PostgreSQL and
  Mailpit. The worker logs `Running 9 job handlers: … send-balance-reminders` where it logged
  eight. Booking `TP-ABUS-4471` (two adults, `abusimbel`, 28 Dec, $190) was made through the API,
  the deposit paid and the webhook fired: `confirmed`, `deposit_paid`, and **one `pending` outbox
  row** carrying `tripUrl: http://localhost:5173/trips/TP-ABUS-4471` from `PUBLIC_APP_URL`. The
  dispatcher's cron fired on its own a minute later — `Outbox: 1 claimed — sent 1, failed 0` — and
  Mailpit held *Booking confirmed · TP-ABUS-4471*, `$190` / `$38` / `$152`, with the plain-text part
  derived from the HTML. Then the reminder job twice: `1 bookings read — 0 due soon, 1 due now, 0
  already reminded`, then **`0 due now, 1 already reminded`** — one `balance_reminders` row, one
  email. Then the balance: **200**, `paid`, `paid_minor 19000`, outstanding **0**, and a
  `payment_receipt` — *Payment received · $152* — not a second confirmation. Then three bounces at
  the webhook: signed → **200** and the message `bounced` with `last_error:
  bounce:Permanent/General`; unsigned → **403 `incomplete`**; wrong key → **403 `bad_signature`**.
  Reseeded and the outbox emptied afterwards.
- **The new index was measured, not asserted.** `(to_email, status)` is how staff find out that a
  customer stopped receiving anything, and on a three-row table the planner correctly ignores it —
  which proves nothing either way. Loaded to 20,000 rows and `ANALYZE`d, the plan is
  `Index Scan using outbox_messages_to_email_status_idx`; the rows were then deleted.
- Checked: **1,506 api tests**, 43 shared, **272 integration**, 340 frontend untouched, `depcruise`
  clean (376 modules, 1,287 dependencies), `typecheck` 5/5, `lint` and `format:check` clean, and the
  contracts regenerated and **unchanged** — the Resend controller is `@ApiExcludeController()`,
  because the admin document is a map of the back office and a provider's callback is not part of
  any portal's public surface.
- **Two criteria are not fully met and both are said on the issue.** Criterion 1 asks for the
  confirmation *"with the invoice"*: that is `TP-371` (`D31 §3`), an invoicing module with a
  submission port, because `D11` may require every sales invoice to go to the ETA portal. Criterion
  3's *"staff can see it on the customer"* is half met — the bounce is recorded and indexed by
  address — and the screen that shows it is `TP-11`, which does not exist.

**`TP-53` found three things, and one of them had leaked across four test files**

- **Three existing suites were creating outbox rows and cleaning up none of them.** The full
  integration run failed one test in `email-outbox.int-spec.ts` while both files passed alone, and
  the database had **24 leftover `sent` rows**. Confirming a payment writes a message now, so
  `pay-the-deposit`, `expire-holds` and `paymob-webhook` create rows they never used to — and the
  dispatcher claims **everything due, by design** — so that suite's counts had quietly become a
  function of which files had run before it. The same shape as `TP-92`'s dead-letter queue, where a
  test consumed a production queue. **A suite cleans up what it creates**, and the comment in all
  three says so.
- **The plan had nine integration tests the repository already has**, and two more under names
  nothing was built as (`booking-flow` → `book-a-trip`, `seat-lock` → `seat-locking`). Eleven of 22
  files were therefore invisible from `structure.txt`, which is the one place that says what the
  test suite is meant to cover. Fixed here rather than filed: it is eleven lines in a plan file, and
  the next session reading it for "what has no test" would have drawn the wrong conclusion from it.
  **`balance.ts` was already planned** — *"Amount owed, due date and reminder kind"*, which is
  exactly what this task built — so the file was renamed from `balance-reminder.ts` to the planned
  name rather than the plan being bent to it. Two files called `balance.ts` and
  `balance-reminder.ts` holding half the same rules each is how a rule ends up in two places, and
  this file has recorded what that costs six times.
- **`node dist/worker.js` does not load `.env`, and nothing in this repository does.** `pnpm dev`
  goes through `nest start`, and the integration suite loads `backend/.env` itself; a plain `node`
  run gets `DATABASE_URL: expected string, received undefined` from the config schema, which reads
  exactly like a broken environment rather than an unloaded file. **`node --env-file=../../.env
  dist/worker.js`** is the way to run either process from a build, and it is worth knowing before
  concluding that a deploy is misconfigured.

**`TP-425` a forgotten password is a code (2026-12-24) — the link `D44` held back for five days**

`UC-B16`. `POST /auth/password-reset` emails six digits, `POST /auth/password-reset/confirm`
spends them, and the sign-in page has the link it has been missing since `TP-272`. **1,543 api
tests, 285 integration, 403 frontend** — 109 of those in `apps/dashboards`, which had 46. The eight
rulings are `D54`.

- **`D44`'s own follow-up is the reason this is a story at all.** It reads *"a 'forgotten password'
  link that is shown only once `TP-425` can send"*, and `sign-in-page.spec.tsx` had a test
  asserting the link's **absence** — `expect(html.toLowerCase()).not.toContain('forgot')`. That
  test is now its opposite, asserted by the address it goes to and not only by its words.
  `TP-103`'s outbox and `TP-53`'s dispatcher are what made it sendable.
- **Six digits in the body, never a link that resets.** A link carrying a token resets the password
  of anybody who can read the mailbox with one click, and gets copied into chat messages and bug
  reports with the token inside it. The email's button carries only the **address of the form**,
  and a test asserts the code is not in the URL.
- **The schema's own comment about the column was false and is corrected.** `login_tokens.token_hash`
  claimed *"a leak of this table signs nobody in"* — true of a long random token, false of a fast
  hash of six digits, which is a 10⁶ search anybody finishes in seconds. It is argon2, and
  `attempts` (new) is what makes a short secret safe at all: fifteen minutes, five wrong guesses,
  and only the newest code works.
- **Asking answers 204 whatever happens, and the three-per-quarter-hour cap is silent.** Any
  difference between an address with an account and one without turns the form into a way of asking
  which addresses have booked a trip to Egypt (Law 151 of 2020). So the screen says *"if that
  address has a TourPass account"* and never *"we have sent"* — and `forgot-password-page.spec.tsx`
  **asserts that hedge in both languages**, because it is exactly the wording somebody improves away.
- **The code is verified before its state is read, and that order is the whole of criterion 4.** A
  stranger typing `000000` at an address whose code has lapsed is told nothing; somebody who typed
  the right six digits has proved they can read the email and is told `expired`, `already_used` or
  `too_many_attempts` in `D51`'s one shape. The frontend's `resetCodeMessageKey` turns each into a
  different sentence, because three of the four end in "ask for a new one" and one means "check the
  digits".
- **`RESET_CODE_INVALID` is corrected from 400 to 401.** A well-formed request carrying a credential
  that does not check out is not a malformed request — and `ApiProblemResponses` has no
  `badRequest`, which is the API telling you the code was registered wrongly rather than a gap.
- **Every session dies and none is started.** Somebody resetting a password often thinks another
  person has it, so leaving that person's phone signed in would make the reset theatre.
  `SessionService.revokeAllFor` has carried the comment *"called when a password changes"* since
  `TP-95` with nothing calling it; this is the caller. It is called **after** the transaction, not
  inside it: revoking is an `UPDATE` over every session the customer has, and holding those rows
  while the password is written makes two ordinary operations wait on each other.
- **Two public routes, and `/reset-password` is pinned on both sides.** It is the address the
  emailed button opens, so it stands alone and asks for the address as well as the code; the
  backend builds the button from `PUBLIC_APP_URL` and the two workspaces share no code by design,
  so each spec pins the string and a rename fails there rather than in somebody's inbox.
- **`AuthCard` is the second and third use, not an abstraction before one.** The frame — one
  column, 390px up, the language switch above everything — was inside `sign-in-page.tsx`; three
  pages now wear it, and the three pages are a dozen lines each.
- **Watched failing, seven times.** Reading the state before verifying the code → 1 integration
  test red; `revokeAllFor` removed → 1 red; an unknown address throwing instead of answering like a
  wrong code → 1 red; the attempt counter removed → 1 red; the cap forced off → 1 red; a class the
  stylesheet does not declare → 1 red; a stylesheet that is not there → 1 red. The link taken off
  the sign-in page turned 2 red, a reason with no Arabic words turned 2 red across two specs, and
  the hedge "improved" into *"we have sent a code"* turned 2 red. All restored, all green.
- **Seen running**, the API and the worker on the host and the client dashboard's dev server on
  5273, against the Docker PostgreSQL and Mailpit. Two devices signed in; a code asked for as
  `NADIA.Walkthrough@Example.COM`; **one outbox row and none at all for an address with no
  account**; the dispatcher's cron fired on its own at 12:27:24 — `Outbox: 1 claimed — sent 1,
  failed 0` — and Mailpit held *Your password reset code*, `928506`, with the button pointing at
  `http://localhost:5173/reset-password`. Then `000000` → a **bare** 401 with no `details` and
  `attempts` 0 → 1; the real code, at a third spelling of the address → **204**; both devices
  **401 while still holding their cookies**; the old password 401 and the new one 200; the same
  code again → `already_used`. The dev server was then asked for the router and the page modules
  it actually serves, and both carry the new routes. Cleaned up afterwards: the walkthrough
  customer, its sessions, tokens and outbox rows deleted, Mailpit emptied, 25 customers and 0
  tokens left, and all three processes stopped.
- Checked: **1,543 api tests**, 43 shared, **285 integration + 1 todo** across 23 files, **403
  frontend** (50 shared, 32 ui, 212 website, 109 dashboards), `depcruise` clean (383 modules,
  1,324 dependencies), `typecheck` 5/5 both sides, `lint` and `format:check` clean, `next build`
  and all three `vite build`s passing, and both contract halves regenerated — `client.json` went
  from 5 paths to **7** and from 6 schemas to **8**.
- **`D34` holds, measured on the built bundles.** The client bundle is 508 KB and carries these
  screens; the agent and admin bundles are 216 KB each and **contain the string
  `forgot-password` nowhere**.

**`TP-425` found a defect every test passed, and only running it could have found it**

- **An expired code could never be *told* it had expired.** A code is looked up by when it was made
  and stops working fifteen minutes later, and the lookup window was **the same fifteen minutes** —
  so a token fell out of the search at the instant it expired, nothing matched, and the caller got
  the bare refusal instead of *"that code has expired, ask for a new one"*. Ruling 4 of `D54` exists
  to give that answer and ruling 6 is what makes it reachable: `RESET_CODE_LOOKUP_MINUTES` is four
  times `RESET_CODE_MINUTES`, so a code is **recognised for an hour and works for a quarter of one**.
  Found by typing a real code into the running API an hour after asking for it.
  **Both specs had asserted the behaviour and both were fiction**: each back-dated `expiresAt`
  alone and left `createdAt` at now, a state the real path never produces, because the two move
  together. That is the test double that lies for the fourth time in this repository —
  `SessionMiddleware`'s request double, the Prisma error shape, `addon-quote`'s own unit test, this.
  The integration test back-dates both now and was watched failing against the old window; the
  unit spec asserts the window outlives the code. Then seen running: a code made half an hour ago
  answers `expired` to the right digits and **nothing at all** to `000000`.
- **The first version of that integration fix was still wrong, by one millisecond.** It back-dated
  by exactly `RESET_CODE_LOOKUP_MINUTES` and the filter is `gt`, so the token sat one instant
  outside the window and the test failed for a reason that had nothing to do with the code. Half an
  hour is the honest fixture: inside the window that recognises a code, outside the quarter-hour it
  works for.
- **`apps/dashboards` had no guard against a renamed stylesheet or an undeclared class**, which
  `@tourpass/ui` has had since `TP-272` and the website since `TP-455`. Vite generates
  `declare module '*.module.css'`, so any path type-checks and `styles.anything` is a string; this
  app has no build that would notice either. `styles.spec.ts` now asks both questions of every
  component, and was watched failing both ways.
- **ESLint caught a helper exported from a page**, and it was right to: `emailHandedOver` broke fast
  refresh, and the rule about what to believe from the router's state deserved its own file
  (`handed-email.ts`) rather than being a second export from a component module.
- **React 19 emits `inputMode` and `maxLength` verbatim in static markup**, the same way it does
  `autoComplete` and unlike `autoFocus`. Two assertions were wrong, not the page. And a prefilled
  value is **not** in static markup at all: `react-hook-form` writes a default into an uncontrolled
  input from its ref callback, which happens in a browser — so the prefill is tested as the pure
  function it is, and not as markup server rendering never produces.
- **Docker Desktop still cannot create a container with a bind mount from `D:`**, the same fault
  this file records from 2026-12-22: `docker compose restart client-dashboard` failed with
  `mkdir /run/desktop/mnt/host/d: file exists` and stopped the container it could not restart. The
  dashboard was therefore run on the host, which is the documented second way (`infra/README.md`),
  and the container is left stopped — `docker compose up -d client-dashboard` after a Docker
  Desktop restart is what brings it back. Nothing in the repository causes or fixes it.
- **And it landed red on CI for the project's own recurring reason.** The test pinning the emailed
  button's path read `process.env.PUBLIC_APP_URL`, which `backend/.env` sets here and CI does not
  — so the app fell back to its schema's development default and the test compared against an
  empty string: `expected 'http://localhost:5173/reset-password' to be '/reset-password'`. It asks
  the **running application** now (`api.get(ConfigService).publicAppUrl`), which is the rule being
  tested in the first place. Same shape as turbo stripping `DATABASE_URL`: **the local run was not
  the run CI does.**
- **The plan had the domain file as `reset-token.ts`** and every export in it says *code*. Renamed
  in `structure.txt` rather than in the code, with the reason on the line — the opposite call from
  `TP-53`'s `balance.ts`, where the plan's name was the better one.

**`TP-49` open my trip from the email link (2026-12-24) — the button every confirmation has
carried since `TP-53` now leads somewhere**

`UC-B10`, the first story of `TP-7`. `GET /api/v1/client/trips/:ref` and the page behind it: the
dates, everyone travelling, the extras bought, what has been paid, what is still owed and the day
the rest falls due. **1,557 api tests, 291 integration, 432 frontend.** The six rulings are `D55`.

- **The link was already in every email and led nowhere.** `tripLink` has been writing
  `${PUBLIC_APP_URL}/trips/<ref>` into the confirmation and the balance reminder since 2026-12-23,
  and its own comment said the page "does not exist yet (`TP-49`)". The integration test therefore
  **takes the reference out of the delivered email** rather than typing it in — the first thing in
  this repository to follow one of its own links.
- **The customer is part of the lookup, not a check after it.** `findFirst({ where: { ref,
  customerId } })`, so criterion 3 is the query having nothing to return rather than a comparison
  somebody could forget. **And the refusal is `404`, never `403`**: a 403 says *that reference
  exists and is not yours*, which is the guessing game `TP-41`'s random reference exists to close.
  The two refusals are asserted **against each other**, which is the only way to claim they are
  indistinguishable. The page folds `422` in with them for the same reason.
- **`cost_minor` is absent from the shape, not stripped by a caller.** The `#45` review found the
  public quote publishing every margin in the catalogue; a customer is no more entitled to it than
  a stranger. The fixture's add-on carries a **non-zero** cost on purpose, so the assertion means
  something, and it is asserted at both ends — the API's response and the rendered page.
- **Money is three figures from the server.** `outstandingMinor` comes from
  `booking/domain/balance.ts`; a page that subtracted for itself would be the frontend deciding
  money and a second copy of the rule.
- **Watched failing, five times.** Dropping `customerId` from the lookup → 1 integration test red;
  letting the cost out → 1 red; sorting the party by name → 1 red; reversing it in the page → 2
  frontend tests red; reverting the pipe's parameter name → 1 unit and 1 integration test red.
  **The sixth break was absorbed**, and that is worth more than the five: removing
  `@RequireActor('customer')` changed **nothing**, because `@CustomerId()` throws on its own — its
  comment has said since `TP-95` that a route which forgets the guard "fails closed", and this is
  the first time anybody checked.
- **Seen running**, the API and the worker on the host and the client dev server on 5173, against
  the Docker PostgreSQL, Mailpit and MinIO. An account registered, `TP-LUXA-8563` booked for two
  adults with a balloon on 2 Jan 2027, the trip read **`held` / `awaiting`** and **401 signed
  out**; the deposit paid and the webhook fired → **`confirmed` / `deposit_paid`, $1,500 total,
  $300 paid, $1,200 owed**, with the word `cost` nowhere in the body. The dispatcher's cron then
  sent *Booking confirmed · TP-LUXA-8563*, whose button read
  `http://localhost:5173/trips/TP-LUXA-8563` — and the page was rendered **from that live
  response** in both languages: `Confirmed · 2 January 2027 to 6 January 2027 · Nadia Farouk /
  Omar Farouk · One single room · $1,500 / $300 / $1,200 · due 24 December 2026`, and
  «مؤكَّدة · من ٢ يناير ٢٠٢٧ إلى ٦ يناير ٢٠٢٧ · ‏١٬٥٠٠ US$ · ‏١٬٢٠٠ US$» with no leaked key.
  Cleaned up afterwards: 25 customers, 73 bookings, 0 outbox rows, 0 stored quotes, Mailpit empty,
  and all three processes stopped.
- **`D34` holds, measured on the built bundles.** The client bundle is 536 KB and carries the trip
  route; the agent and admin bundles are 224 KB each and mention `trips/` **nowhere**.
- Checked: **1,557 api tests (+14)**, 43 shared, **291 integration + 1 todo (+6)** across 24 files,
  **432 frontend (+29)** — 50 shared, 32 ui, 212 website, **138 dashboards (was 109)** —
  `depcruise` clean (388 modules, 1,355 dependencies), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `client.json` went from 7 paths to **8** and from 8 schemas to **12**, with `Trip`,
  `TripAddon`, `TripTraveller` and `Translated` in it.

**`TP-49` found four copies of one rule, a seventh operation answering nothing, and a guard that
had never been checked**

- **`translatedOf` had four copies and two of them disagreed.** The function is in
  `@tourpass/shared` and its comment names the three defects it exists to prevent — `TP-33`'s empty
  city names, `TP-440`'s dropped place fields, `TP-43`'s thrown-away add-on extras, every one of
  them *a type that lied about the data, so the compiler could not help*. Two modules imported it;
  **three catalogue queries each declared their own**, and `list-programme-addons` read
  `text?.en ?? ''` where the other two checked `typeof`, so a number came through typed as a
  string. Mine would have been the fifth. **Sixth time** for this fault (`seatsFor`,
  `DEFAULT_CHILD_PCT`, the photo maps, `travellers-text`, `scheduleFrom`, this), and
  `translated-column.spec.ts` is the text guard that stops a seventh.
- **`checkout.controller.ts` had copied the booking reference's regex** that
  `domain/booking-ref.ts` owns, and mine would have been the third copy. Both read `BOOKING_REF`
  now: a controller with its own idea of the shape is a controller that can refuse references the
  booking module happily creates.
- **Seven operations answered a malformed parameter with `path: ''`.** `ZodValidationPipe` has
  `ArgumentMetadata` in its signature and ignored it, so for a bare-string schema — `@Param('ref')`,
  `@Param('slug')` on four website routes — zod's empty path went straight through and a client was
  told nothing about which parameter it meant. `D51`'s own subject, missed by `D51`'s own pass
  because **nothing had ever asserted a parameter's path**. The pipe had no unit spec at all; it
  has four now.
- **The contract builder refused a second `Translated`** — `Two different schemas are both called
  Translated. Give one of them another id.` — which is that guard doing exactly its job. The schema
  lived in `portals/website/shared/` and a second portal now answers with it, so it moved to
  `platform/http`, which both portals already import through. Eight importers, one line each.
- **`apps/dashboards` had no check that a key a screen asks for exists**, which the website has had
  since `TP-39` — added there after `booking.adultsMany` printed on a live page. This page is the
  first here to build a key from a variable (`` t(`trip.status.${trip.status}`) ``), which is
  exactly that shape. The guard is there now, and the three breaks it answers were measured: a key
  missing from **one** language is caught by "say the same things"; missing from **both** is caught
  by "prints no translation key", because nothing can fall back; a **family nobody wrote** is caught
  by the pattern check.
- And two smaller ones: **the trip page named three design tokens that do not exist**
  (`--tp-space-8`, `--tp-font-mono`, `--tp-radius-pill`) and `TP-425`'s style guard caught all
  three before anything was rendered — a `var(--tp-…)` that is not declared is dropped silently by
  the browser and reported by no build. And **`pnpm typecheck` is three `tsc` runs**: a direct
  `tsc -p tsconfig.json` was green while the spec config reported three errors, which is this
  file's own recorded lesson from `TP-103`, hit again. **Run the command CI runs.**

**`TP-371` the invoice (2026-12-24) — two closed issues had an open criterion waiting on it**

`D31 §3`, built as its one line asks: an invoice issued through an internal submission port with a
no-op adapter, numbered from a counter row locked in the same transaction. **1,570 api tests, 302
integration tests.** The seven rulings are `D56`.

- **The `invoices` tables have existed since `TP-88` and nothing had ever written a row.** That is
  why `TP-45`'s second criterion (*"an invoice is issued"*) and `TP-53`'s first (*"the confirmation
  with the invoice"*) were both recorded as open on closed issues. Both are met now, and the
  confirmation carries the number.
- **The counter is the whole task, and the running database shows it better than any test.** After
  the walk-through below, `invoice_counters` said **145** while `invoices` held **exactly one
  row**: the integration suite had issued 144 and deleted every one of them, and the next invoice
  was still `TPI-2026-0145`. A number that has been on a document is never reissued. The
  prototype's own arithmetic — `Math.max(...used) + 1` in `invoice-kit.js` — would have gone back
  to `0001` and printed numbers that had already been used, which is the same shape of mistake as
  its `3200 + db.bookings.length` booking reference.
- **It is not a PostgreSQL `SEQUENCE`**, and that is the half a careless version gets wrong. A
  sequence deliberately keeps its value through a rollback, so every abandoned booking would burn
  a number — and a gap is the first thing an auditor counts. A counter row un-increments with the
  transaction that failed, so the series has **neither gaps nor duplicates**, and there is a test
  for each half.
- **One invoice per booking, not one per payment.** The prototype says so in its own header and so
  does an accountant: an invoice is a document for a sale, not for a transfer of money. The deposit
  issues it, the balance gets a receipt — the same condition `D53` uses to choose between the two
  emails — and `invoices_one_per_booking_idx` makes it true. **Partial** on purpose: a credit note
  carries the same `booking_id` and a plain unique index would refuse the first refund.
- **Issued inside the confirming transaction; submitted outside it.** An invoice for a booking that
  rolled back is a numbered legal document for something that never happened, so the row commits
  with the sale. Handing it to an authority is the opposite case: a government portal on the end of
  a network call must never hold a traveller's confirmation open, which is `D36`'s argument one
  table over. So `submit-invoices` is the worker's **tenth** job handler, locking one invoice at a
  time, and a failure simply leaves it for the next run.
- **`submission_id` and `submitted_at` exist now with nothing to put in them.** `D31 §3` promises
  ETA submission is "an adapter plus the returned UUID stored on the invoice — not a rewrite", and
  a promise with no column behind it is a promise plus a migration. The no-op answers
  `submissionId: null`, which is a complete answer: that column means *the authority acknowledged
  this*, and nobody did.
- **No VAT, and `vat.ts` deliberately unbuilt.** `vat_minor` is 0 and `D11` is open. A rate written
  in a domain file would be a tax ruling made by whoever was nearest.
- **The figures come from typed columns and the trip line is the remainder.** Never from
  `priceSnapshot`, the `jsonb` blob behind four of this repository's defects. One line per add-on
  from `booking_addons`, the trip taken as what is left of `totalMinor` — because a voucher and a
  deal both come off the trip price and never off the extras, so dividing it back out per head
  would print a unit price nobody was charged. The lines add up **by construction**.
- **Watched failing, five times.** The counter replaced by the prototype's `max + 1` → the race
  test red **three runs out of three**, with `Unique constraint failed on invoices_number_key` —
  two documents, one number. The partial index dropped → 2 red. Issuing on every payment instead of
  only on confirmation → 1 red. The number not passed to the email → 1 red. Submission not recorded
  → 2 red. All five restored, all green.
- **Seen running**, the API and the worker on the host against the Docker PostgreSQL and Mailpit.
  The worker logs `Running 10 job handlers: … submit-invoices` where it logged nine. Booking
  `TP-LUXA-9073` (two adults, `luxaswan5`, 2 Jan 2027, one balloon, $1,500) was made through the
  real API and its deposit confirmed by a webhook → **`TPI-2026-0145`**, issued 2026-12-25 in
  Cairo, subtotal 150000, VAT 0, `submitted_at` null, with **two lines in both languages** —
  *Luxor and Aswan, airport to airport* / «الأقصر وأسوان، من المطار إلى المطار» at 138000 and
  *Hot-air balloon at dawn, Luxor* at 12000, which is 150000 exactly. The dispatcher's cron sent it
  a minute later (`Outbox: 2 claimed — sent 2, failed 0`) and Mailpit held *Booking confirmed ·
  TP-LUXA-9073* reading **`Invoice: TPI-2026-0145`** between `Paid: $300` and `Still to pay:
  $1,200`. Then the five-minute job fired on its own at 15:35:26 — `Invoices: submitted 1, failed
  0` — and the row carried `submitted_at` with `submission_id` still null. Then the balance: `paid`
  in full, **one invoice**, and a `payment_receipt` with no invoice number rather than a second
  confirmation. Cleaned up afterwards: 73 bookings, 25 customers, 0 invoices, 0 outbox rows, 0
  stored quotes, Mailpit empty — and the counter left at 145 on purpose.
- Checked: **1,570 api tests** across 88 files, 43 shared, **302 integration + 1 todo** across 25
  files, `depcruise` clean (400 modules, 1,393 dependencies), `typecheck` 5/5, `lint` and
  `format:check` clean, and the contracts regenerated and **unchanged** — this task adds no HTTP at
  all, so the frontend is untouched. `TP-51` is the route that reads an invoice.
- **Nothing has ever been submitted to a real authority**, exactly as nothing has ever been charged
  through real Paymob credentials (`TP-100`). `D11` cannot be answered until `D27`, and the adapter
  that will speak to the ETA is not written. That is on the issue.

**`TP-371` found four things, and one of them would have broken five other suites**

- **Confirming a payment now writes an invoice, so five integration suites were creating rows they
  did not clean up** — and `invoices` does **not** cascade from the booking, because a numbered
  document outlives what it was for. Left alone, `booking.deleteMany` in each `afterAll` would have
  failed on a foreign key. All five now delete invoices first, with the reason on the line. Fourth
  time this repository has learnt which end cascades the hard way, and the same lesson as `TP-53`'s
  leftover outbox rows: **a suite cleans up what it creates.**
- **A partial unique index is invisible to Prisma, and `prisma migrate dev` would offer to drop
  it.** The schema language cannot express `WHERE kind = 'invoice'`, so the index lives in the
  migration's SQL and nothing in the schema knows about it. An integration test reads `pg_indexes`
  and fails if it is gone, which turns a silently lost guarantee into a red test — the same device
  as `photos.spec.mts` reading `tour-photos.js` as text.
- **The plan's `listeners.ts` was `PaymentSucceeded → invoice`, and building it that way would have
  been wrong.** pg-boss delivers at least once, so a handler that writes a numbered document can be
  handed the same event twice and nothing in `invoices` would tell the second apart from a genuine
  re-issue. `D53` made exactly this reading for the confirmation email a day earlier; the file is
  left planned with the argument written on its line. A refund's credit note may yet be an event,
  because nothing guards *that* — which is `TP-51`'s question.
- **Adding a nullable field to a template's payload made it *required* of every caller**, and
  `pnpm typecheck` is what said so. `z.infer` gives the **output** type, where `.default(null)` has
  already been applied, so `BookingConfirmedPayload` now demands `invoiceNumber` — and
  `email-outbox.int-spec.ts`, which builds that payload by hand, stopped compiling. Left required
  rather than switched to `z.input`: `notify.command.ts`'s own comment says the discriminated union
  exists so that the mistake is caught "at the call site, where the mistake is actually made", and
  a new caller that forgets this field sends a confirmation with no invoice on it. The fixture says
  `invoiceNumber: null`, which is also the one case the template has to handle.

**`TP-51` download an invoice (2026-12-26) — the document a customer can read, and the first thing
this product renders as a file**

`UC-B12`. `GET /invoices`, `GET /invoices/:number` and `GET /invoices/:number/pdf?lang=`, the two
screens behind them, and a credit note that sits under the invoice it corrects. `TP-371` issued the
first invoice two days ago and nothing could open one. **1,606 api tests, 45 shared, 317
integration, 468 frontend.** The six rulings are `D57`.

- **A credit note is its own series, `TPC-<year>-<nnnn>`, and the founder decided it.** The
  arithmetic is the argument: `TPI-2026-0145` is the hundred and forty-fifth **sale**, and a shared
  series makes it the hundred and forty-fifth **document**, so an auditor counting sales out of the
  sequence counts refunds among them. `invoice_counters` is keyed by series precisely so this is a
  row and not a migration (`D56`), and `INVOICE_NUMBER` is one pattern — `^TP[IC]-\d{4}-\d{4,}$` —
  over two sequences. **Checked against the prototype before deciding**: `invoice-kit.js` numbers
  its own credit notes `CN-<tx>`, a separate prefix, and gives them a negative total and a single
  line, which is all three of this task's shape decisions confirmed rather than guessed.
- **`IssueCreditNoteCommand` has no caller, and that is on the issue.** `UC-S15`, the refund, is
  unbuilt and in no sprint — the same position `TP-370`'s state machines, `TP-99`'s lock and
  `TP-100`'s gateway were all in. It is built because the *criterion* is this story's: a page that
  shows credit notes against data nothing can create would be verified by a row inserted by hand.
- **`invoice-counter.ts` is extracted, because the second caller is where a counter goes wrong.**
  `IssueInvoiceCommand` held the allocator as a private method; a copy in the credit-note command
  would have been two counters, and two counters on one series is one duplicate number. **Sixth
  time** for this fault in other forms (`seatsFor`, `DEFAULT_CHILD_PCT`, the photo maps,
  `travellers-text`, `scheduleFrom`).
- **The PDF is rendered when it is asked for and stored nowhere.** `invoices.pdf_id` stays null and
  `regenerate-pdf.command.ts` stays unbuilt: every figure is frozen in `invoice_lines`, so a render
  twenty years later reproduces exactly what was charged, while a stored file is a thing to back up,
  a key to keep, a regeneration command for the day the template changes, and a **second answer to
  what this invoice says**.
- **The document is drawn on screen as well as offered as a file.** *"View and download it as a
  PDF"* is two things: a PDF on a phone is a pinch-and-scroll of something designed for A4, and a
  screen reader gets a table of figures out of HTML and a picture of one out of a PDF. One `<a>`
  opens the API's own route — `inline`, not `attachment`, because every browser's viewer has a save
  button, so one link is both halves while `attachment` is only the second. The address comes from
  `apiUrlFor` (`TP-85`) and is **asserted whole**, origin included, in both languages.
- **Arabic needed an embedded font, and the library's own `direction` does nothing.** Both measured
  by rendering and looking. `@react-pdf/renderer` draws Arabic as boxes with no font, so **Cairo
  ships in the repository** under its OFL licence (`D29` had named both the library and this
  failure since 2026-11-27, so no new row); with it, shaping, line order and Arabic-Indic digits are
  all correct. But `direction: 'rtl'` is **declared in the library's own style types and changes no
  layout at all** — not on the page, not on a row — so the Arabic page is mirrored by hand: one
  stylesheet per direction, `row-reverse`, and `start`/`end` in place of `left`/`right`. A declared
  property that is not implemented is worse than a missing one, because it reads as handled.
- **No Latin inside an Arabic line**, also measured: a mixed run comes out in the wrong order, so
  every label and every figure is its own element in a flex row — which a table wants anyway, and
  which makes the fault unreachable rather than carefully avoided. `credit-note.ts` keeps the one
  sentence it generates free of Latin for the same reason, and the invoice number it leaves out is
  already on the document twice.
- **A document that is not yours answers 404, inherited from `D55` and asserted both ways.** It
  matters more here than on a trip: an invoice number is a **sequence**, so confirming one exists
  hands back a count of every sale TourPass has made. A stranger asking for the owner's number and
  the owner asking for a number nobody has are compared **against each other**, which is the only
  way to claim two refusals are indistinguishable.
- **Watched failing, six times.** Dropping the customer from the lookup → 2 integration tests red;
  listing credit notes top-level instead of nested → 1 red; `CREDIT_NOTE_SERIES = 'TPI'` → 1
  integration and 1 unit test red; forgetting earlier credit notes when computing the ceiling → 1
  red; trusting `direction: 'rtl'` again → 1 unit test red; and a message with its placeholder
  removed → 1 red. All six restored, all green.
- Checked: **1,606 api tests across 90 files (+36)**, **45 shared (+2)**, **317 integration
  (+15)** across 26 files, **468 frontend (+36)** — 50 shared, 32 ui, 212 website, **174
  dashboards (was 138)** — `depcruise` clean (413 modules, 1,453 dependencies), `typecheck` 5/5 both
  sides, `lint` and `format:check` clean, `next build` and all three `vite build`s passing, and both
  contract halves regenerated: `client.json` went from 8 paths to **11** and from 12 schemas to
  **16**, with `Invoice`, `InvoiceSummary`, `CreditNote`, `InvoiceLine` and `InvoiceKind` in it.
- **`D34` holds, measured on the built bundles.** The client bundle is 552 KB and carries both
  screens; the agent and admin bundles are 224 KB each and mention `invoices` **nowhere**.

**`TP-51` found seven things, and one of them is red for two hours out of every twenty-four**

- **A voucher test asked UTC what day it was, and this is the first session that ran the suite in
  the two hours where that matters.** `apply-a-voucher.int-spec.ts`'s *"still works all through the
  day printed on it"* built the date with `new Date().toISOString().slice(0, 10)` while the rule it
  tests compares against `cairoDay()` (`D12`) — so between 22:00 UTC and midnight, which is the
  **first two hours of a Cairo day**, it created a voucher that expired *yesterday* and asserted it
  still worked. Green for twenty-two hours a day since 2026-12-23, and the full run at 00:29 Cairo
  caught it. Exactly the fault `TP-36` recorded for `balanceDueOn` — *"`toISOString()` gives the UTC
  day and Cairo is `+02:00`"* — in a test rather than in the code, and verified both ways inside the
  window: red before the fix, green after, with `cairoDay()` now the one way anything here asks what
  today is. **The other ten `toISOString()` calls in `test/` are future departure dates** and were
  checked rather than assumed: none of them is compared to today.
- **The catalogue guard split its placeholder list on commas, so the first nested call was blamed on
  the message.** `messages.spec.ts` read `t('invoice.dates', { from: formatDay(a, language, 'full'),
  … })` and reported `language` as a placeholder English and Arabic had failed to fill. It is a
  false *failure* rather than a miss, which is the better direction — but it would have been
  "fixed" by writing the page around the guard. `placeholderNames` now counts brackets, and was
  watched catching a genuinely unfilled `{{day}}` afterwards.
- **`@ApiProduces` publishes a lie about every refusal.** It applies to the *operation*, so
  `GET /invoices/:number/pdf` declared `application/pdf` on its 401, 404, 422 **and 500** — a
  generated client would have tried to hand somebody a Blob instead of "we have no such invoice".
  Caught by `openapi.contract.spec.ts`, which asks every failure for a `ProblemDetails`, and it is
  the second thing that spec has caught that nothing else could. **One sentence of the first fix
  was wrong and was corrected by reading rather than reasoning**: the comment claimed
  `@Header('Content-Type', …)` would have *sent* a refusal under that type because Express's
  `res.json` only sets the header when nothing has. `ProblemDetailsFilter` calls `res.type()`
  itself, so what was sent was right all along, and the fault was in the published document and
  nowhere else. The decorator still went, as duplication of what `StreamableFile` already says.
- **Every email this product sends decided its own direction with `language === 'ar'`.**
  `layout.tsx` has written it that way since `TP-103`, which is the comparison this file warns about
  — four of the prototype's 27 languages run right to left (`D50`). `directionOf` is in
  `@tourpass/shared` now with a spec, and the layout and the invoice template both read it. A
  comment of mine had claimed the templates already did; they did not, and the claim is corrected
  rather than quietly made true.
- **The two workspaces have two names for one formatter**, found by `tsc` refusing `formatCount` in
  a frontend page: the backend's shared package calls it that (added by `TP-103` after an Arabic
  email mixed `٢٦ ديسمبر` with a Latin `4`), and the frontend's has called the same thing
  `formatNumber` since `TP-36`. Not a defect — the two packages share no code by design, which is
  why `formatMoney` and `formatDay` are also twins — but it is worth knowing before reaching for
  the wrong one, and the frontend's own name is what the pages use.
- **`pnpm db:seed` has been unable to reset a development database since `TP-371`, and nothing
  said so.** The reset deletes bookings, and an invoice deliberately does **not** cascade from its
  booking — a numbered document outlives what it was for (`D56`) — so the whole transaction fails
  on `invoices_booking_id_fkey` the moment a database has ever confirmed a payment, which since
  2026-12-24 is every one of them. `CLAUDE.md`'s own advice is *"clean up a demo booking with
  `pnpm db:seed` rather than by hand"*, and that advice stopped working two days ago. Found by
  following it after this task's walk-through. `invoice_lines` and `invoices` are deleted ahead of
  the bookings now, and **`invoice_counters` is deliberately left alone**: a number that has been
  on a document is never reissued, so the series goes on where it stopped — `TPI` at 391 and
  `TPC` at 22 after this session, with no invoice rows behind either. `invoicing.prisma`'s comment
  on that table said *"today exactly one series is in use"*, which `D57` has just made false, and
  it is corrected in the same change.
- **An Arabic PDF cannot be copied out of, and that is a property of the format rather than a
  defect to fix.** `@react-pdf/renderer` writes the *shaped* glyphs with no `ToUnicode` map, so
  pdf.js extracts the Luxor line's الأقصر as الأقرص — the letters in visual order, joined forms and
  all — while the English document extracts perfectly. What a customer *reads* is right, which is
  what the criterion asks; what a script scraping the file reads is not. The API's own JSON
  carries the correct text, so anything automated reads that and never the PDF. Measured by
  extracting both documents, not assumed.

**`TP-51` is on `main` (PR #82, merged 2026-12-26) and the issue is Done**, with a verification
comment naming each criterion and each finding. Its four build sub-tasks are Done; `TP-322`, QA on
staging, stays To Do, because there is no staging server. `TP-7` — client sign-in and trips — is
**finished** with it.

**`TP-458` the application reads the configuration it is given (2026-12-26, PR #81)**

Not a feature: one rule — *a setting must change the moment its environment variable changes* —
broken by two mechanisms, found while answering *"how do I run the project"*. **Nothing it fixed
had ever errored anywhere.**

- **Turbo hands a task only the variables its `env` list names, and `backend/turbo.json` listed
  nine while `env.schema.ts` knows thirty.** Measured by reading `/proc/<pid>/environ` of the real
  API process inside the dev container: it held `DATABASE_URL` and `ALLOWED_ORIGINS` and **none**
  of `STORAGE_*`, `MAIL_*`, `SMTP_URL`, `PUBLIC_*`, `PAYMENT_GATEWAY`, `PAYMOB_*` or `RESEND_*`.
  So a Docker stack served **no photographs** (`/health` said `storage: "skipped"`), sent **no
  email at all** (the API wrote outbox rows and the dispatcher claimed none of them) and fell back
  to **development defaults for every public address**. Every one of those symptoms is
  indistinguishable from *"that feature is switched off on purpose"*, which is precisely how all
  three are designed to behave when nothing is configured.
- **The fix is `env-list.spec.ts`, not the longer list.** It reads `env.schema.ts` and `turbo.json`
  as text and fails when the schema knows a name no entry can match — the same device as
  `photos.spec.mts` and `schedule-defaults.spec.ts`. The list was written for `TP-85` and never
  added to, so `TP-93`, `TP-100`, `TP-45`, `TP-452`, `TP-103` and `TP-53` each added a variable
  nobody put in it; prefix wildcards now, so the next variable in an existing family arrives on its
  own. **This is the same mistake `test:int` made in CI (`TP-319`)**, written down in this file at
  the time and not carried across to the task that runs the product.
- **`TP-457` was not this, and the distinction is worth keeping.** It fixed what *compose declares*,
  and its own criterion — `docker compose config` renders the variables — passed throughout while
  they still never reached the process. Compose hands them to `pnpm dev`; turbo drops them between
  `pnpm dev` and `node`.
- **The frontend half was three hard-coded ports.** `packages/config/vite/dashboards.ts` held
  `{ client: 5173, agent: 5174, admin: 5175 }` and read `server.port` straight from it, so
  `CLIENT_PORT` moved a dashboard under Docker and **could not move it on the host** — while the
  website, which reads `PORT`, moved either way. One app of four obeyed the rule. `loadEnv` with an
  empty prefix is how they read it now, so nothing new enters the browser bundle: `import.meta.env`
  still exposes `VITE_*` alone. A value that is not a port is refused at startup rather than
  ignored, because silently staying on 5173 is a developer reloading an address that answers with
  the wrong app.
- **The worker also gained `PUBLIC_APP_URL` in compose.** `send-balance-reminders` runs there and
  writes the trip link, so without it a moved `CLIENT_PORT` would have moved the API's links and
  not the worker's — two addresses for one dashboard.
- **Watched failing both ways.** `STORAGE_*` removed from the `dev` list → 1 red, naming all five.
  `WHATSAPP_TOKEN` added to `env.schema.ts` → **2** red, one per runtime task.
- **Seen running.** `/health` went from `storage: "skipped"` to **`storage: ok`** against the real
  MinIO; a password-reset request wrote one outbox row, the worker's cron logged `Outbox: 1
  claimed — sent 1, failed 0` and Mailpit held the message; `CLIENT_PORT=5273` made
  `vite --mode client` print `Local: http://localhost:5273/`. All three cleaned up afterwards.

**`README.md` is where "how do I run the project" is answered now** (PR #80, merged 2026-12-26).
The repository had none at its root, so the four ways to run it lived in `infra/README.md`,
`docs/INFRASTRUCTURE.md` and this file's Commands table and nowhere together.

**`TP-50` pay the balance (2026-12-26) — the other end of a flow that shipped eight days ago**

`UC-B11`. `POST /api/v1/client/trips/:ref/payments`, and the button on the trip page that reaches
it. `amountFor` has answered `kind: 'balance'` since `TP-45` and `TP-53` has credited one since
2026-12-23; **nothing could ask for it**, because the only checkout in the product was the
website's anonymous one. The six rulings are `D58`.

- **The route carries no body at all, and that is the strongest form of `D7` here.** The website's
  checkout at least asks *deposit or full*; on a balance there is nothing to choose, so the
  request names no amount, no currency and no choice. `choice: 'full'` is supplied by the
  controller, and on a part-paid booking that *is* the balance — there is no third word for it.
- **The whole balance, never a part of it**, which is the founder's call and the one place this
  story departs from the prototype. `design/tourpass-app.html` offers three amounts, not two: the
  deposit, **"Pay part now · choose any amount from the deposit up to the full price"** with a
  percentage slider defaulting to 50, and the full price. Two reasons it is not built, and the
  second is the one that would have bitten: `booking_payment_status` has **no member for *partly
  paid***, so a part-payment would sit at `deposit_paid` for ever while `send-balance-reminders`
  went on chasing somebody who had just paid most of what they owed. And the option lives in one
  of the **nine files `D45` records as a version behind the artifact**, so porting a rule out of
  it is the exact mistake that entry exists to prevent. Deferred with `D45`, not rejected.
- **No second document.** `TP-50`'s criterion 2 asks for *"a receipt and final invoice"* and was
  written a month before `D56` ruled one invoice per booking. The invoice the deposit issued
  already carries **the whole trip price**, so it *is* the final invoice and `TP-51` can download
  it; a second `TPI` number against one sale is precisely what `D56` and `D57` exist to stop. The
  balance earns a **receipt**, which `ApplyPaymentEventCommand` has sent since `D53`. Read that
  way on the issue rather than built literally.
- **The anonymous checkout now takes a first payment only.** `POST /website/bookings/:ref/payments`
  is anonymous because `D38` hands a visitor their password at the *end* of booking — there is
  nobody to sign in as when the deposit falls due, and that is the whole of what anonymity buys. By
  the time there is a balance there is an account, so `needsAccount(kind)` refuses a balance
  without one. It discloses nothing new: asking for a *deposit* on the same booking has answered
  `deposit_already_paid` in the same place since `TP-45`.
- **The customer is part of the lookup, not a check after it** (`D55`), so a stranger's reference
  has nothing to return and answers **404** — asserted **against** the answer for a reference
  nobody has, which is the only way to claim two refusals are indistinguishable.
- **Hiding the button is a courtesy, never the control.** Criterion 3 is enforced inside
  `PayBalanceButton` rather than at each call site, because a condition written twice is a
  condition the second writer forgets, and a settled trip renders **nothing** rather than a
  disabled button that invites *why can I not pay?*. The route refuses it with `409` whatever the
  page draws.
- **The return page believes nothing.** `?paying=1` on `/trips/<ref>` is a **hint to wait** and
  never a claim of success — Paymob's own documentation says not to update an order from the
  browser callback, and anybody can open that address with anything on it. The notice says
  *confirming*, not *received*, and is drawn **only while something is still owed**, so a webhook
  that has already landed replaces it with the settled figures.
- **`pay-balance-page.tsx` was planned and is deliberately not built**, and that is written on its
  line in `structure.txt` — the same call `TP-272` made for `require-session.tsx`. A page holding
  one button is a page; the button belongs where the money is shown. It gets built the day there
  is something to choose on it, which is `D45`'s part-payment.
- **Watched failing, five times.** The hide rule removed → **5 frontend tests** red, criterion 3 in
  both languages from both the button's spec and the page's, plus the negative-balance case. The
  notice's `outstandingMinor > 0` removed → **2** red. The status guard removed → **2 integration
  tests** red (`expected 201 to be 409`). `needsAccount` removed → **2** red. The customer taken
  out of the lookup → **1** red, the one that compares the two refusals. All five restored, all
  green.
- **Seen running**, the API built and started on the host against the Docker PostgreSQL.
  `TP-LUXA-2817` (two adults, `luxaswan5`, 2 Jan 2027, $1,380) booked through the anonymous
  website checkout and its **$276 deposit** confirmed by a callback → `confirmed`,
  `deposit_paid`. Then `POST /api/v1/client/trips/TP-LUXA-2817/payments` **with no body at
  all** → `{ checkoutUrl, amountMinor: 110400, currency: "USD" }`, and the callback → **`paid`,
  $1,380 of $1,380**. The rows say the rest: two payments, `deposit` 27,600 and **`balance`
  110,400**, both succeeded; **one invoice**, `TPI-2026-1035` for the whole 138,000; and two
  outbox messages, `booking_confirmed` then **`payment_receipt`** — not a second confirmation.
  Then the four refusals: paying again → `409 nothing_left_to_pay`; **somebody else's account
  asking → `404`, the same code and the same sentence as a reference nobody has**; signed out →
  `401`.
- **And the page rendered from that live response**, in both languages. Owing $1,104:
  *Pay the balance · $1,104* and «ادفع المتبقي · ‏١٬١٠٤ US$». With `?paying=1`: the notice **and**
  the button. Settled: **nothing at all** — and settled **with `?paying=1` still on the address**:
  still nothing, no notice either, which is ruling 6 shown rather than argued. Cleaned up
  afterwards: 73 bookings, 25 customers, 0 invoices, 0 outbox rows, 0 stored quotes, and the
  counters left where they stopped (`D56`).
- Checked: **1,624 api tests (+18)**, 45 shared, **330 integration (329 + 1 todo, +12)** across
  27 files, **495 frontend (+27)** — 50 shared, 32 ui, 212 website, **201 dashboards (was 174)** —
  `depcruise` clean (416 modules, 1,471 dependencies), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `client.json` went from 11 paths to **12** and from 16 schemas to **17**, with
  `BalancePayment` in it.
- **`D34` holds, measured on the built bundles.** The client bundle is 552 KB and carries the
  button and its route; the agent and admin bundles are 224 KB each and mention the balance
  payment **nowhere**.

**`TP-50` found a defect with money attached, and nothing anywhere had ever checked it**

- **A cancelled booking could be paid.** `CreatePaymentIntentCommand` read the booking's status
  only to decide the `held → pending_payment` move and **never asked whether it was payable at
  all**, so a booking `UC-J01` had already cancelled — which it does to every unpaid hold, every
  five minutes — would have been handed a working checkout page and charged for seats it no longer
  holds. Found while writing the button, and **fixed in the command rather than hidden in the
  page**: a frontend that decided which bookings may be charged would be the frontend deciding
  money. `PAYABLE_STATUSES` is `held`, `pending_payment`, `confirmed`; `completed` is excluded for
  the same reason `balance.ts` stops reminding at the start date, because money owed on a trip
  somebody has already taken is a conversation with staff and not a self-service card payment.
  `acceptsPayment`'s spec asserts the refused list *equals* what `BOOKING_STATUSES` has left over,
  which is the guard `booking.spec.ts` and `pricing-rules` already carry.
- **Five tests in three other suites were paying a balance through the anonymous route**, and
  only the full run found the last two of them. `pay-the-deposit.int-spec.ts`'s two are one test
  now — `TP-50 sends the rest of the money to the account that owes it`, asserting the 409 — with
  a comment naming the file the removed assertions moved to, and the criterion-2 test in the new
  file **carries the `TP-53` name** so the defect it was written for stays searchable. The other
  two, in `confirmations-and-reminders` and `issue-an-invoice`, both go through the client route
  now, which meant each suite needed **an account registered before anything books** — the first
  booking creates the customer itself, so registering afterwards answers `EMAIL_TAKEN`. The two
  do it in different places and the reason is written in each: `issue-an-invoice` registers in
  `beforeAll`, and `confirmations-and-reminders` **cannot**, because its `afterEach` deletes its
  customers and sessions cascade with them.
- **A helper that swallowed the refusal is what hid it.** The first repair still failed, and the
  message was `expected [ 'booking_confirmed' ] to deeply equal [ 'booking_confirmed', … ]` —
  which says a receipt is missing and not *why*. `payBalance` had returned the reply and nobody
  read its status, so a `401` passed through, the next callback landed on the **deposit's**
  reference, which was already handled, and the receipt simply never appeared. It throws on
  anything but `201` in both suites now, and the real cause — a session that had been deleted by
  the suite's own cleanup — named itself immediately.

**`TP-50` is on `main` (PR #83, merged 2026-12-26) and the issue is Done**, with a verification
comment naming each criterion, the cancelled-booking defect and the cross-suite finding. All ten
checks were green on the head — `backend-ci`, `frontend-ci`, **`contract-check`**, `commit-lint`
and `docker-build`'s six images — which is the second half of the contract check that `#62` went
red on and the thing `#23`, `#24` and `#25` ignored. Its four build sub-tasks are Done; `TP-358`,
QA on staging, stays To Do, because there is no staging server. **`TP-8` is not finished**:
`TP-52`, `TP-78` and `TP-80` are still open in it.

**`TP-52` cancel a trip (2026-12-27) — the first thing in this product that gives money back**

`UC-B13`, the last route under `/trips/:ref`. A confirmed booking is cancelled from the dashboard:
the refund is shown before anything is confirmed, the seats go back, a refund goes to the provider
and a credit note is issued. **1,688 api tests, 348 integration, 540 frontend.** The seven rulings
are `D59`.

- **The prototype publishes two cancellation rules that cannot both apply, and reading that is
  what this task was.** The site, the policy block, the FAQ and the checkbox a visitor ticks all
  say *"Free cancellation up to 24 hours before departure"*; the same programme also renders
  *"{d}+ days before: {p}% back"*. Anything 14 or 30 days out is also more than 24 hours out, so
  the window would answer every row of its own table. `design/tp-store.js:4051` and the admin's
  validation at `tourpass-admin.html:17010` settle it: they are **two settings on one programme**
  and `freeH: 0` is how a programme that sells by tiers switches the window off. **Alternatives,
  not layers** — and the founder's ruling 1 is that order: the window, then the highest tier still
  met, then nothing.
- **The prototype's own client app contradicts its published promise, and is not ported.**
  `design/tourpass-app.html:5069` gates cancelling on `hrsAgo < 24` — twenty-four hours **from the
  moment of booking**, not from departure — and `:5072` refunds `min(netPrice × pax, paidUsd)` into
  a wallet, ignoring the policy it displays. Both are demo shortcuts of the kind `CLAUDE.md` lists.
  Recorded in `cancellation-policy.ts`'s own header, because the next person reading that file
  will read the prototype too.
- **Newest payment first** (ruling 2), because a provider refunds a **transaction** and not a
  booking. `allocateRefund` plans the slices, each becomes its own `Payment` row of kind `refund`
  carrying `refundForId`, and the whole refund earns **one** credit note (`D57`). Seen running:
  a trip paid by deposit **and** balance refunded 50 % — the 39,000 came out of the balance alone
  and the deposit was left `succeeded`, untouched.
- **Cancelled at once; the refund follows** (ruling 3). One transaction cancels, releases the
  seats, saves the decision and writes the credit note; `sendRefund` runs after it commits and
  **never throws**. This is `D47` the other way round: there an unanswerable provider *blocks* a
  cancellation, because a paid booking must not lose its seats; here the seats are the traveller's
  own to give back, and holding them hostage to an API call would be the worse failure.
  `refundSentMinor` is what actually went, so the gap between it and `refundMinor` is a row
  somebody can find.
- **The refund is capped at what was paid.** 50 % of a trip whose deposit alone has been paid is
  more than the deposit, and a provider cannot give back money it never took. Watched in the
  walk-through from both sides: with the deposit alone the cap binds ($156 of a $390 entitlement),
  and with the trip paid in full the percentage binds ($390 of $780).
- **The reason is always shown and always saved**, not only when nothing comes back (ruling 4).
  Somebody getting **everything** back is owed the same sentence: it is what tells them the window
  exists and that they were inside it. Three new columns on `bookings` — `cancelled_at`,
  `refund_reason`, `refund_minor`, the last documented as *"0 is a real answer, not an absence"*.
- **The server decides whether cancelling is offered.** `GET /trips/:ref` carries `canCancel`, and
  the page never compares its own dates — the same rule as `TP-50`'s hidden button, enforced in the
  command whatever the page draws. A started trip answers **409**, and criterion 4 was shown three
  ways at once: the preview says `trip_started`, `canCancel` is false, and the POST refuses.
- **No cancellation email, and that is reasoned rather than omitted.** The person is looking at the
  figure and the reason on the screen that did it, and the **credit note is the durable record** —
  `TP-51` already lists it under the invoice it corrects, which is what `D57` designed it for. An
  eighth `outbox_template` member and a migration for it would buy a second copy of what the
  customer has just read. `UC-J03`'s waitlist offer still reads `BookingCancelled`, which this
  publishes as `TP-76` does.
- **Watched failing, nine times.** The refund branch removed from `applyTo` → **3** integration
  tests red; the customer dropped from the lookup → **1**; the `cancellationProblem` re-check
  neutered inside the transaction → **2**; oldest-payment-first → **2** unit and **1** integration;
  a provider failure thrown instead of recorded → **1**; the refund decision not saved when it is 0
  → **1**. Then the three frontend guards: the `canCancel` condition removed → **1** red; a class the
  stylesheet does not declare → **1** red; an Arabic key deleted → **3** red, from `messages.spec.ts`,
  `refund-message.spec.ts` and the page's own spec. All nine restored, all green.
- **Seen running**, the API built and started on the host against the Docker stack, with six
  bookings made through the real website checkout. `TP-LUXA-7335` inside the free window: preview
  **$276 of $276 back, 100 %, `free_window`, 24 hours** → cancelled, **seats 2 → 0**, the deposit
  marked `refunded`, a `refund` row `succeeded` for $276 against it, and credit note
  **`TPC-2026-0158`** for −27,600 beside invoice `TPI-2026-1555` for the whole trip. A programme
  given tiers at 30 % / 14 %: **34 days out → the 30-day tier at 50 %**, **20 days → the 14-day tier
  at 25 %**, **6 days → `window_closed`, nothing**. A held booking → `nothing_paid`, nothing back,
  seats released, **no credit note**. A started trip → `trip_started`, `canCancel: false`, 409.
  And the refusals compared against each other: somebody else's reference and a reference nobody
  has both answered **`404 NOT_FOUND — No trip with that reference.`**, the identical code and the
  identical sentence (`D55`), while signed out answered 401. Reseeded afterwards: 73 bookings, 25
  customers, 0 invoices, 487 departures, 0 outbox rows, Mailpit empty, `cairo4`'s policy back to
  `{}`, and the invoice counters left where they stopped (`D56`).
- Checked: **1,688 api tests (+64)** across 93 files, **53 shared (+8)**, **348 integration + 1
  todo (+18)** across 28 files, **540 frontend (+45)** — 50 shared, 32 ui, 212 website, **246
  dashboards (was 201)** — `depcruise` clean (426 modules, 1,526 dependencies), `typecheck` 5/5
  both sides, `lint` and `format:check` clean, `next build` and all three `vite build`s passing,
  and both contract halves regenerated: `client.json` went from 12 paths to **14** and from 17
  schemas to **19**, with `CancellationPreview` and `CancelledTrip` in it.
- **`D34` holds, measured on the built bundles.** The client bundle is 568 KB and carries both
  routes; the agent and admin bundles are 224 KB each and mention cancelling **nowhere**.
- **`UC-S15`, a staff refund, is still unbuilt and is on no sprint**, so
  `IssueCreditNoteCommand` has no caller outside this flow and
  `payments/application/commands/refund-payment.command.ts` stays **planned** — a refund a staff
  member chooses the amount of is a different decision from one a policy computes. And **nothing
  has ever been refunded through real Paymob credentials**: the endpoint and its body come from
  their own Postman collection like the rest of that adapter (`TP-100`), and `D27` has produced no
  merchant account. Both are on the issue.

**`TP-52` found four things, and one of them had been printing Latin digits inside Arabic prose**

- **Every number inside a translated sentence was interpolated raw.** `i18next` interpolates with
  `String(value)`, so the free window read «خلال 24 ساعة» and a tier «قبل 30 يومًا» — two digit
  systems in one line, which is exactly the defect `TP-103` found in an Arabic email. Found by the
  page's own spec on its first run, in Arabic, before anybody saw it: `formatNumber` is the fix and
  the specs pin both languages. `formatMoney` had been doing this for the figures all along; the
  prose had nobody doing it.
- **`PaymentRow.refundForId` was optional, and a caller that forgot it would credit a booking for
  money it had just given back.** Both callers select it, so it is never absent — it is **required
  and nullable** now, and the compiler asks for it. The `eqeqeq` rule is what surfaced it: `!= null`
  was covering an `undefined` that cannot happen.
- **Two new feature folders had been created that the plan does not have, on both sides.**
  `structure.txt` puts `cancellation.controller.ts` inside the portal's `trips/` folder and
  `trip-cancel-page.tsx` and `cancel-preview.tsx` inside the frontend's `trips/` feature; I had
  made a `cancellation/` folder in each. The plan's placement is the considered one and mine was
  only where I started typing, so both were folded in — one `api.ts`, one `paths.ts` and one
  barrel per feature, as `INFRASTRUCTURE.md` §6 has it, and **feature folder names identical on
  both sides** as `CLAUDE.md` requires. The plan gained the four files it had no line for
  (`refund-allocation.ts`, `cancel-trip.command.ts`, `refund-message.ts`, the two stylesheets) and
  `refund-payment.command.ts` now says on its own line why it is still planned.
- **The `hold_expired` email has a template and no caller, and it is `TP-459` now.** `TP-103`
  built the template, its payload type and its test; nothing writes the row. `TP-76` releases an
  unpaid hold every five minutes and publishes `BookingCancelled` with `reason: 'hold_expired'`,
  and said on its own issue that the email was not built **because nothing in the product could
  send one** — `TP-103` landed two days later and nobody joined the two ends. So `UC-J01`'s
  criterion that the traveller is told is open on a Done issue, and a party whose hold lapses
  loses its seats in silence. Raised rather than fixed here, because it is a job handler of its
  own and not two lines: put under `TP-8`, the epic that owns `J01`, and **the handler has to read
  the reason** — this task publishes the same event for a cancellation the customer made on
  screen and deliberately sends no email (`D59`).
- And one about the walk-through rather than the code: **three `refund` payment rows survive
  `pnpm db:seed` and are not leftovers** — they belong to seeded bookings, so the prototype's own
  data has refunds in it. The five outbox rows beside them *were* mine and were deleted. Worth
  knowing before reading a refund count as evidence of anything.

**`TP-78` offer a freed seat to the waitlist (2026-12-27) — the last criterion open in the
finished `TP-6`**

`UC-J03`. Every five minutes the worker lapses yesterday's offers, finds the departures somebody
is waiting on, and offers the free seats to the oldest entries that **fit** — by email, with a
deadline, a one-time link, and the seats **held** until it passes. `TP-47` stored the queue on
2026-12-23 and nothing had ever read it. **1,707 api tests, 369 integration, 566 frontend.**

- **The offer holds the seats, and that is the founder's ruling.** The alternative — an email
  saying "a seat has come free, hurry" — is a race between the people on the list, and the one
  thing a party that has already missed out does not want is to be invited to miss out again.
  `TP-103`'s `seat_available` template has read **"Seats held for you"** and **"Yours until"**
  since 2026-12-23, two weeks before anything could keep that promise; this is what keeps it.
- **`seatsLeft` is `seats − seatsSold − the seats under offer`**, so the date reads **full to the
  public** while somebody is deciding. `offeredSeatsOn` counts them from `waitlist_entries` where
  the status is `offered` **and `offer_expires_at > now()`**, which means a lapsed offer stops
  holding anything **by the clock** and not by waiting for the job — measured, see the finding
  below. Watched failing: ignoring live offers turned **2 integration and 3 unit tests** red, and
  dropping the `> now()` turned 1 more.
- **The link is a one-time token and the booking spends it.** 32 random bytes, stored as a
  SHA-256 hash exactly as a session is (`TP-95`), sent in the email's URL and nowhere else.
  `POST /bookings` takes an `offerToken` and `ClaimWaitlistOfferCommand` runs **inside the
  booking's own transaction**, before the seats are taken: the entry must be `offered`, for
  **that** departure, and not lapsed. Then it becomes `booked` with the hash cleared, so the same
  link cannot be used twice. Watched failing: never claiming the offer turned **4 integration
  tests** red — the booking then gets `DEPARTURE_FULL`, which is the whole point of the hold.
- **A token that is not open answers 404, never 403** (`D55`): a wrong token, a spent one and one
  for a departure that has moved on are one answer, because anything else says whether a guess hit
  something. `GET /waitlist/offers/:token` carries the trip, the date, the seats and the deadline
  — and **no name and no email**, because whoever holds the link is not necessarily the person it
  was sent to.
- **The oldest that *fit*, which is not the oldest.** `planOffers` walks the queue in order and
  **skips** a party larger than the seats left rather than stopping at it — ported from the
  prototype's own `pxRemind`, which `return`s on `dep.left < w.pax`. Two seats freed and a party
  of five at the head of the queue means the couple behind them is offered; the five keep their
  place. Watched failing: `break` instead of `continue` turned **2 unit and 1 integration test**
  red. **No queue position is published** (`TP-47`): a party of six is not third in line behind
  two couples, it is not in that line at all, so a number would be a promise nothing keeps.
- **Twenty-four hours, and the email prints the hour as well as the day, in Cairo.** A deadline
  given as a date is read as "some time tomorrow", and the one thing this email has to be clear
  about is when the seats stop being theirs. `formatCairoMoment` is new in `@tourpass/shared`
  beside `formatDay`, named after the frontend's own function so the two workspaces do not grow
  two words for one thing — they agree on the instant and **not** on the wording, which is each
  side's own (`Mon, 28 Dec 2026, 14:00` on the page, `28 December 2026 at 14:00` in the email).
- **One job every five minutes, beside `expire-holds`**, in `SCHEDULED_QUEUES` and not
  `SWEEP_QUEUES`: nothing else offers a seat, so if it does not run the list is a table nobody
  reads. It lapses first and offers second, which reads as an order and **is not one** — see the
  findings.
- **The booking page opens on the party and the date the seats are held for**, from the token in
  the link, and shows one notice above everything: how many seats, until when, or — for a link
  that has lapsed — what happened and that the dates are still there. A refusal is **news, not a
  failure**: those seats really were theirs.
- **Seen running**, the API and the worker on the host and the site against the Docker PostgreSQL
  and Mailpit. The worker logs `Running 11 job handlers: … offer-waitlist-seats` where it logged
  ten. A departure on `luxaswan5` was filled to its last seat, three parties joined through the
  real `POST /waitlist` — Amira (2), Dalia (5), Bassem (2) — and two seats were freed: **the cron
  fired on its own at 11:40:08** with `Waitlist: 0 offers lapsed, 1 departures with somebody
  waiting — offered 1, 0 failed`. Amira `offered` until 28 Dec 11:40, the other two still
  `waiting`, and the public still reading `seatsLeft 0, full true`. The email said *"A seat is
  free on your date"*, `Seats held for you: 2`, **`Yours until: 28 December 2026 at 13:40`**. The
  same booking was then made **twice**: with no token → **409 `DEPARTURE_FULL`**; with the token
  → **201 `TP-LUXA-5750`**, Amira `booked` and the hash cleared. Two more seats freed → 11:55:07,
  **Dalia's five skipped and Bassem offered**; his deadline back-dated → 12:00:08,
  **`1 offers lapsed … offered 1`** — Bassem `expired` with no token and Camilia offered in his
  place, which is criterion 2 end to end. Reseeded afterwards: 0 waitlist entries, 0 outbox rows,
  73 bookings, 480 departures, Mailpit empty.
- Checked: **1,707 api tests** across 94 files, **57 shared**, **369 integration** across 29 files
  (was 330 across 27), **566 frontend** (50 shared, 32 ui, **238 website**, 246 dashboards),
  `depcruise` clean (435 modules, 1,573 dependencies), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `website.json` went from 14 paths to **15** and from 31 models to **32**, with
  `GET /waitlist/offers/{token}` and `WaitlistOffer` in it.
- **`TP-78` has no portal sub-task and no frontend sub-task**, and it needed both: the token has
  to be read before a page can open on it, and the booking body has to carry it. Said on the issue
  rather than left for whoever counts sub-tasks.

**`TP-78` found five things, and the page the email opens was wrong until the walk-through opened
it**

- **The party holding the offer was shown their own date as full, offering them the waitlist they
  had just come from.** `GET /departures` is public and anonymous, so it cannot know who is
  asking — and the seats being held are missing from `seatsLeft` **by design**, which is the whole
  mechanism. So the date the email was about came back `full`, `fitsGroup: false`, and the step
  drew it as a dead button. Found by following a real emailed link on a running site, after every
  test was green: the notice said *"2 seats are being held for you"* and the date under it said
  *"Full"*. The fix is `withOfferedDate`, which joins the two server answers in the one place that
  holds both — **and decides nothing on its own**, because the booking is refused by
  `ClaimWaitlistOfferCommand` whatever the browser believes. The step itself needed **no change
  at all**; it has honoured `fitsGroup` since `TP-42`. Watched failing: a no-op join turned **4
  frontend tests** red, including the first spec this screen has ever had — which renders the
  step and asserts the offered date arrives `aria-pressed="true"` saying *"2 seats left"*, in both
  languages, because that is what a visitor is actually sent.
- **`get-quote.query.ts` held a second copy of the seats arithmetic** — `Math.max(row.seats -
  row.seatsSold, 0)` — and had never called `seatsLeft`. Making `seatsOffered` required flagged
  four callers and **not that one**, because a copy of a rule is not typed against the rule.
  **Seventh time** for this fault in this repository (`seatsFor`, `DEFAULT_CHILD_PCT`, the photo
  maps, `travellers-text`, `scheduleFrom`, `translatedOf`, this).
- **Porting the prototype's filter would have offered nobody anything.** `pxRemind` requires
  `w.customer` — an account — and `TP-47` leaves `customerId` **null on every entry**, because
  the website is anonymous and asking who an address belongs to is the account-enumeration
  question `TP-44` refused to answer in public. So guests are on the list by necessity, not by
  choice, and the email goes to the address they gave.
- **Lapse-then-offer is not load-bearing, and the comment that said it was is corrected.** The job
  was written in that order on purpose, so a seat freed by a lapsed offer can go to the next
  person in the same run — and **swapping the two passed**, because the hold is computed from
  `offer_expires_at > now()` and not from the status. Removing the lapse altogether **does** turn
  2 integration tests red, so the step is needed and its position is not. Measured rather than
  argued, which is the only way to know.
- **I claimed a live defect that was not one, and the guard that drove it is deleted.** A check
  that every number inside a translated sentence goes through `formatNumber` reported
  `onlySeatsLeft` on the date step; I "fixed" it, and `next build` answered `TS2345: Argument of
  type 'string'` — the step had been formatting that number since `TP-39`, twenty lines above.
  Both edits reverted, and the guard removed rather than narrowed: it called correct code a fault
  and sent me to break it. The real guard for this is rendering the page in Arabic and asserting
  there is **no Latin digit in the text**, which the new specs do and which cannot be wrong about
  working code.
- And two about the tools rather than the code. **Turbo served a cached `typecheck`** and I read
  5/5 as a pass while `next build` had three errors waiting; every check in this entry was rerun
  with `--force`. And **renaming a template's payload field strands messages already written**:
  the outbox deliberately decouples writing from sending (`D36`), so a 39-hour-old worker
  container went on validating `offerExpiresOn` against rows carrying `offerExpiresAt` and marked
  a real message `failed`. Not a defect — but a payload rename is a deploy-order question, and
  the queue is where it shows.
- **And one found while raising `TP-460`: a new backlog task inserted mid-list silently repoints
  every Jira key after it.** `build.mjs` derives each task's ref from its position in `TASKS`
  (`T1`, `T2`, …) and `jira-keys.json` maps that ref to a real key, so adding the language-switch
  entry above the `hold_expired` one renumbered `hold_expired` from `T41` to `T42` — leaving
  `T41 → TP-459` pointing at a task that is no longer `T41`. Caught by reading the rebuilt
  `backlog.json` before creating anything. The entry was moved to the end instead, and `source.mjs`
  now says above `TASKS` that a new one goes there and why. **A generated identity map is only as
  stable as the thing it is generated from.**

**One finding went on the board rather than into this task: the language switch drops the query
string.** `usePathname` gives a path and no search, so `/book/luxaswan5?offer=…` switches to
`/ar/book/luxaswan5` and the offer is gone — and `/programmes?city=luxor` has lost its filter the
same way since `TP-39`. Read off the live page's own markup, not reasoned. It is **not two lines**:
the switch sits in the site header, `useSearchParams` in a layout component opts every static page
into client rendering, and the alternative is threading the search down from each page. That is a
decision about how the whole site is rendered, which is why it is **`TP-460`** under `TP-4` and not
a paragraph here — ranked after `TP-459`, for the same reason `TP-455` was ranked before `TP-39`:
the longer a rendering fault waits, the more pages are built on top of it.

**`TP-459` the traveller is told their hold ran out (2026-12-28) — a template that had sat with no
caller for five days**

`UC-J01`'s last acceptance criterion, open on a Done issue since 2026-12-21. `TP-103` built the
`hold_expired` template, its payload type and its test on 2026-12-23; `TP-76` releases an unpaid
hold every five minutes and **nothing wrote the row**, so a party whose seats went back lost them
in silence. **1,712 api tests across 95 files, 374 integration tests across 29 files.**

- **It is a call inside the transaction, not a `BookingCancelled` handler, and the issue asked for
  the handler.** `D53` made this ruling for the confirmation email five days ago and the argument
  is the same one: **pg-boss delivers at least once** and `outbox_messages` has no unique key, so a
  handler that is redelivered writes a second email about one cancellation. The transaction that
  cancels is already exactly-once. Said on the issue rather than built as written.
- **And the event could not carry the message even if it were safe.** `BookingCancelled` is
  `{ bookingId, reference, departureId, seats, reason }` — no customer, no address, no language, no
  programme, no date — so a handler must re-read the booking, which by then says `cancelled`
  whoever cancelled it. `SendPaymentEmailCommand` wrote the general rule down in `TP-53`: *"An event
  is still the right shape where **another module** has to act … Email is not one of those: this
  module owns every fact the message carries."*
- **The handler would also have had to tell two cancellations apart.** `TP-52` publishes the same
  event when a customer cancels on screen, and `D59` deliberately sends **no** email for that — the
  person is looking at the figure and the reason on the screen that did it. Reading `reason` inside
  a handler to decide whether to email is a second opinion about a rule the command already knows.
- **`bookLink` is extracted to `modules/catalog/domain/`, because this is its second caller.**
  `TP-78` built the booking page's address inline in `OfferWaitlistSeatsCommand` six days ago; a
  copy here would have been **the eighth time** this repository wrote one rule twice (`seatsFor`,
  `DEFAULT_CHILD_PCT`, the photo maps, `travellers-text`, `scheduleFrom`, `translatedOf`,
  `seatsLeft`). It lives in `catalog` because `booking` and `availability` both import it and
  neither imports the other, and the path is built from the programme's own slug. Five tests,
  including that the offer form is byte-identical to what `TP-78` already sends.
- **Watched failing, twice.** The email call removed from `ExpireHoldCommand` → **3 integration
  tests** red, and the other two correctly stayed green: they assert a message is **not** written,
  for a hold that has not run out and for somebody the provider says has paid. The language taken
  from a constant instead of the booking → **1** red, the one that asserts it. Both restored, the
  suite green at 374.
- **Seen running**, the API and the worker built and started on the host against the Docker
  PostgreSQL and Mailpit. The worker logs `Running 11 job handlers: … expire-holds …`. Two bookings
  were made through the real website checkout — `TP-ABUS-1300` in English and `TP-ABUS-6125` for a
  customer whose locale is `ar` — their holds were moved a minute into the past, and **the cron
  fired on its own at 12:20:02 UTC**: `Holds past their time: 2 — released 2, confirmed 0 …`, with
  **one `pending` row per booking** and not one more. The dispatcher's own cron then sent them a
  minute later — `Outbox: 2 claimed — sent 2, failed 0` — and Mailpit held both: *Your held seats
  were released · TP-ABUS-1300* in English, and «تم إلغاء حجز مقاعدك المؤقت · TP-ABUS-6125»
  `lang="ar" dir="rtl"` with «مرحبًا سلمى،» and the Arabic date, each saying **nothing has been
  charged** and linking back to `/book/abusimbel`.
- Checked: **1,712 api tests** across 95 files, 57 shared, **374 integration** across 29 files,
  `depcruise` clean (438 modules, 1,585 dependencies), `typecheck` 5/5, `lint` and `format:check`
  clean, and both contract halves regenerated and **unchanged** — this task adds no HTTP at all, so
  the frontend is untouched.

**`TP-459` found two things, and the first one broke a suite that had nothing to do with it**

- **`child-takes-a-seat.int-spec.ts` creates outbox rows now and cleaned up none of them.** It runs
  `ExpireHoldsJob` for `TP-453`'s hold-release case, so the moment releasing a hold started writing
  an email it started leaving a `pending` row behind — and `email-outbox.int-spec.ts`'s dispatcher
  claims **everything due, by design**, so that suite failed with `claimed: 2, sent: 2` where it
  asserts one. **Exactly the fault `TP-53` found in three suites and `TP-371` in five**, and the
  same fix: the suite deletes what it creates, by the address prefix this run owns. The full suite
  then passed twice over with **zero outbox rows left in the database**, which is the only way to
  know. *A change to a shared path makes somebody else's suite create rows it never used to* — the
  third time, so it is worth expecting rather than discovering.
- **No booking row is ever locked anywhere in this repository, and two workers would release one
  hold twice — `TP-462`.** Every `FOR UPDATE` is on a departure, a voucher, an invoice, an outbox message or
  an idempotency key; `ExpireHoldCommand` and `CancelBookingCommand` both `findUnique` the booking,
  release the departure's seats and then update the booking — so two transactions reading the same
  held booking both pass its status check and both give the seats back, and since this task both
  also write the email. **It is not reachable today**: `JobRunner` subscribes with `batchSize: 1`
  and there is one worker container, which makes it the same shape as `D13`'s sessions and `D19`'s
  sign-in counter — right with one instance, silently wrong with two, and scaling the worker is a
  configuration change nobody would test for this. It is **not a two-line fix**, which is why it is
  its own issue and not a paragraph here: locking the booking first gives booking-then-departure
  while `TakeSeatsCommand` locks departure-first, so the obvious lock is a deadlock under load.
  Fixing it means choosing one lock order, writing it down as a decision, and applying it to all
  three commands that touch both tables — `ExpireHoldCommand`, `CancelBookingCommand` and
  `CancelTripCommand`. **Ranked at the head of `TP-14` and not with the rest of `TP-8`**, because
  what it costs if it waits is genuinely nothing until a second worker exists, and putting it at the
  head of the backlog would raise a latent fault above `TP-461`, which is a live dependency of
  `TP-54`.

**And two smaller ones, neither in the code**

- **A Windows shell mangles Arabic inside a `curl -d` body, and the database is the only place that
  says so.** The first Arabic walk-through booking stored `????` for the customer's name — four
  `U+003F` — while the template's own Arabic rendered perfectly, so the subject looked right and
  the greeting did not. The request never carried the letters: Git Bash here is not on a UTF-8 code
  page. Sending the body as a file written in UTF-8 (`--data-binary @file`) stored `633 644 645
  649`, which is سلمى. **Read a non-Latin value back as code points before believing either the
  screen or a log**, and never conclude from a console that shows `?`.
- **`pnpm db:seed` does not clear `outbox_messages`, and nothing says so.** The seed's reset deletes
  bookings, and the outbox's `subject_id` is a plain column with no foreign key (one outbox serves
  bookings, customers and waitlist entries alike), so a reset leaves every message behind pointing
  at a booking that no longer exists. Not a production concern — bookings are not deleted there —
  but `CLAUDE.md`'s own advice is *"clean up a demo booking with `pnpm db:seed`"*, and that leaves
  the emails. Delete them by address after a walk-through, the way this one did.
- **`openapi.setup.spec.ts > gives every portal a page and its raw document` flaked under turbo**,
  passed alone, passed in a full direct run and passed through turbo again. This is the **third**
  sighting of a unit-test flake in this project and the **first time the test has been named** —
  the earlier two were lost to a `grep` filter on the output, which this file already warns against.
  Recorded, not called fixed.

**`TP-460` the language switch keeps the page (2026-12-28) — and the decision it was raised for
was answered by `next build`, not by an argument**

`LanguageSwitcher` pointed at `usePathname()`, which answers with a path and **no search**, so the
switch sent `/book/<slug>?offer=<token>` to `/ar/book/<slug>` — the waitlist offer `TP-78`'s email
had just granted, gone, with the visitor's own date then reading **full** — and `/programs?city=luxor`
back to all twelve programmes. **571 frontend tests** (was 566), 243 of them in the website. The
ruling is `D60`.

- **The whole of the decision is one measurement.** `useSearchParams()` opts the client tree **up
  to the closest `Suspense` boundary** into client rendering, and this switch sits in the site
  header that every page draws — so the issue asked for a choice between a boundary whose fallback
  is the only thing in the static HTML, threading each page's `searchParams` down into the layout,
  or reading `window.location` after mount. **`next build` says none of them applies**: every route
  is `ƒ (Dynamic)` and has always been, because each one reads the currency cookie before it can
  price anything (`D50`), the catalogue comes from the live API, and `/programs` and `/book/[slug]`
  read their own `searchParams` already. The one static route is Next's **built-in** `/_not-found`
  — there is no `src/app/not-found.tsx` — and it does not render the shell. So the fix really is
  three lines, and the reason it is safe is written down rather than assumed.
- **`.toString()`, not an object.** It keeps the parameters in their order and keeps a repeated key
  (`?city=luxor&city=aswan`), which `Object.fromEntries` would collapse to one. There is a test for
  exactly that, because it is the half a careless version loses.
- **The currency switch is not the same problem and is left alone.** It is buttons, because the
  currency is deliberately not in the address — otherwise every page would have two URLs with the
  same content — and `router.refresh()` re-renders the address the visitor is already on. Checked
  before concluding it, not assumed from the symptom.
- **`next-intl` writes the prefix for English too, and the spec asserts what a browser is given.**
  A `Link` with an explicit `locale` produces `/en/programs?city=luxor`, not `/programs?...`,
  although `localePrefix` is `as-needed` — which is its own correct behaviour, since the middleware
  then takes the language from the address rather than from the cookie it is about to replace, and
  `/en/…` settles on the canonical `/…` in one hop. The first draft of the spec asserted the
  unprefixed form and was wrong about the library, not about the fix.
- **The spec stubs `next/navigation` and nothing else**, so `next-intl`'s own `usePathname` and
  `Link` run on top of it exactly as they do in a browser — which is what puts the thing most
  likely to fail silently under test: that `Link` passes a query string through instead of parsing
  the address and dropping it.
- **Watched failing.** The search dropped turned **4 of 5** red, and the fifth — a page with no
  search at all — correctly stayed green, which is the one case where the old code and the new
  code agree.
- **Seen running**, the built site on `:3210` against the real API and the Docker PostgreSQL and
  MinIO. `/programs?city=luxor&type=day` renders
  `href="/ar/programs?city=luxor&type=day"`; `/book/luxaswan5?offer=…` renders
  `href="/ar/book/luxaswan5?offer=…"`; `/destinations` renders `/ar/destinations` with **no
  question mark**; and the Arabic page carries the filter back the other way. Then the proof that
  matters: `/ar/book/luxaswan5?offer=…` renders «هذا الرابط لم يعد يفتح عرضًا» in a real
  `<p class="…_gone">`, while the same path **without** the token has that sentence only inside
  `NextIntlClientProvider`'s serialised messages and in no element at all — so the token survives
  the switch and the Arabic page acts on it.
- Checked: **571 frontend tests** (50 shared, 32 ui, 243 website, 246 dashboards), `typecheck`
  5/5, `lint` and `format:check` clean, and `next build` with the **same** route table as before —
  seven routes, all dynamic, no de-opt and no `useSearchParams` warning, which is the measurement
  the decision rests on, taken again after the change. The backend is untouched.

**`TP-461` the audit log is written to (2026-12-28) — a table that had existed for a month with
nothing in it**

`audit_log` has been in `audit.prisma` since `TP-88` and **a grep of `apps/api/src` for
`auditLog` found only the generated Prisma client**. Three acceptance criteria rest on it —
`UC-S01`'s *"every sign-in is recorded"*, `UC-S02`'s *"every save is recorded"* and `UC-J05`'s
*"flagged for Finance"* — and `UC-S23` is the screen that reads it. `modules/audit` is the tenth
domain module. **1,803 api tests across 99 files, 64 shared, 384 integration across 30 files.**

- **It takes the caller's transaction, and that is the whole shape of it.** An audit row for a
  change that was rolled back is a log of something that never happened; a change that committed
  with no row is a change nobody can find. Both are worse than either being slow, so the row
  commits with the thing it describes — `D36`'s argument for the outbox, one table over. A caller
  with nothing to be atomic with passes the client itself, which is the right call for a job
  reporting a finding. **Watched failing**: writing outside the caller's transaction left the row
  behind after the rollback, `expected 1 to be +0`.
- **Masked on the way in, never on the way out.** Masking on read is the mistake that looks like
  the same thing: the value would be in the column, in `pg_dump`, in the WAL and in every backup,
  and one query that forgot the masking function would publish it (Law 151 of 2020). `redact`
  runs inside the command, so no caller can forget.
- **The list is tested against the field names this product actually holds**, read out of
  `prisma/schema/*.prisma` rather than invented: `passwordHash`, `tokenHash`, `offerTokenHash`,
  `totpSecretEncrypted`, `numberEncrypted`. A list tested against `{ password: 'x' }` proves the
  obvious case and nothing about the holes — and **the first break of it was not a break**:
  dropping `encrypted` from the list left the suite green, because the one field the test used
  (`totpSecretEncrypted`) is already caught by `secret`. The real field that entry exists for is
  `customer_documents.numberEncrypted`, a passport number whose column name is the only clue that
  it is one. Both specs test it now, and both go red without the entry. **A break that is not a
  break is worse than no break**: it says the list is covered when one entry of it is not.
- **`code` is deliberately not masked**, with the reason written beside the list. In this product
  it is far more often a currency, a voucher, an error or a programme type, and masking all four
  would leave a log nobody can read. What keeps `D54`'s six digits out is that the interceptor
  never records an `auth` route at all.
- **The interceptor is provided and applied nowhere**, and that is said on the issue. Registered
  globally it would record the website's and the client dashboard's bodies — a booking, a password
  reset, a waitlist entry — which is not *"every admin write"* but *"every request body anybody
  ever sent"*. The admin portal applies it (`TP-54`); `portals/admin-dashboard/` does not exist.
  The same position `TP-370`'s state machines, `TP-99`'s lock and `TP-100`'s gateway were each in.
  It **refuses a non-staff actor anyway**, as a fail-safe, and that is three of its tests.
- **It records `after` and never `before`.** An interceptor runs outside the handler and has no
  idea what the row looked like. So it is the net, and a command that wants the old state records
  its own row — which is also the only way to get one inside the change's own transaction.
- **`tap`'s success branch only**, so a 4xx or a 5xx writes nothing: a refused write changed
  nothing, and a log full of attempts is a log nobody can read for changes. The one place where
  the **failed** attempt is the interesting one is a sign-in, which is exactly why the auth routes
  are left to `UC-S01`'s own command.
- **It never fails the request.** The write happens after the response is on its way and outside
  the handler's transaction, so there is nothing left to roll back; a row that could not be
  written is logged at `error` and the caller gets the answer they earned. The alternative is a
  500 for a change that already committed, which tells the caller the opposite of the truth.
- **Watched failing, eight times.** `password` dropped from the list → **7** red; `encrypted`
  dropped (after the fixture was fixed) → 1 unit and 1 integration red; `system` dropped from
  `AUDIT_ACTOR_TYPES` → 2 red; the `<entity>.<verb>` check neutered → 2 red; the non-staff
  fail-safe removed → 3 red; writing outside the caller's transaction → 1 red; a second audit
  permission added → 1 red; an invented section → the import itself refused it. All restored, all
  green.
- **Seen running**, the compiled application built by `nest build` and started against the Docker
  PostgreSQL. `AuditModule dependencies initialized` is in the startup log and `/health` answers
  `ok`. Then five writes through the real `RecordAuditCommand` out of the real module graph: a
  staff cancellation with `before` and `after` and an IP; a staff record carrying a password hash,
  a TOTP secret and a passport, which came back out of the `jsonb` as
  `{"email":"ops@tourpass.test","travellers":[{"fullName":"Nadia Farouk","passportNumber":"[redacted]"}],"passwordHash":"[redacted]","totpSecretEncrypted":"[redacted]"}`;
  a job with `system`, no actor id and no IP; a rollback that left **0 rows**; and
  `"Cancelled the booking" is not an audit action.` refused before anything was written. Cleaned
  up afterwards: 0 rows for the walk-through entity, and 0 in `audit_log` at all.
- Checked: **1,803 api tests (+91)** across 99 files, **64 shared (+7)**, **384 integration
  (+10)** across 30 files, `depcruise` clean (**448 modules, 1,625 dependencies**), `typecheck`
  5/5, `lint` and `format:check` clean, and the contracts untouched — this task adds no HTTP at
  all. `pnpm db:seed` now loads **7 permissions and 11 role grants** where it loaded 6 and 10.

**`TP-461` found four things, and the first was caught by a guard at the moment of import**

- **The permission is `settings.audit`, not `audit.view`, and the catalogue refused the invented
  one before a single test ran.** `sectionOf` answered *"audit.view does not start with one of
  the sixteen sections"* at import, which is `TP-104`'s design working exactly as written — a
  route guarding itself with a code nobody granted is a route nobody can reach, and that is worth
  finding on the way up. The right section was then read out of the prototype rather than chosen:
  `tourpass-admin.html`'s own comment lists the Settings hub's section kinds as *"'form' …,
  'look', 'ws', 'pl', 'team', 'agset', 'rules', 'wa', 'audit'"*, so **the audit log is a panel
  inside Settings** and needs no seventeenth section. The level is `full` because `settings: 3`
  is the **owner alone** in `seed-db.json` while the manager holds 2, which is what `UC-S23`
  ("Owner") already said — verified by seeding and reading the grant back: `settings.audit
  granted to: [ 'owner' ]`. `permissions.ts`, which the plan put in every module, is therefore
  **not built**: `modules/settings` has none either, and one list is what stops two modules
  claiming a code.
- **`packages/shared/src/access/catalog.ts` had no spec at all**, and every check in it is a
  throw at import time — so the only thing that had ever exercised them was the process starting.
  Seven tests now, and **two of the eight breaks above are theirs**: a second audit permission,
  and a code naming no section. There is deliberately no `settings.audit.clear` and never will
  be — `audit_log` is append-only, which `audit.prisma` says in the schema by giving it
  `created_at` and no `updated_at`, and a permission to change it would make every row worth
  less.
- **`redact` returned `unknown` and the column would not take it.** `pnpm typecheck` is what said
  so: Prisma types a nullable `Json?` input as `NullableJsonNullValueInput | InputJsonValue`, and
  **a plain `null` is neither** — so the comment claiming *"a nullable `Json?` column takes a JSON
  null happily"* was false, and the right answer is `Prisma.DbNull`, which is SQL NULL, not
  `Prisma.JsonNull`, which stores the JSON value and reads back the same through Prisma while a
  `WHERE before IS NULL` misses it. `redact` is typed `JsonValue` now, so the call site casts
  nothing. The same pass found two more values `jsonb` refuses outright — **`NaN` and
  `Infinity`** — which a computed figure that came out wrong would have brought a whole audit row
  down with.
- **`nest build` found two errors `tsc -p tsconfig.json --noEmit` had already passed**, and the
  reason is the recorded one: `pnpm typecheck` is **three** `tsc` runs. Run the command CI runs.
- And one about this machine, not the code: **`TaskStop` on the shell did not stop the API
  process it had started**, so a stale `node dist/main.js` went on answering `/health` with
  `uptimeSeconds: 2647` while the new build failed behind it with `EADDRINUSE`. A reading of
  `/health` is only evidence if the uptime says it is the process you just started. Stopped with
  PowerShell by command line, which is what this file already records for the worker.

**`TP-80` reconcile payments with Paymob (2026-12-29) — and nothing in this product had ever
compared the two figures**

`UC-J05`. Every night the worker asks the provider about yesterday's unanswered payments, confirms
the ones that had been paid, and **flags a difference for Finance** — which is criterion 2, and
until this task there was nothing to flag it with. **1,816 api tests across 100 files, 396
integration tests across 31 files.** The four rulings are `D61`.

- **The defect was in work that has been green since 2026-12-18.** `ApplyPaymentEventCommand`
  credited `payment.amountMinor` — **our** figure — and never once read `event.amount`, in the
  webhook path and the inquiry path alike. A provider that took a different amount was recorded as
  having taken ours, silently, with nothing anywhere comparing the two. `domain/reconciliation.ts`
  is that comparison, and `paid_minor` now records **money received**, which is what the column
  means.
- **The flag is a row in `audit_log`**, written by `TP-461`'s `RecordAuditCommand` inside the
  payment's own transaction. Four alternatives were weighed and one of them is a trap: a row in
  `payment_events` would collide with the provider's **real** callback on
  `provider_event_id` and suppress it. A `payment_status` member is wrong because the payment did
  succeed; a column on `payments` is a flag nothing reads, while `TP-75` already builds the screen
  that reads `audit_log`; a `BookingNote` cannot be written by a job at all, because `staff_id` is
  not nullable.
- **`SCHEDULED_QUEUES`, not `SWEEP_QUEUES`, and the distinction is load-bearing.** A sweep deletes
  rows whose window the reading query enforces anyway, so a missed run compensates itself.
  **Nothing else reconciles a payment** — if this does not run, money stays lost, which is the user
  story in its own words.
- **Yesterday is Cairo's yesterday.** `cairoDayStart(cairoDay(now))`, so *"yesterday's payments"*
  means a day that has ended where the business is; reading it off a UTC date would make the job
  disagree with every invoice (`D12`), and building the boundary with `toISOString()` is the fault
  this project has now found twice — `balanceDueOn` (`TP-36`) and a test that was green for
  twenty-two hours a day (`TP-51`).
- **`expire-holds` was not already doing this.** It asks about a booking whose **hold** is lapsing,
  and only then. A payment on a booking confirmed some other way, or whose hold was already
  cleared, or that never had one, was asked about by nothing and sat `pending` for ever.
- **The seed's 75 payments are skipped, and that is the filter rather than luck.**
  `StalePaymentsQuery` takes only a payment with a provider reference, and `seed.mts` writes no
  `idempotencyKey` at all — there is nothing to ask the provider about. Verified by counting:
  **75 with no reference, 1 with one**, during the walk-through.
- **One entry per booking, not per payment.** Each attempt is its own row (`TP-45`), so a card
  declined and retried leaves several pending references on one booking and
  `ReconcilePaymentCommand` already walks all of them.
- **An unanswerable provider is not a difference.** `Reconciliation` keeps three members so the job
  cannot confuse *"the provider says nobody paid"* with *"the provider did not answer"*, and the
  second leaves the booking exactly as it was for the next run (`D47`).
- **Watched failing, ten times.** The timeout path reporting `unpaid` → 1 red; the flag not written
  → 2; crediting what we asked for → 2; a currency mismatch credited anyway → 1 unit and 1
  integration; a refused payment flagged too → 1; the query ignoring the day boundary → 1; no
  deduplication → 1; the job unwired from `PaymentsModule` → 2 unit tests naming the queue; and the
  two on the `unreadable` rule below → 1 unit and 1 integration, then 3 unit. All ten restored, all
  green.
- **Seen running, in two halves, because the fake's script lives in one process.** The real worker
  logs `Running 12 job handlers: … reconcile-payments` where it logged eleven; a booking made
  through the real website checkout, its deposit started and its payment back-dated past the Cairo
  day start, was picked up by a job sent to the queue — `Payments unanswered before
  2026-12-28T22:00:00.000Z: 1 bookings — 0 had been paid, 1 had not, 0 could not be asked, 0
  failed`, finding **exactly one booking and none of the seed's 75**. Then the same compiled worker
  graph with the provider scripted: `TP-ABUS-6527` whose figures agree → `confirmed`,
  `deposit_paid`, **paid 3800**, `heldUntil` null, one `payment_events` row with
  `signature_valid: false` and **no flag**; `TP-ABUS-5021` where $45 was taken for a $38 deposit →
  `confirmed`, **paid 4500**, and an `audit_log` row reading `before {3800 USD}` / `after
  {4500 USD}` with the log line naming the 700. Reseeded afterwards: 73 bookings, 25 customers, 75
  payments, 0 audit rows, 0 invoices, 0 outbox rows.
- Checked: **1,816 api tests (+13)** across 100 files, 64 shared, **396 integration (+12)** across
  31 files, `depcruise` clean (**452 modules, 1,642 dependencies**), `typecheck` 5/5, `lint` and
  `format:check` clean, and the contracts regenerated and **unchanged** — this task adds no HTTP at
  all, so the frontend is untouched.
- **The reverse direction is deliberately not found** and that is on the issue: a transaction at
  the provider with no row of ours. `PaymentGateway` has no list-transactions operation and
  Paymob's published collections carry none, so building it would be inventing an endpoint —
  `TP-100`'s own rule, that an adapter written against nothing is worse than none because it looks
  finished.

**`TP-80` found a ruling by running it that reading the code would not have produced**

- **A succeeded payment cannot have taken nothing, and both adapters say it did.** The first
  walk-through confirmed a booking and credited **nought**, flagging a difference of
  *"we asked for 3800 and 0 was taken"*. `FakeGateway` had answered nought because the payment's
  intent was created in the **API** process and the job ran in another — but the real adapter does
  the same thing: `paymob.gateway.ts` parses `Number(transaction['amount_cents'] ?? 0)`. So a
  callback whose amount we failed to read would, under a plain two-way comparison, credit
  **nothing** for a payment that really went through — and `send-balance-reminders` would then
  chase the customer, and `expire-holds` would eventually take the seats of a booking that is paid
  for. Nought against a success is a **parse failure, not a refund**, so `Mismatch` has a third
  kind and the row's own figure is credited. **It is the one case where believing the provider is
  worse than believing the row**, and a version shipped on reasoning alone would have had it the
  wrong way round.
- **`tsc` is what demanded the exhaustive switch.** Adding the third kind made the ternary in
  `flagForFinance` fail to compile — `Property 'differenceMinor' does not exist` — so it is
  `sentenceFor` with a `switch` and **no `default`**, the device `D51`'s `travellerFieldProblem`
  uses: a fourth kind fails to compile instead of being logged as a blank.
- **Two of my own "watched breaks" were no-ops, and the test output was honest while the break was
  fiction.** A one-line replacement of code prettier had wrapped into a block matched nothing, and
  removing the currency guard matched nothing because `creditableMinor` is a ternary and not an
  `if`. Both reported **every test green**, which reads exactly like a test that does not work.
  **Verify that a break landed before believing what it proves** — `grep` the file, do not trust
  the editing script — the same lesson as `TP-461`'s `encrypted`, where a break that was not a
  break said a list was covered when one entry of it was not.
- **And one of the tests really was vacuous.** *"Leaves today's payments alone"* compared the
  query's **booking** refs against a **payment** reference, so it could never have contained it and
  could never have failed. Found by break 6, which it ought to have caught and did not.
- **`cannotBeAsked` is one-shot on purpose** (`D28` — the fake times out, then a retry succeeds), so
  a test cannot script it and then ask twice: the first version of the unanswerable case asked the
  job and then asked the command, and the second ask was answered and reported `paid`. It asks the
  command **once** now.
- **`pnpm db:seed` does not clear `outbox_messages`**, which `TP-459` recorded and this task hit:
  the real worker's `expire-holds` cancelled the seed's one October hold and wrote two
  `hold_expired` messages, and the full integration suite then failed one dispatcher test, because
  it claims everything due by design. Delete them after a walk-through; a reseed does not.

**`TP-54` sign in with 2FA (2026-12-29) — the fourth portal, and the first screen behind a staff
password**

`UC-S01`. `POST /api/v1/admin/auth/sign-in` answers a **challenge**, `POST /auth/verify` spends it
and sets the session, and five wrong passwords lock the account and tell an owner. The admin shell
draws the menu from the signer's own section levels. **1,968 api tests across 109 files, 419
integration tests across 32 files, 647 frontend tests.** The eight rulings are `D62`.

- **The password step answers a challenge, not a session, and that is the whole shape of it.** A
  `tp_staff` cookie written before the second factor is a session somebody holds with one of the two
  things we asked for — and `SessionMiddleware` would set `req.actor` from it. So the first step
  writes a `staff_sign_in_challenges` row, returns an opaque token and sets no cookie, and a new
  challenge **deletes that person's earlier ones**: two tabs open on the sign-in page must not leave
  two live doors.
- **The TOTP secret is really encrypted, and the box is not inert when the key is missing.**
  `platform/crypto/secret-box.ts` is AES-256-GCM over `node:crypto`, `v1.<iv>.<tag>.<ct>` in
  base64url with the version in the ciphertext so a second scheme can be told apart. Every other
  optional dependency in this product reports `skipped` and carries on (`SENTRY_DSN`, the bucket,
  the mail transport); this one **refuses**, because a secret stored in the clear is not a feature
  switched off — it is the thing the column exists to prevent, and `iam.prisma` has promised
  `totpSecretEncrypted` since `TP-88`.
- **Two refusals, and the code is verified before the challenge's state is read.** A wrong code is
  `TWO_FACTOR_INVALID`, **401 and bare**, so the field keeps focus and nothing is disclosed; a
  challenge that has lapsed or been spent is `TWO_FACTOR_EXPIRED`, **409**, which sends the page
  back to the password. The order is `D54`'s, two days on: somebody who typed the right six digits
  has proved they can read the authenticator and is owed the reason, while a stranger typing
  `000000` at a spent challenge is told nothing.
- **Five wrong *passwords* lock the account; a wrong code never counts against it.** The two are
  different facts — a wrong password is somebody who may not be the holder, a wrong code is the
  holder's own clock or thumb. The lock emails **the oldest active owner read from the table**, not
  an address in configuration: an owner who has left is an address nobody reads, and the owner is
  already the role with `settings: 3`.
- **`staff_locked` is the eighth outbox template**, with `OutboxSubjectKind.staff` beside it —
  `notify` has carried a subject kind since `TP-103` and every one of them was a customer's. The
  link in it comes from **`PUBLIC_ADMIN_URL`**, a fourth public address beside the API, the website
  and the client app, with no production default.
- **The menu comes from the section levels, and the role's name is data.** `menuFor(levels)` draws
  only the sections the signer reaches, in the prototype's own `NAV` order read out of
  `tourpass-admin.html`, and a section at level 0 is **absent rather than disabled**: a greyed row
  tells somebody what the business does and that they may not see it. The name beside it is
  `roles.name` out of the database, so a renamed role renames itself with no deploy.
- **The levels grid is published as an object, not a record** — one optional property per section —
  and that is a decision about the contract rather than about the API. See the finding below: a
  record published nothing a client could read.
- **No new permission section.** `TP-104`'s catalogue is untouched: signing in is not a permission,
  it is the thing permissions hang off, and the sixteen sections already name everything the menu
  draws.
- **Watched failing, fourteen times.** On the backend: the cookie set before the second factor → 3
  integration tests red; the challenge not deleted on a new one → 1; the code checked after the
  state → 2; a wrong code counted against the lock → 2; the lock email not written → 1; the secret
  box made inert → 2; `lastTotpStep` not advanced, so a code works twice → 1 unit and 1 integration.
  On the frontend: `menuFor` stops hiding → **8** red, criterion 3 in both languages from two specs;
  a class the stylesheet does not declare → 1; an Arabic section label deleted → 2; `String(open)`
  instead of `formatNumber` → 1; the challenge token put in a hidden input → 2; a
  forgotten-password link on the staff form → 2. All restored, all green.
- **Seen running**, the API and the worker built and started on the host against the Docker
  PostgreSQL and Mailpit. A staff member was created with a real encrypted secret and
  `twoFactorOn`; `GET /auth/me` with no cookie → **401**; the password at a **different spelling of
  the address** → `{"next":"verify","challengeToken":"yep-…","minutesValid":5}` with **no cookie**,
  and `/auth/me` still 401; `000000` → **401 `TWO_FACTOR_INVALID`, bare, with no `details`**; the
  real code → **200** with the whole profile, `roleName {"en":"Manager","ar":"مدير"}`,
  `levels {"team":2,"settings":1}` and a `tp_staff` cookie; the same code and challenge again →
  **409 `TWO_FACTOR_EXPIRED`**; sign-out → **204** and `/auth/me` **401 while still holding the
  cookie**. Then the lock: five wrong passwords left `status: 'locked'`, `failedSignIns: 5`, an
  audit trail reading `sign-in-failed ×4 → staff.lock → staff.sign-in-blocked` — the fifth attempt
  is recorded as the lock rather than a fifth failure, which two specs assert — and **exactly one**
  `staff_locked` row addressed to the seeded owner. The **right** password after the lock answered
  `401 SIGN_IN_INVALID`, the same refusal as a wrong one. The worker's dispatcher then sent it on
  its own (`Outbox: 1 claimed — sent 1, failed 0`) and Mailpit held *A staff account has been
  locked*, naming the person, the address, the attempt count, the IP and
  `http://localhost:5175/staff`. Cleaned up afterwards: the walk-through member, its challenges,
  sessions, audit rows and outbox row deleted, Mailpit emptied, and the database reseeded.
- Checked: **1,968 api tests (+152)** across 109 files, 64 shared, **419 integration (+23)** across
  32 files, **647 frontend (+107)** — 50 shared, 32 ui, 243 website, **322 dashboards (was 246)** —
  `depcruise` clean (**481 modules, 1,759 dependencies**), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `admin.json` went from **0 paths and 2 schemas to 4 and 7**, with `Staff`,
  `StaffLevels`, `SignIn`, `Verify` and `Challenge` in it.
- **`D34` holds, measured on the built bundles.** The admin bundle is 532 KB and carries
  `sign-in/verify` and mentions `trips/` nowhere; the client bundle is 568 KB and carries `trips/`
  and no verify step; the agent bundle is 224 KB and carries neither.
- **`TP-360`, QA on staging, stays To Do**, because there is no staging server — the same position
  every story's sixth sub-task has been in since `TP-85`.

**`TP-54` found seven things, and one of them had published a contract no client could read**

- **`toOpenApi30` silently dropped `propertyNames`, so the levels grid generated as a value with no
  type.** zod's `z.partialRecord(z.enum(SECTIONS), level)` becomes
  `{ type: 'object', propertyNames: {...}, additionalProperties: {...} }`, and OpenAPI 3.0 has no
  `propertyNames` at all — so the translator threw the keys away, orval generated
  `StaffLevels = { NUMBER_1: 1, NUMBER_2: 2, NUMBER_3: 3 }` as a **const with no type**, and
  `levels[section]` did not compile. Two fixes, and the second is the one that matters: the grid is
  published as an object built from `SECTIONS`, one optional property each; and **`propertyNames`
  now throws**, naming the path and the fix, because a translator that quietly drops a constraint
  publishes a document that is wrong in a way nothing downstream can detect. `TP-439` found the same
  shape of fault — a contract that was decorative — and this is the guard for the next one.
- **The seed had been calling every role by its own code, in both languages.** `seed.mts` wrote
  `name: translated(role.id, role.id)`, so `roles.name` was `{"en":"manager","ar":"manager"}` for
  all nine — invisible while nothing read the column, and the first thing `GET /auth/me` would have
  put on a screen. `ROLE_NAMES` in `mapping.mts` is the fix: five of the nine are the prototype's
  own words from `design/admin-strings.js` (`roleOwner`…`roleSupport`) and four are ours, said to be
  ours. The **fifth** seed defect of the same family — a column written with whatever was to hand
  because nothing was reading it yet.
- **`@tourpass/shared` on the frontend has no access module**, and `import { SECTIONS }` from it
  resolved to nothing: `SECTIONS is not iterable` at run time, with `typecheck` green, because the
  two workspaces have two packages of that name and only the backend's knows about permissions. The
  menu takes the sixteen sections **from the generated contract** instead, which is the one thing
  both sides are guaranteed to agree on — and a spec asserts `MENU_ORDER` sorted equals
  `ALL_SECTIONS` sorted, so a seventeenth section added to the API fails a frontend test.
- **`totpUri(secret, email)` let the walk-through swap them**, and the QR code it printed carried
  the address in the `secret` parameter and the secret in the label. The **function was right and
  the script was wrong** — which is exactly why two same-typed positional parameters are the defect:
  nothing can tell. It takes `{ email, secret, issuer? }` now, and a spec asserts which value lands
  where.
- **An undeclared design token and a comment that lied about the prototype**, both found by guards
  this repository already had. `admin-shell.module.css` read `var(--tp-surface-muted)`, which
  `tokens.css` does not declare — the browser drops the declaration and nothing reports it
  (`TP-272`). And `MENU_ORDER`'s own comment claimed the prototype's order while the list was
  alphabetical; the real `NAV` is in `design/tourpass-admin.html:5686`, with three entries that are
  not our sections and three renames, now written down beside it.
- **The per-IP rate limit fired in the middle of the walk-through**, 429 with
  `retryAfterSeconds: 900`, after five calls of which four were refusals telling me something true.
  This is **`D19` open item 1** for the third time — `TP-93` raised it, `TP-47` hit it, and it is
  worse on this screen than on either: a staff sign-in behind one office address means one person's
  five typos lock out the whole back office for a quarter of an hour. Not raised as a new issue and
  not quietly changed; the walk-through was finished with `RATE_LIMIT_IP_MAX=60` and the default
  left where `D19` puts it.
- **One suite needs the outbox table to itself, and no amount of hygiene elsewhere gets it there.**
  The full integration run went red on `email-outbox`'s `claimed: 1` while that file passed alone.
  Three suites run `ExpireHoldsJob`, and the job acts on the **seed's own lapsed October hold** as
  well as on their fixtures — so it writes a `hold_expired` message to a seeded customer that no
  suite created and no suite can match by its own address prefix. Every suite deleting what it
  writes is the rule this repository has learnt four times (`TP-53`, `TP-371`, `TP-459`,
  `TP-54`'s own staff rows), and it is **not sufficient**: the dispatcher claims everything due by
  design, which is the behaviour under test. `email-outbox.int-spec.ts` empties the table now
  rather than its own mailbox, with the reason written in it. Reproduced by reseeding — which puts
  the stale hold back — and watched going green.

**And one found by reading a delivered email rather than a test**

**Every message this product sends told its reader they had booked with us**, the staff security
alert included. The footer was written when every template went to a customer, so an owner being
warned that an account is locked was told *"You are receiving this because you booked with us"*.
`Layout` takes an `audience` now, with **no default** — a ninth template has to say who it is
written for — and the test was watched failing in both languages. Fixed inside this task rather
than filed, because it is one sentence in a file this task was already adding a template to.

**`TP-72` manage staff and roles (2026-12-29) — the back office can let somebody in, and an
integration test found a privilege escalation on the way**

`UC-S20`, the second story of `TP-10`. `GET /staff`, `POST /staff/invite`, `PATCH /staff/:id`,
`POST /staff/:id/disable`, `GET /roles`, `PUT /roles/:id/permissions`, the two public invitation
routes, and the three screens behind them. Until this, **a staff account could only be created by
writing a row by hand** — `TP-54` signed one in and nothing could make one. **2,097 api tests
across 116 files, 443 integration tests, 708 frontend tests.** The seven rulings are `D63`.

- **The editor offers only the levels the catalogue can store, and that is `D37` finally being
  read from both ends.** `grantableLevels(section)` reads the permission catalogue, so `team`
  offers `[3, 2, 1]`, `settings` offers `[3, 1]` and **fourteen of the sixteen sections offer
  nothing at all** — each module fills its own in as it lands. Four buttons everywhere would let an
  owner grant a level the database cannot hold, which reads back as something else the next time
  the role is opened. `GET /roles` publishes the lists, so the screen never guesses.
- **A grant carries the permission's own level, not the section's.** Granting `team: 3` stores
  `team.view` at *view* and `team.roles.edit` at *full*, because that is what each code is worth.
  The first version stamped 3 on every row, which broke `levelsOf(grantsFor(grid))` — the round
  trip `role-grid.spec.ts` asserts. Asking for a level nothing in a section needs settles **down**:
  `settings: 2` stores and reads back as 1, seen running as well as tested, because no settings
  permission is an edit.
- **The escalation, and it was already in the code when the test found it.** *"Refuses to change
  your own role"* came back `expected 204 to be 403`: the domain **allowed** editing your own row —
  changing your own name is legitimate — and nothing compared the grids. `team.edit` is level 2, so
  **a manager could `PATCH` their own id onto the owner role.** Closed with `gridWithin`, which is
  the prototype's own `aclWithin`, and the new `role_above_your_own` (403). It compares the
  **effective** grid the actor's role reaches, never a role name, so a custom role that happens to
  hold everything is treated as what it is. Watched failing: removing the check turned 2 integration
  and 2 unit tests red.
- **An invitation is the only way a staff account is created, and the person chooses their own
  password.** The row exists as `invited` with `passwordHash: '!'` — the value the seed writes for
  all 25 customers, which nothing argon2 produces can match — so an invited account cannot sign in
  before it is accepted and a lock cannot be spent against it. Accepting takes the link, a password
  and the **first authenticator code** together, so 2FA is enrolled before the account is ever
  active. **The prototype's `emCreate` is not ported**: it makes a temporary password out of the
  person's own name, email and phone, which is a password somebody else can work out from the same
  screen.
- **The invitation link is a one-time token, hashed exactly as a session is.** 32 random bytes,
  SHA-256, seven days, in the email's URL and nowhere else — the same shape as `TP-78`'s waitlist
  offer. A token that is spent, lapsed or never existed answers **404 `INVITE_INVALID`, all three
  identical** (`D55`), and `GET /auth/invite/:token` carries the role and the trip of a fresh TOTP
  secret but **no name and no email**, because whoever holds the link is not necessarily the person
  it was sent to.
- **A fresh secret on every open, and none of them stored until one is proved.** Opening the page
  three times answers three secrets and leaves `totpSecretEncrypted` null; the one that is written
  is the one whose first code checked out. So a reload is not a half-enrolled account.
- **The last active owner may be neither disabled nor demoted**, counted inside the transaction
  that would do it. Disabling ends **every session that person holds**, in the same transaction,
  which is the point of the action — seen running as `{"sessionsEnded": 1}`, with her cookie still
  in the jar and `/auth/me` answering 401. **The test signs the same person in on two devices**,
  because the criterion says *all* their sessions and one browser proves nothing about that: a
  command that revoked only the newest passed the one-device version and fails this one with
  `expected 1 to be 2`, watched both ways. Getting a second live session needed the **next period's
  code** — a code is spent the moment it is used, so a second device inside the same thirty seconds
  is refused by the replay guard, which is correct and is what makes a sleep the only other way.
- **A built-in role cannot be edited and a per-person override is not ported.** The nine roles
  `seed-db.json` carries are the business's own vocabulary; `tourpass-admin.html` has per-person
  overrides and `staff` has **no column for them**, so building them would mean a migration and a
  second place a person's access is decided.
- **`team.edit` is its own permission code**, not a reused `team.invite`: anybody who can invite
  would otherwise also be able to change what a colleague reaches, which is not the same decision.
- **Watched failing, nine times.** `gridWithin` removed → 2 integration + 2 unit red;
  `revokeAllFor` replaced with `0` → 1 integration + 2 unit; `grantsFor` stamping the section's
  level → 1 unit red and **the integration suite silent**, which is honest and is why the round trip
  is a unit test; the invite's `updateMany` turned into read-then-write → **green**, see the finding
  below; the same break against the barrier test → red; and four on the frontend — offering
  "disable" on your own row → 2 red, offering every level regardless of the catalogue → 2 red, a
  renamed stylesheet class → 1 red, a deleted Arabic key → 3 red across two specs.
- **Seen running**, the API and the worker built and started on the host against the Docker
  PostgreSQL, Mailpit and MinIO. An owner was created with a real encrypted secret and signed in;
  `GET /staff` answered **7 people with their roles and grids** and `GET /roles` **9 roles** with
  `sections: { settings: [3,1], team: [3,2,1] }` and `[]` for the other fourteen.
  `POST /staff/invite` with `Mariam@Example.INVALID` and `"  Mariam Adel  "` normalised both,
  wrote `status invited` with `passwordHash '!'`, an outbox row and a `staff.invite` audit entry;
  the same address again → **409 `EMAIL_TAKEN`**; signing in as the invited account → **401**.
  Mailpit held *Join the TourPass team* with `http://localhost:5175/invite/<token>`, "The link works
  for 7 days", and the footer **"you work on this account."** A wrong code → **401
  `TWO_FACTOR_INVALID` with no `details`**, the account still `invited`; the right one → **204** and
  `active`; the same link again → **404**. She then signed in with the password **she** chose, and
  `GET /staff` answered **403** — her role reached nothing. The owner granted
  `{ team: 1, settings: 2 }` and **the same cookie** then got 200, with `/auth/me` reading
  `{ team: 1, settings: 1 }`. A built-in role → 403 *"That role is built in and cannot be changed."*
  With `team: 2` she tried to put **herself** on the owner role → **403 "That role reaches further
  than your own."** Locked by hand and unlocked with `PATCH { unlock: true }` → `active`. Disabled →
  `{"sessionsEnded": 1}`, her cookie dead, again → 422, on herself → 422, an unknown id → 404. The
  audit trail read `staff.sign-in, staff.invite, staff.sign-in-failed, staff.accept-invite,
  staff.sign-in, staff.unlock, staff.disable`. Cleaned up afterwards: the two walk-through accounts,
  the role, its grants, the audit rows and the outbox row deleted, Mailpit emptied, the database
  reseeded — **staff 6, invites 0, outbox 0, audit 0, permissions 8, role_permissions 13**, where it
  held 7 and 11 before `team.edit`.
- Checked: **2,097 api tests (+129)** across 116 files, **64 shared**, **443 integration (+24)**,
  **708 frontend** (50 shared, 32 ui, 243 website, **383 dashboards**, was 322), `depcruise` clean
  (**508 modules, 1,919 dependencies**), `typecheck` 5/5 both sides, `lint` and `format:check`
  clean, `next build` and all three `vite build`s passing, and both contract halves regenerated:
  `admin.json` went from **4 paths and 7 schemas to 11 and 21**.
- **`D34` holds, measured on the built bundles.** The admin bundle is 564 KB and carries the
  invitation and the role grid; the client bundle is 576 KB and the agent bundle 224 KB, and
  **neither mentions `acceptInvite` or the roles screen**.
- **`TP-368`, QA on staging, stays To Do**, because there is no staging server.

**`TP-72` found four things, and the first is a page the menu would never have reached**

- **The menu builds every entry as `/<section>`, and this page was at `/staff`.** `menuFor` has
  drawn the admin menu from the signer's own levels since `TP-54`, one link per section, so the
  "Guides & team" row points at **`/team`** — while `TP-54` had guessed `/staff` for a page that
  did not exist yet and built the lock alert's button from it. Found by reading
  `docs/structure/structure.txt`, which has planned `portals/admin-dashboard/team/` and
  `features/team/` all along. The whole feature is renamed on both sides — the folder, the files,
  `TeamPage`, `TeamTable`, `TEAM_PATH` — and the lock alert now links to `/team`, with the reason
  written beside the constant and pinned in a spec on each side. **The HTTP routes stay `/staff`
  and `/roles`**, because a staff member and a role are the resources while `team` is the section,
  which is exactly what the plan's two controller names say.
- **A concurrency test passed a broken version, for the third time in this repository, and the
  reason was measured rather than guessed.** Six people accepting one invitation at once came back
  `FULFILLED 1` **even with the atomic `updateMany` replaced by read-then-write** — because
  `hashPassword` is argon2 and runs *in front of* the transaction, so the six callers arrive
  staggered by tens of milliseconds and the window never opens. The test is relabelled honestly and
  a **barrier test** added that holds one transaction open while a second one tries: against
  read-then-write it fails `expected [1, 1] to deeply equal [1, 0]`. Same lesson as `TP-99`,
  `TP-101` and `TP-46`: **a concurrency test that has not been watched failing is decorative.**
- **The contract generated ninety-one models for two concepts.** Each section's level was an inline
  union, so orval wrote `roleLevelsLevelsAgents`, `staffMemberLevelsTeam` and sixty more — one file
  per section per schema. Naming the two unions (`SectionLevel`, `GridLevel`) took
  `generated/admin/models` from **91 files to 31**. `D62` made the grid an object because 3.0 has no
  `propertyNames`; this is the other half of describing it well.
- **`@tourpass/shared` on the frontend has no access module**, so `import { SECTIONS }` from it
  resolved to nothing and threw `SECTIONS is not iterable` at run time with `typecheck` green. The
  menu and the grid take the sixteen names **from the generated contract** instead, which is the one
  thing both sides are guaranteed to agree on.
- And two smaller ones, both caught by guards this repository already had: React writes `selected`
  **after** `value` in static markup and `&` comes out as `&amp;`, so two assertions were wrong and
  not the pages; and ESLint's "calling setState synchronously within an effect" could not be
  satisfied by moving the call after the `await`, so all three pages were rewritten onto **router
  loaders** (`loadTeam`, `loadRoles`, `loadInvite`) with `useRevalidator`, which is what the client
  portal's `loadTrip` already does.


**`TP-75` view the activity log (2026-12-29) — the table `TP-461` filled, with a screen to read it**

`UC-S23`, the last story of `TP-10`. `GET /api/v1/admin/audit-log` and the two screens behind it:
the log filtered by staff member, action, record and date, each entry opening on who, when, from
which address, and the before and after with the masked fields marked. **2,125 api tests across
118 files, 458 integration tests across 34 files, 763 frontend tests.** The eight rulings are `D64`.

- **A table written to while it is being read cannot be paged by number**, and that is the whole of
  the design. Rows arrive at the top while somebody reads, so page 2 of an `OFFSET` reader repeats
  and skips rows — and `OFFSET 20000` reads twenty thousand rows to throw them away. The cursor is
  an opaque `(createdAt, id)` and the next page asks for rows older than it. **There is no total and
  no page count**: `count(*)` would scan the largest table in the database for every page to print a
  number that is stale before it renders. `id` breaks the tie, because `created_at` is millisecond
  precision and two rows written in one transaction share it.
- **The whole screen is a function of its address.** A plain `method="get"` form, so a view can be
  kept, sent to a colleague and gone back to with the browser's own button — which is what somebody
  tracing a change actually does — and so the spec reads the page by rendering a URL. A **cursor is
  dropped whenever a filter changes**: it is a position in one filtered list and means nothing in
  another.
- **A `date` input holds a day and no zone, and the Cairo offset is read rather than written down.**
  Egypt is `+02:00` in winter and `+03:00` since summer time came back in 2023, so a hard-coded
  offset quietly misses an hour of rows at each end for half the year — the `balanceDueOn` fault
  (`TP-36`) and the voucher test that was green for twenty-two hours a day (`TP-51`), a third time.
  `cairo-day.ts` holds both directions, because a filter read out of the address has to go back into
  it the same way or a shared link means a different window.
- **The window is inclusive at both ends**, so "the 3rd to the 3rd" is a day and not an empty answer
  that reads as nothing having happened. Watched failing: `gt`/`lt` instead of `gte`/`lte` → 1
  integration test red.
- **Only staff names are resolved, and in one second query.** `actorId` is deliberately not a
  foreign key — the log outlives the account — so Prisma has no relation and the endpoint looks them
  up itself. A customer's or an agent's name is **not** resolved: it is their own personal data and
  this screen is about what staff did (Law 151 of 2020); the id is still in the row for anybody who
  needs to follow it. A staff actor with **no** name is an account that has since been deleted, and
  the screen says so rather than rendering a blank.
- **The staff filter falls back instead of failing.** Its list comes from `GET /staff`, which needs
  `team.view` — a different permission from `settings.audit`. Refused, it offers the actors already
  on the page, because a 403 there would turn criterion 1 into a broken screen for a role that is
  entitled to read the log.
- **`audit-log`, not `audit`, on both sides and in the route**, which is `structure.txt`'s own name
  for this feature, the name of the table, and the thing itself. `modules/audit` is the module that
  owns it — the arrangement `TP-72` already uses for `/staff` and `/roles` inside the `team` section.
  The folders were renamed to it rather than the plan bent to them.
- **`/settings` is a real page now, because the menu points there.** `menuFor` builds one address per
  section, so the Settings row would otherwise have led to the catch-all — the defect `TP-72` found
  one section over. The hub lists its panels from `core/layout/settings-panels.ts`, **beside the
  menu and in neither feature**, because the hub links to each panel and each panel links back:
  either feature holding the list would make the two import each other. `sectionPath` now lives
  where `/${section}` was already decided.
- **The interceptor is still provided and applied nowhere**, and that is said on the issue again.
  Globally it would record the website's and the client dashboard's request bodies — a booking, a
  password reset — which is not *"every admin write"* but *"every request body anybody ever sent"*.
  `TP-55` is the first admin write that wants a net.
- **Measured, not assumed**, which is what `TP-152` asks for: 20,000 rows loaded, `ANALYZE`d, every
  filter explained, then deleted. The three indexes `audit.prisma` has carried since `TP-88` are
  enough — unfiltered, a date window and a cursor are all an `Index Scan Backward using
  audit_log_created_at_idx` at 0.1–0.2 ms, and a selective actor uses
  `audit_log_actor_type_actor_id_idx` and sorts what it found. Composite `(actor_id, created_at
  DESC)` and `(entity, created_at DESC)` indexes were created, measured and **dropped: the planner
  used neither**, so they would be two indexes to write on every insert and nothing to read them.
  No migration on that evidence; the case to watch is a filter matching nothing recent on a far
  larger table.
- **Watched failing, eight times.** On the backend: an exclusive window → 1 integration test red;
  the name resolution dropped → 1 red; `take: limit` instead of `limit + 1` → 1 red, the paging one;
  `@RequirePermission` removed → **2** red, and the second is the finding — the 401 went too, so the
  decorator is what demands a signed-in actor on this route at all; `decodeCursor`'s shape check
  neutered → 2 unit tests red. On the frontend: an undeclared design token → 1 red; an Arabic key
  deleted → **3** red across two specs and the catalogue guard; the masking branch removed → **4**
  red, two of them asserting the page prints no `[redacted]`; reading the day as UTC → 3 red. All
  restored, all green.
- **Seen running**, the API built and started on the host against the Docker PostgreSQL. An owner was
  created with a real encrypted secret and signed in **with 2FA** — which wrote the log's first row
  — then invited a colleague, which wrote its second. `GET /audit-log` answered both newest first
  with the name resolved, the IP and the before/after; then every filter in turn: **by staff member**
  2 rows, by a staff member who has done nothing **0**, **by action** 1, **by record** 1, **by
  today in Cairo** 2, **by yesterday** 0, and **one at a time** with a cursor that walked to the
  second row and then said `null`. A cursor that was not ours → **422 naming `cursor`**; `action=
  Cancelled the booking` → **422 naming `action`**; a staff member on the `support` role → **403**;
  signed out → **401**. Then the page was rendered **from that live response** in both languages: the
  staff filter carrying all nine colleagues with the chosen one `selected`, the action and record
  datalists built from the page, `Tue, 29 Dec 2026, 09:36` beside «الثلاثاء، ٢٩ ديسمبر ٢٠٢٦، ٠٩:٣٦ ص»,
  the address `dir="ltr"` inside the Arabic page, and the diff table reading `twoFactor` with an
  empty *before* and `false` *after*. Cleaned up afterwards: 0 audit rows, 0 outbox rows, 6 staff,
  0 invites, and the API stopped.
- Checked: **2,125 api tests (+28)** across 118 files, 64 shared, **458 integration (+15)** across
  34 files, **763 frontend (+55)** — 50 shared, 32 ui, 243 website, **438 dashboards (was 383)** —
  `depcruise` clean (**516 modules, 1,948 dependencies**), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `admin.json` went from 11 paths and 21 schemas to **12 and 23**, with `AuditRow` and
  `AuditPage` in it.
- **`TP-345`, QA on staging, stays To Do**, because there is no staging server. **`TP-10` is finished with it** — admin sign-in, staff and roles, and the log that records them.

**`TP-75` found three things, and one of them had been green for twenty-two hours a day**

- **`ApiQueriesFrom` published an operation with no parameters at all, and said nothing.** The
  contract carried `/audit-log` with `parameters: []` while the DTO had nine filters — because the
  query schema carried `.meta({ id: 'AuditFilter' })`, and a named schema comes back from
  `jsonSchema` as a **`$ref`**, so the decorator saw no `properties` and dutifully added nothing.
  Two fixes, and the second is the one that matters: the id is gone, **and `ApiQueriesFrom` now
  throws**, naming the path and the usual cause. A decorator that quietly publishes nothing is the
  `TP-439` fault — a contract that is decorative — and this is the guard for the next one. Watched:
  with the id back, the application refuses to start.
- **`TP-72`'s own barrier test was order-dependent and the full suite caught it.** *"Two overlapping
  transactions cannot both spend one invite"* asserted `[1, 0]` and the full run answered `[0, 1]`:
  **exactly one** spent it, which is the entire guarantee, but the test pinned *which* one — and
  nothing orders two transactions on a shared pool, so the one asked to hold can arrive second. It
  asserts the multiset now, with the reason written in: a read-then-write gives `[1, 1]`, which
  neither order can produce. Fixed here rather than filed, because it is one line in a file this
  session merged.
- **A contract-level rule for "a `GET` names its parameters" cannot exist**, and the attempt is
  recorded as a comment where the test would have gone: it failed twenty correct operations —
  `GET /cities`, `GET /settings` and every `POST` — because an endpoint with nothing to filter by is
  not a defect. The guard belongs in the decorator, which knows it was *given* a schema, and that is
  where it now is.


**`TP-55` create or edit a programme (2026-12-29) — the back office can write, and the first write
several people reach for at once**

`UC-S02`, the first story of `TP-11`. `GET /programmes`, `GET /programmes/types`,
`GET /programmes/:id`, `POST /programmes`, `PATCH /programmes/:id`, and the three screens behind
them: the catalogue with every status in it, a wizard that asks three questions, and an editor
whose save is refused — with nothing written — when somebody else got there first. **2,191 api
tests across 122 files, 473 integration tests across 35 files, 866 frontend tests.** The eight
rulings are `D65`.

- **A draft is created `draft` and the status is not a parameter**, which is criterion 1, and it
  was shown three ways: the website's list does not hold it, its page answers 404 and a quote for
  it answers 404 — while the admin's own list has it at the top with `liveOnSite: false`. The
  wizard asks for an English title, a web address and a kind, because `peErrors(f, full)` says in
  the prototype's own comment that *"a draft only needs its English title"* and the fuller list is
  what **publishing** asks for (`TP-60`).
- **The save is a whole form and not a patch.** A patch would mean deciding what "changed" means
  against a copy of the row read minutes ago — the same stale read the version exists to refuse —
  and a screen that edits the title would quietly delete whatever somebody had written in the
  blurb. `TP-56` and `TP-58` send the whole form too, so no two forms own one column.
- **The version is not a field, and that is the strongest form of `D7` here.** It arrives with the
  programme and goes back with the save; the browser has **no control for it at all**, not even a
  hidden one. A form refused for a missing version would have nothing to put the message beside,
  which is the worst failure a form has — so `programmeEditsSchema` is the contract's own save
  schema with `version` omitted and the page puts the number back on.
- **A conflict is refused rather than queued, and answered with a screen.**
  `updateMany({ where: { id, version } })` is one statement, so the read and the write cannot be
  separated and two saves of the same version cannot both win. The loser gets `VERSION_CONFLICT`
  carrying `sentVersion` and `currentVersion` with **nothing written** — seen running as
  `{"sentVersion": 1, "currentVersion": 2}` against a row that still held the first save's values
  — and the browser answers with a notice saying what happened, how far behind they are, and a
  reload they press **on purpose**. "Conflict, try again" would send somebody to retype an
  afternoon; a page that reloaded itself would throw it away without asking.
- **Each write records its own audit row, so `AuditInterceptor` is still not applied — and `D64`'s
  follow-up is read rather than obeyed.** It said `TP-55` is *"the first admin write, so it is
  where `AuditInterceptor` is finally applied"*. Building the write showed why not: an interceptor
  runs **outside** the handler and has only the request body, so it can record `after` and never
  `before` — and *"nothing is overwritten"* is a claim only before-and-after supports. Both
  commands call `RecordAuditCommand` **inside their own transaction** (`D53`, `D61`). Seen running:
  four rows for four writes, `programme.create` with **no before** and three `programme.update`
  carrying both sides, the first of them reading `days 1 → 5, type package → route`. The two
  refused saves wrote nothing at all.
- **The web address is ours, and is never corrected silently.** The prototype has **no slug**: its
  new id is `'new' + Date.now().toString(36)` and a save overwrites whatever is there. So `slug` is
  designed — one pattern enforced on both sides, `SLUG_TAKEN` from the unique index rather than a
  query in front of it (the insert *is* the check, as `payment_events` and `waitlist_entries`
  already are), and the wizard **proposes** one from the English title and stops the moment
  somebody edits it. A slug ends up in every link anybody has shared, so forgiving a typo into an
  address nobody chose is the one thing this must not do.
- **The kinds come from the table, and that is a route rather than a list in the browser.**
  `GET /programmes/types` answers `programme_types` by code with its translated name. Writing the
  three codes into the editor would be the same list twice — a fourth kind added to the database
  could not be offered, and its English and Arabic names would have to be written again beside the
  ones already in the row. **Ninth time** for that fault in this repository (`seatsFor`,
  `DEFAULT_CHILD_PCT`, the photo maps, `travellers-text`, `scheduleFrom`, `translatedOf`,
  `seatsLeft`, `bookLink`). It is declared **before** `GET /:id`, or the literal reaches the
  parameter route and is refused as a uuid.
- **`programmes.view` and `programmes.edit` join the one permission list**, at the levels the
  prototype's own grid gives them — owner and manager 3, planner and content 2, viewer 1, which is
  exactly `UC-S02`'s actors. Verified by seeding and reading the grants back: `programmes.edit` to
  owner, manager, planner and content; `programmes.view` to those four and viewer. 10 permissions
  and 22 role grants where there were 8 and 13. `programmes.publish` arrives with `TP-59`, because
  a permission no route can ask for is a permission nobody can test.
- **Watched failing, eleven times.** On the backend: the version dropped from the `where` → **3
  integration tests** red; `INITIAL_PROGRAMME_STATUS = 'published'` → 1 unit and **3 integration**
  red, criterion 1 among them; the nights rule neutered → **5 unit** and 1 integration red;
  `audit.run` removed from the save → 1 red, criterion 3; `@RequirePermission('programmes.edit')`
  removed → 1 red; `isUniqueViolation` forced false → 1 red; and `@Get('types')` moved **below**
  `@Get(':id')` → **2 integration** red, which is the only way to know the declaration order is
  load-bearing. On the frontend: raw numbers into Arabic prose → 1 red; the table filtered to
  `liveOnSite` → **10** red across two specs; a renamed stylesheet class → 1 red; the nested field
  path dropped from the resolver → 2 red. All eleven restored, all green.
- **Seen running**, the API built with `nest build` and started on the host against the Docker
  PostgreSQL and MinIO. An owner was created with a real encrypted secret and signed in **with
  2FA**; `GET /programmes/types` answered the three seeded kinds with their names; a draft was
  created, refused by the website three ways, listed by the admin, saved at version 1 → 2, refused
  at version 1 with both versions and nothing written, refused `SLUG_TAKEN` for `cairo4`'s address
  and `VALIDATION_FAILED` for *"A 5-day programme has 4 or 5 nights."* — both in `D51`'s one shape.
  A **viewer** read the list and the kinds (200, 200) and was refused the save (403); an anonymous
  caller got 401. Then the three screens were rendered **from those live responses** in both
  languages: the catalogue with the draft at the top reading `Draft · 5 · 4 · $1,380 · Not on the
  site` and «مسودة · ٥ · ٤ · ‏١٬٣٨٠ US$ · ليس على الموقع»; the wizard with its three questions and
  the kinds by name; the editor headed «جولة النيل · مسودة · ليس على الموقع · آخر حفظ الثلاثاء،
  ٢٩ ديسمبر ٢٠٢٦»; and the conflict notice reading «فُتِح هذا النموذج على النسخة ١ والبرنامج الآن
  على النسخة ٤. لم يُكتب أي شيء.» — no leaked key anywhere. Cleaned up afterwards: the walk-through
  programme, its cities, both staff accounts, their sessions, challenges and audit rows all
  deleted, leaving 12 programmes, 6 staff and 0 audit rows, and the API stopped.
- Checked: **2,191 api tests (+66)** across 122 files, 64 shared, **473 integration (+15)** across
  35 files, **866 frontend (+103)** — 50 shared, 32 ui, 243 website, **541 dashboards (was 438)** —
  `depcruise` clean (**530 modules, 2,017 dependencies**), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `admin.json` went from 12 paths and 23 schemas to **15 and 37**, with
  `AdminProgramme`, `AdminProgrammeListItem`, `NewProgramme`, `SaveProgramme`, `BilingualList`,
  `BilingualText`, `BilingualTextList`, `ProgrammeCategory`, `ProgrammeStatus`,
  `ProgrammeTypeOption`, `CreatedProgramme` and `SavedProgramme` in it.
- **`D34` holds, measured on the built bundles.** The admin bundle is 589 KB and carries the
  wizard and the conflict screen; the client bundle is 561 KB and the agent bundle 214 KB, and
  **neither carries `programmesController` or the wizard's own fields**.
- **`TP-361`, QA on staging, stays To Do**, because there is no staging server.

**`TP-55` found five things, and one of them means every portal ships every portal's words**

- **The message catalogue is not split per portal, so `D34` is half true — `TP-463`, created
  2026-12-29 and ranked after `TP-462`.** The code
  really is built once per portal and nothing of the admin's *code* is in the client bundle. The
  **copy** is a different matter: `platform/i18n/en.json` and `ar.json` are one pair for the whole
  app, imported statically by `i18n.ts`, so the client bundle carries *"Guides & team"*,
  *"Who changed what, and when."* and *"Somebody else saved first"* — 38.8 KB of JSON, all of it,
  in all three bundles. Measured by grepping the built files, not reasoned. It is **not a two-line
  fix**: `i18n.ts` imports both files by name and forty specs import them directly, so splitting
  them means a per-portal resource module, a per-portal catalogue guard and every spec updated.
  Raised rather than done here.
- **`zodResolver` could not report a nested field, and the programme editor is its second use.**
  Its own comment said nested fields were *"an abstraction before its second use"* — correct when
  every form in this app was flat. `title.en` is a `jsonb { en, ar }` column, so zod reports
  `path: ['title', 'en']`, and keeping only `path[0]` put the message on `title` itself, where
  react-hook-form looks for it under `errors.title.message` while the field reads
  `errors.title?.en` — so **the English title could be refused and the form would say nothing at
  all**, which is worse than saying the wrong thing. It walks the path now, and the file has its
  **first spec**: six tests, two of which go red against the old version.
- **A named schema cannot be shared between a request body and a response**, and the contract
  builder is what said so — `Two different schemas are both called Translated.` Reproduced with
  `z.toJSONSchema(..., { io: 'input' })`: an **input** schema drops `additionalProperties: false`
  while an **output** keeps it, so the two are genuinely different shapes and one id cannot carry
  both. `BilingualText` and `BilingualTextList` are the request side's own names;
  `ProgrammeCategory`, being an enum, is shared safely. Worth knowing before the next request DTO.
- **"1 days, 0 nights" cannot be fixed in this app's message files, so the table has two columns
  instead.** i18next pluralises on `count` and Arabic needs six forms to English's two — and
  `messages.spec.ts` asserts the two files hold **the same keys**, which plurals break by design.
  One sentence with two counts could not be pluralised on either, so the length is two columns
  under two headings, which needs no plural at all. Recorded rather than worked around in the copy.
- **A Git Bash heredoc mangles Arabic on the way in *and* a piped `python` mangles it on the way
  out.** `TP-459` recorded the first half; this found the second. Arabic written into a heredoc
  arrives double-encoded, **and** reading a correct response through `curl | python` decodes UTF-8
  as cp1252, so `جولة النيل` prints as `Ø¬ÙˆÙ„Ø©` and looks like a storage fault that is not there.
  Write the body from escapes (`\u062c…`) and read the response **from a file opened as UTF-8**;
  the stored code points were `0x62c 0x648 0x644 0x629 …`, which is correct, and three readings
  before that said otherwise.

**`TP-56` the days, the photographs and the policies (2026-12-29) — the first file a staff member
puts in the bucket, and the first thing in this product that reads the bytes it was sent**

`UC-S03`, the second story of `TP-11`. `PUT /programmes/:id/itinerary`, `PUT :id/policies`,
`POST :id/photos` and `PUT :id/photos`, the three tabs behind them, and **`modules/media`, the
eleventh domain module**. `TP-55` built the basics and one tab; the editor has four now.
**2,273 api tests across 125 files, 485 integration tests across 36 files, 900 frontend tests.**
The eight rulings are `D66`.

- **A day's place is a `Place` and not a city**, which the schema has said since `TP-88` —
  `programme_days.place_id` references `places` — and which is the right half of the pair: a place
  carries the opening hours, the visit length and the photograph a day wants, and a city carries
  none of them. The prototype keeps *where, when and how long* on the English day only
  (`peDayDetails`), and our columns already express that split, so the title, the text, the *why
  it is worth it* line and the things to do are per language while the place, the start and the
  length are shared.
- **A day has no number: its position is its number.** An empty card is dropped and the rest
  renumber from 1, which is `plannedDays`, and is what the prototype's own `peDayClean` does with
  its `(x) => x.t || x.b` filter. **Seen running**: three cards sent with a blank one in the
  middle saved **two** days, and "Valley of the Kings" came back as day 2 rather than day 3. A
  paragraph with **no heading** is refused rather than saved headless, and the day count is
  deliberately **not** held to `programme.days` — the editor is where somebody is still deciding
  how long the trip is, and refusing the fourth day because the basics tab still says three is a
  form arguing with itself. That check belongs to the publish gate (`TP-59`).
- **A length in days has nowhere to go here, and that is a fact about the schema rather than a
  gap.** `DayLengthUnit` is hours or minutes; the prototype's editor offers hours/days because a
  plan entry there is sometimes a **stop** — its route importer calls `peDayClean` a second time
  with `{ len: st.days, unit: 'd' }` — while a `ProgrammeDay` here *is* one day
  (`@@unique([programmeId, dayNo])`) and a stop that spans several is a `RouteStop`, which has its
  own `days` and `nights`. A fraction is kept rather than refused: `2.3` hours stored and read
  back as **138 minutes**, because `length` is an `Int` and half an hour is a value somebody
  really types.
- **The bytes come through the API, not a presigned URL.** A direct upload means the browser
  decides what lands in the bucket and nothing between it and the object store reads the first
  eight bytes. So `POST :id/photos` takes the raw body — `platform/http/request-bytes.ts`, which
  **stops one byte past the limit** so an over-long file is refused by name instead of being read
  whole — and **the declared content type is a hint while the magic bytes are the truth**. Seen
  running: a text file renamed `.jpg` and sent as `image/jpeg` answered
  **`422 not_an_image`** in `D51`'s one shape, naming `file`. No SVG, ever: an SVG is a document
  that can carry script, and this bucket is served to anybody.
- **One stored size, and `D29`'s "several sizes plus WebP" is corrected rather than quietly
  ignored.** A catalogue photograph is read by a plain `<img>` with its own `width`, `height`,
  `loading="lazy"` and `decoding="async"` (`TP-452`), so a second size is a second thing to keep
  in step with nothing reading it. What the processor does do is turn the picture the way the
  camera recorded it (`.rotate()`, from the EXIF orientation) and then **strip every other piece
  of metadata**, because a phone photograph carries where it was taken (Law 151 of 2020).
  **Measured, not asserted**: a 197,609-byte bundled photograph was stored as **63,336 bytes at
  1000 × 741**, fetched **anonymously** at `200 image/jpeg`, and its JPEG marker list went from
  `['0xe0']` to **`[]`** — not one APP or comment segment left.
- **Uploading fills the form; saving writes the row.** An upload answers a `mediaId`, a whole URL
  and the measured size, and the programme shows nothing until the gallery is saved with that id
  in it — so a planner who uploads six photographs and closes the tab has changed no programme.
  **Removing one does not delete the file**: a city tile or a place card may point at the same
  asset (`TP-452`), and `media_assets` is the library. The plan's `cleanup-orphans.job.ts` is what
  eventually sweeps an asset nothing points at, and it is not built.
- **The gallery names the index that was wrong.** Seen running: an id nobody has uploaded answered
  `422` with `path: "photos.1.mediaId", reason: "unknown_photo"`, and the same photograph twice
  answered `photos.1.mediaId / duplicate_photo`. The order **is** the list, so reordering is
  sending the same ids differently and removing one is sending the list without it.
- **`modules/media` owns `media_assets` and `catalog` owns `programme_media`.**
  `StoredImagesQuery` exists for exactly that: `SetProgrammePhotosCommand` has to know, inside its
  own transaction, which asset ids are real, and reading `media_assets` from `catalog` would have
  made two modules the owner of one table. **There is no `permissions.ts`**, and that is `D37`
  read properly: `media` is not one of the sixteen sections, so `media.upload` cannot be declared
  at all — uploading is part of editing the programme it is for, and `programmes.edit` is what the
  route asks for.
- **The policy keeps the prototype's own `freeH` and `rules` spelling**, which looks like laziness
  and is the opposite: `booking-terms.ts` has read exactly those two keys out of the `jsonb` since
  `TP-34`, and `D59`'s cancellation reads the tiers from it. A nicer name here would have left the
  editor saving a policy the refund engine cannot see — **a form that silently refunds nobody**.
  The two are alternatives and not layers (`D59`), and the screen says so in its own words above
  the field.
- **The policy's cross-field rules are the ones a schema cannot see.** Seen running: a pickup in a
  city the programme does not visit answered `pickups.0.citySlug / city_not_visited` — **and the
  first good save was refused for it**, because the draft had no cities yet, which is the rule
  working rather than a fixture mistake; two refund steps the same number of days out answered
  `rules / duplicate_tier`; a guide id nobody has answered `guideId / unknown_guide`; and a free
  window of 800 hours was stopped by the schema's own ceiling at 672 (four weeks).
- **`STORAGE_UNAVAILABLE` (503) is a new error code**, because a write cannot report `skipped`.
  Every other optional dependency in this product answers that way on `/health` and carries on;
  an upload with no bucket configured has nowhere to put the file and has to say so. CI configures
  no bucket, so the integration test asks the running application
  (`api.get(StorageClient).configured`) and asserts **either** the stored path **or** that code —
  the rule being tested in the first place, and the `TP-425` lesson about reading
  `process.env` in a spec.
- **The four tabs share one read and one version.** `GET /programmes/:id` grew `itinerary`,
  `policy` and `photos`, so opening the editor is one request and every tab is checked against the
  same number. Seen running: the same policy body sent twice answered **200 then
  `409 VERSION_CONFLICT` with `sentVersion 4, currentVersion 5`** and wrote nothing — `D65`'s
  screen, on a second route.
- **Watched failing, four times, and the fifth was absorbed.** The version dropped from the
  itinerary's `where` → 1 integration test red; the pickup-city check neutered → 1 red
  (`expected 200 to be 422`); empty day cards kept → 1 red (`expected 2 to be 1`); a file picker
  gated on nothing → 1 frontend test red; an Arabic policies key deleted → 1 red in the form's own
  spec and **2** in `messages.spec.ts`. **The absorbed one is the finding below.**
- **Seen running end to end**, the API built with `nest build` and started on the host against the
  Docker PostgreSQL and MinIO, with `/health` answering `storage: ok`. An owner was created with a
  real encrypted secret and signed in **with 2FA** (`levels` reading `programmes: 2`, which is the
  highest level that section has a permission at until `TP-59`); a draft was created; three day
  cards saved as two; two real bundled photographs uploaded, resized and stored; the gallery set
  with a caption on one of them; the basics saved to put Luxor on the programme; the policy saved;
  and then every refusal above. Throughout, the website answered **404** for the draft's slug and
  **did not list it**. The audit log held **five rows for five writes** — `programme.create` with
  no `before`, then `save-itinerary`, `set-photos`, `update` and `save-policies`, each with both
  sides and the IP — and **the four refusals and the conflict wrote none**. Then the three tabs
  were rendered **from that live answer** in both languages: itinerary **20 controls, 20 labels**,
  photos **7 and 7**, policies **32 and 32**, with no leaked translation key in either language —
  «اليوم ١» ... «انقله لأعلى», «يُقرأ لمن لا يستطيع رؤية الصورة. يُطلب قبل اختيار الملف.»,
  «المهلة المجانية ودرجات الاسترداد بديلان لا طبقتان». Cleaned up afterwards: the programme, its
  days, cities, gallery rows, both media assets, **both files removed from the bucket**, the staff
  account, its sessions, challenges and audit rows — leaving 12 programmes, 6 staff, 0 audit rows,
  15 photographs in the bucket, and the API stopped.
- Checked: **2,273 api tests (+82)** across 125 files, 64 shared, **485 integration (+12)** across
  36 files, **900 frontend (+34)** — 50 shared, 32 ui, 243 website, **575 dashboards (was 541)** —
  `depcruise` clean (**549 modules, 2,106 dependencies**), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `admin.json` went from 15 paths and 37 schemas to **18 and 52**.
- **`D34` holds for the code and not for the copy.** The admin bundle is 656 KB and carries the
  three forms; the client is 583 KB and the agent 220 KB, and neither carries `programme-tab-` or
  the programmes feature. **The message catalogue is a different matter** — the client bundle does
  carry "Day by day" and `freeHours`, because `platform/i18n/en.json` is one file for the whole
  app. That is `TP-463`, raised by `TP-55` the day before and measured again here.
- **`TP-326`, QA on staging, stays To Do**, because there is no staging server.

**`TP-56` found six things, and three of them were caught by guards this repository already had**

- **`policies.ts` declared its own `translatedPair`, which would have been the fifth copy of
  `translatedOf`.** `translated-column.spec.ts` — written by `TP-49`, which found four copies and
  two that disagreed — failed the moment the file landed. Deleted, and the shared one imported.
  **Tenth time** for this fault in this repository (`seatsFor`, `DEFAULT_CHILD_PCT`, the photo
  maps, `travellers-text`, `scheduleFrom`, `translatedOf`, `seatsLeft`, `bookLink`, the programme
  kinds), and the first time a guard caught it before a human did.
- **Two new commands wrote `fields: [` by hand**, and `field-problem-shape.spec.ts` (`TP-454`)
  refused both. Replaced with `fieldProblem(path, reason, message)`, which is the one builder.
  That guard was written as a text scan precisely because `details` is a `Record<string, unknown>`
  and nothing type-checks what goes into it; this is the second time it has earned its place.
- **`openapi.contract.spec.ts` was too narrow, and the code was right.** It asserted that a
  described request body carries a schema under `application/json` — and `POST :id/photos` takes
  `image/jpeg`, `image/png` and `image/webp`, so a correctly described body failed the check. The
  **guard** was widened to any content type with a schema, with the reason written in it, rather
  than the route being bent to the test. Worth telling apart from the two above: those were my code
  failing a correct guard, this was a correct route failing a narrow one.
- **A watched break was absorbed, and the second attempt is what proved the rule.** Removing
  `uploadProblem`'s `not_an_image` branch left the whole suite **green**, because
  `UploadImageCommand` re-reads `imageTypeOf` to narrow the type and refuses there anyway — so the
  break removed one of two readers of the same fact, not the fact. Breaking `imageTypeOf` itself
  turned the test red. **A break has to remove the thing being tested** (`TP-101`'s own finding),
  and a break that changes nothing says a rule is covered when it may not be.
- **It landed on CI red twice, and both are this project’s own recorded lessons.** The spec
  asserted **409** where `STORAGE_UNAVAILABLE` is **503** — and that branch *only runs where no
  bucket is configured*, which is CI and not this machine, so twelve green local runs could never
  have seen it. It reads `statusFor('STORAGE_UNAVAILABLE')` now rather than a number written a
  second time, and was then **run both ways**: with the four `STORAGE_*` variables blanked — which
  is CI’s state, because `readEnv` treats a blank as an absence (`TP-93`) — and with the bucket
  back, 12 passed each time. *The local run was not the run CI does*, for the fifth time
  (`TP-42`, `TP-319`, `TP-425`, `TP-458`).
- **And `contract-check` was red because the contract was regenerated before the last edit to it.**
  Correcting the three `notFound` doc strings for the 404→422 ruling changed what the document
  says, and nothing regenerates on save. **Both commands, every time a contract changes** — the
  same check and the same fault as `#62`, and as `#23`, `#24` and `#25`, where it was red and the
  pull requests were merged anyway.
- **And the integration suite leaves photographs in the development bucket.** It deletes its
  `media_assets` rows in `afterAll` and the objects stay, which is `D66` ruling 6 working as
  designed — removing a photograph does not delete the file — so two 91-byte PNGs from earlier runs
  were sitting under `catalog/programmes/`. Not a defect and not worth a row of code: it is what
  `cleanup-orphans.job.ts` is planned for. Worth knowing before reading a bucket listing as
  evidence of anything.

**`TP-57` the dates, the seats and the waitlist (2026-12-30) — the editor's fifth tab, and the
first screen where two resources meet on one page**

`UC-S04`, the third story of `TP-11`. `PUT /programmes/:id/schedule`, `GET :id/departures`,
`POST :id/departures`, `PATCH /departures/:id`, `GET /departures/:id/waitlist` and
`DELETE /departures/:id/waitlist/:entryId`, with the fifth tab behind them. A saved schedule
generates its own dates at once, a date's seats can never go under what is sold, and the queue
behind a date can be read and rung. **2,351 api tests, 500 integration tests, 934 frontend tests.**
The eight rulings are `D67`.

- **A departure carries its own version and the schedule is checked against the programme's.**
  `departures.version` has existed since `TP-88` and nothing had ever read it; `schedules` has no
  such column and gets none, because the schedule is one of five tabs that share one read of one
  programme (`D66`) and a second number on the same page is a conflict somebody could resolve on
  one tab while another stayed stale. Two planners editing two different dates must not collide,
  which one number cannot express.
- **The seat floor is read inside the saving transaction and never taken from the request.**
  Criterion 3 is a claim about a figure that only moves inside the booking transaction with the row
  locked (`TP-99`), so a booking taken while the form was open would otherwise slip under a check
  made against the number the screen was rendered with. It deliberately does **not** take
  `FOR UPDATE`: `updateMany({ where: { id, version } })` is one statement, so two planners cannot
  both win, and a lock here would make an admin form hold the row a paying customer's checkout is
  waiting for — the opposite trade from the one `TP-99` made.
- **There is no table of allowed status moves, and that is a decision rather than an omission.**
  `booking.ts` and `payment.ts` each declare one (`TP-370`); a departure does not, because `open`,
  `guaranteed` and `closed` are three things a manager says about a date and every move between
  them happens — it reaches its minimum, a guide falls ill, the guide recovers. **Closing a date
  that has bookings is allowed**: `closed` stops it being sold, and the travellers who already
  booked still travel. Seen running: nine seats sold, the count saved **down to exactly nine**, and
  the date closed with all nine still on it.
- **A save generates at once, and only ever adds.** `roll-departure-horizon` runs once a day
  (`TP-97`), so without this a planner saves a weekly schedule, looks at the list, sees nothing,
  and cannot tell that from a save that failed — `TP-97`'s own failure mode, where *"a programme
  with no dates looks exactly like one that is fully booked"*. So `GenerateDeparturesCommand` runs
  **after** the transaction commits and the save answers how many dates it made. A date that
  already exists is left standing whatever the schedule now says, because it may carry seats, a
  guide, a price or a status somebody chose; one that has fallen inside a blackout keeps its row
  and stops being offered, which is `isBookable`'s answer.
- **`blackout_periods` is replaced rather than diffed**, because a blackout has no identity a form
  can send back — two ranges over the same days are the same range.
- **Nothing on the schedule form is hidden on the strength of the mode.** `weekly` is the only mode
  that reads the weekdays and `request` generates nothing at all, but a form that cleared the rest
  would be a browser deciding what the server decides, and a planner who looked at `daily` would
  find their weekdays gone. The prototype's own dates-mode rule — *"add at least one date"* — is
  deliberately not ported: its dates live inside the schedule object and ours are rows added one at
  a time on the same screen, so refusing that save would refuse the only save that can precede
  adding one.
- **The waitlist publishes no position.** Entries are read oldest first, which is the order
  `planOffers` works down — and it **skips** a party larger than the seats left rather than
  stopping at it (`TP-78`, ported from `pxRemind`), so a party of six is not third in line behind
  two couples, it is not in that line at all. The list carries the address and the telephone
  number, which no public read does: ringing the next party is the whole point of seeing it.
- **An offer holds its seats against the public count, and removing the party gives them back at
  once.** Seen running: a date with **16 seats, none sold and `seatsLeft` 14**, because two sat
  under a live offer; removing that party answered 204 and the free seats read 16 again, with the
  entry `removed` and its token cleared. A `booked` entry is refused — those seats are a booking
  now, and cancelling one is `UC-B13` with a refund attached.
- **These routes ask for `programmes.view` and `programmes.edit`, and `availability/permissions.ts`
  cannot exist.** `structure.txt` plans it with `departures.view`, `departures.edit` and
  `waitlist.manage`, and **none of the three can be declared**: `D37`'s catalogue has sixteen
  sections, `departures` is not one of them, and `sectionOf` refuses the code at import — which is
  how `TP-461` found the same thing out about `audit.view` and `TP-56` about `media.upload`.
  Managing a programme's dates *is* editing the programme.
- **Watched failing, ten times.** `seats_below_sold` deleted → 2 integration tests red; the sold
  count taken from the request instead of the row → 2; the blackout ignored when generating → 1;
  a live offer no longer holding seats → 1; the queue read newest first → 1; the schedule route
  guarding `programmes.view` → 1; a removed entry going on holding its seats → 1; the blackout
  check removed from the hand-added date → 1; a departure status the database has dropped from the
  list → 1 unit test; a schedule mode dropped → 1 unit test. All ten restored, all green.
- Checked: **2,351 api tests (+37)** across 127 files, 64 shared, **500 integration (+15)** across
  37 files, **934 frontend (+34)** — 50 shared, 32 ui, 243 website, **609 dashboards (was 575)** —
  `depcruise` clean (**564 modules, 2,196 dependencies**), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` and all three `vite build`s passing, and both contract halves
  regenerated: `admin.json` went from 18 paths and 52 schemas to **23 and 67**.
- **`D34` holds for the code, and `TP-463` is measurable here too.** The admin bundle is 689 KB and
  carries `departuresController` 15 times; the client (590 KB) and the agent (220 KB) carry it
  **not once**. The client does carry the tab's *words* — `seatsPerDeparture` appears in it four
  times, which is the two message files being one pair for the whole app (`TP-463`, raised by
  `TP-55` and measured again by `TP-56`).
- **`TP-362`, QA on staging, stays To Do**, because there is no staging server.

**`TP-57` found five things, and the first was found by doing it rather than by testing it**

- **A date inside a blackout could be added by hand, and the row would have sold to nobody with
  nothing saying why.** Generation has skipped blackouts since `TP-97` and `AddDepartureCommand`
  never read them, so `POST /programmes/:id/departures` on the blacked-out Monday answered **201**
  against a running API. The row would sit in the planner's own list and `isBookable` would refuse
  it to every visitor for ever. Fixed in the task rather than filed: `isBlocked` is the rule and
  this is the hand-written door into it, the refusal is `date_blacked_out` so a planner knows to
  shorten the blackout, and the season window comes with it — a date outside `runsFrom`–`runsUntil`
  is blocked by the same function. Watched failing, then seen refusing on the rebuilt API.
- **The departures table printed the date as the API sends it, which puts Latin digits beside
  Arabic-Indic counts in the same row.** `formatDay` in `@tourpass/shared` is the one reader of a
  trip date on the frontend and its own comment says it *"replaced five copies of itself"*; this
  cell was the sixth place deciding how a date reads, by not deciding. Found by reading the Arabic
  render, not by a test — `2027-01-04` has no spaces, so the bidi algorithm keeps it in one piece
  and nothing looked broken. It reads `4 Jan 2027` and `٤ يناير ٢٠٢٧` now, and the spec asserts
  `formatDay('2027-01-16', 'en')` rather than the ISO string.
- **The integration suite left eleven audit rows behind, and its own header promised it would
  not.** It deleted `audit_log` by `entityId` over its programmes and departures, and a
  `waitlist-entry.remove` row's entity id is the **entry's** — neither of those — while `audit_log`
  deliberately has no foreign key to anything, so nothing cascaded them away. Four runs, eleven
  rows, all in the development database and all invisible until a walk-through counted what was
  there. It deletes by **actor** now, which is the one handle that catches everything a suite
  writes, and the proof is the only one worth having: the table was emptied, the suite run, and it
  held **0 rows** afterwards. Fifth time this repository has learnt that *a suite cleans up what it
  creates* (`TP-53`, `TP-371`, `TP-459`, `TP-54`).
- **A fetch in an effect is the pattern this app keeps having to undo.** `react-hooks/
  set-state-in-effect` refused the waitlist read, exactly as it refused three pages in `TP-72`.
  Opening a row **is** an event, so the read moved to the click — with a request counter, because a
  planner who opens one row, closes it and opens another has two answers coming and the first to
  arrive is not the one on the screen. That is the overtaken reply the booking page's quote had to
  learn to drop (`#45`).
- **Eight copies of the same Prisma error check had grown, in five modules and
  `platform/idempotency`.** Each was written by somebody looking at the error in front of them, and
  Prisma 7 reports a unique-index violation through a driver adapter rather than through
  `meta.target` — so one of them already disagreed with the others about where the index name is.
  `platform/database/prisma-errors.ts` is the one reader now, and `version-conflict.ts` moved out
  of `update-programme.command.ts` beside it on its second use, because `departures` is the second
  table with a `version` and a copy of that refusal would be two sentences for one event.
  **Eleventh time** for this fault (`seatsFor`, `DEFAULT_CHILD_PCT`, the photo maps,
  `travellers-text`, `scheduleFrom`, `translatedOf`, `seatsLeft`, `bookLink`, the programme kinds,
  `translatedPair`).

**And three smaller ones, two of them in the tools rather than the code**

- **`DepartureStatus` and `ScheduleMode` were hand-written unions with nothing holding them to the
  database.** `seat-capacity.ts` wrote the three statuses out and `departure-edit.ts` wrote them
  again; `schedule.ts` had the four modes as a bare union with no list to assert against. Both are
  one list now, each with the guard `booking.spec.ts` has carried since `TP-370` — the spec asserts
  it **equals** `Object.values(PrismaEnum)` — and dropping a member from either turned a unit test
  red.
- **`waitlist_entry` is not a legal audit entity, and the catalogue said so at the first request
  that tried it.** `AUDIT_ENTITY` allows no underscore and the action must begin with the entity,
  so `DELETE …/waitlist/:entryId` answered 422 until it was `waitlist-entry.remove` on
  `waitlist-entry`. That is `assertAuditEntry`'s own comment working as written, found the same way
  `TP-461` found `audit.view` and `TP-56` found `media.upload`: by a guard refusing a name at the
  moment it was first used.
- **A break whose replacement is empty cannot be put back by the same mechanism, and it deleted a
  rule for fifteen minutes.** The script that watches a break fail swaps one exact string for
  another and insists on exactly one match each way; the first break deleted a line, so restoring
  it asked for `''`, which matches 5,508 times in a 5,507-character file. It exited, leaving
  `seats_below_sold` **out of the source**. Comment the line out rather than delete it, and assert
  both needles are non-empty — which the script now does.

**`TP-464` the auth screens wear the prototype's own design (2026-12-30) — and the prototype had a
sign-in screen all along**

Not found by building anything. The founder opened `app.tourpass.com/sign-in` and said it does not
look like the design — and it turned out there **is** a design, which `D44` and `D54` had each
concluded there was not. **949 frontend tests** (was 934), of which 624 in `apps/dashboards`. The
six rulings are `D68`.

- **Two decisions were made against an incomplete reading, seven days apart, and both looked in
  the right places.** `D44`: *"the sign-in screen has to be designed rather than ported"*. `D54`:
  the same for the forgotten-password flow. `tp-shell.js` really does route `#/app` straight to
  the dashboard with no gate, `app-strings.js` really only has password copy for *changing* one,
  and `docs/SCREENS.md` really lists no sign-in. The design is in **`tourpass.html`**, inside the
  booking flow, as `bstep: 'login'` at `:1131` with `reset`, `resetcode` and `resetnew` beside it.
  `SCREENS.md` misses all four because **they are states of a flow rather than screens of their
  own** — which is exactly how a screen inventory loses something, and the single most useful
  sentence in this entry.
- **The copy was there too, in both languages, and `D54` re-decided it from scratch.**
  `resetPickBody` is *"Choose where we send your six-digit code."* and `resetNewBody` is *"Eight
  characters or more. You will sign in again with it."* — so the six digits and the eight
  characters `D54` reasoned its way to were already specified word for word in `tour-strings.js`.
- **The palette was checked first and is not the gap, which is why this is a small change.** The
  brand is the default look — `(s.accent || 'brand')` — and its five values, `#1C2436`,
  `#F4F6F3`, `#2A514C`, `#E3E7E9` and `#EBFA9E`, are `TP-426`'s tokens exactly; the client app's
  own PDF invoice is drawn in them. Every colour in the prototype's sign-in markup is already a
  token. *(This paragraph named `tourpass-app.html` as the file holding
  `html[data-accent="classic"]`. It is `tourpass-admin.html`'s — corrected above and in `D68` by
  `TP-465`. The conclusion is unchanged.)*
- **What differed was shape and words.** The card is padded `clamp(26px, 3.2vw, 44px)` under
  `0 14px 38px rgb(28 36 54 / 0.12)` and is **square**; ours was a flat 32px under `0 8px 26px`
  at .18 with a 20px radius. Its title is 24px at weight 800 with −0.025em; ours was a fluid
  heading. Its submit is a full-width `18px 30px` at 16px; ours was `12px 24px` at 14px. Every
  field reserves 17px for its error; ours reserved nothing.
- **`--tp-shadow-lg` is new, and adding it found that the two we had came from the purple look.**
  `--tp-shadow-sm` and `--tp-shadow-md` are `rgb(67 89 113 / …)`, which belongs to the purple and
  not to the brand; everything the brand draws shadows with `#1C2436`. The new token is the first
  one from the right source, and its comment says so. *(`TP-465` then counted it: the colour is in
  the prototype **three times** — twice in `tourpass-app.html`'s `:root` and once in the admin's
  `classic` block — and our two tokens are character for character that pair. See `D69`.)*
- **A field reserves its error space now, in `Field`, for every form in the app** — the one change
  here that is not scoped to four pages, because **all four parts of the prototype do it**: the
  website 22 times, the admin 52, the client app 18, the booking flow 14. A form that grows as the
  first message appears moves the button out from under the finger about to press it. It is also
  the better live region: a `role="alert"` already in the page when its text arrives is announced
  reliably, where one that appears with its text may not be.
- **The roomier field scale is applied inside the auth card only**, by element selector. The
  prototype has **two** field scales and they are far apart — the website's label is 14px over an
  input padded `15px 16px` at 16px, the admin's is 12.5px over `10px 12px` — and `Field` is shared
  by both, so no single value is faithful to the website without making every admin form taller.
- **Two prototype sentences are deliberately not ported**, and a test pins that they are not:
  `signInBody` names the mobile number as the account and `resetPickBody` offers a choice of
  destination. `POST /auth/sign-in` takes an email alone and we send to one address, so copying
  either would put a false sentence on a live page. The backend half — signing in with a phone —
  is written on the issue as out of scope and is its own decision.
- **The guard reads the prototype, not our own output.** `auth-card.spec.ts` asserts the
  measurements against `design/tourpass.html` and the five ported strings against
  `tour-strings.js`, in both languages — the device `photos.spec.mts` and
  `schedule-defaults.spec.ts` already use, because none of `design/` can be imported. A rendering
  test asserting the card is 27rem wide would prove only that somebody typed 27rem twice.
- **Watched failing, five times.** The card padding reverted → 1 red; a `--tp-radius` put back on
  the card → 1 red; the 17px removed from `Field` → 1 red; a ported sentence changed back to ours
  → 1 red; and **`design/tourpass.html`'s own shadow changed** → 1 red, which is the only way to
  know the guard reads the prototype rather than a copy of it. All five restored, `design/` clean
  by `git status`.
- **Seen running** on the Docker stack: the dev server serves `max-width: 27rem`,
  `padding: clamp(26px, 3.2vw, 44px)`, `box-shadow: var(--tp-shadow-lg)`, `font-size: 24px`,
  `padding: 15px 16px`, `padding: 18px 30px` and `border-radius: 0`; `@tourpass/ui`'s field serves
  `min-height: 17px`; the token resolves to `0 14px 38px rgb(28 36 54 / 0.12)`; and the catalogue
  answers *"Sign in to your trips."* and *"Reset your password."*.
- Checked: **949 frontend tests** (50 shared, 32 ui, 243 website, **624 dashboards**), `typecheck`
  5/5, `lint` and `format:check` clean, `next build` and all three `vite build`s passing. The
  backend is untouched and no contract changed.
- **`docs/SCREENS.md` is where these four steps belong and they are not in it.** It is one of the
  files that come from the artifact and is byte-identical to it, so writing them in by hand would
  make the next comparison report a difference that is ours. They are in `D68` and in *How to read
  the prototype* above instead. Putting them where they belong means editing the **artifact's**
  copy, which is the founder's page.

**`TP-464` also carries the fix for a defect that made both dashboards unusable in a browser**

Found the same day, by opening the page: `app.tourpass.com` answered
`Unexpected token '<', "<!doctype "... is not valid JSON` and nothing else, and so did the admin.

- **`createBrowserRouter` ends with `.initialize()`** — read in `react-router@8.5.5`'s own
  `dist/development/lib/dom/lib.js:66` — so the initial location's loaders run **the moment the
  router is created**, not when `<RouterProvider>` mounts. Both `router.tsx` files called it at
  module scope and both `main.tsx` files imported them **above** `configureApi`, and ES imports
  are evaluated first. So the session guard ran with `apiOrigin` still `''`, which `http.ts`
  documents as meaning same-origin: the dashboard asked **itself** for `/auth/me`, Vite answered
  its `index.html` with a 200, and `response.json()` threw.
- **Confirmed rather than reasoned**: `curl http://127.0.0.1:5173/api/v1/client/auth/me` returns
  `200 text/html` and `<!doctype html>`, and there is no relative `fetch(` anywhere in the app.
- **Broken since `TP-272` for the client and `TP-54` for the admin, and nothing caught it**, because
  every page here is tested with `renderToStaticMarkup`, which never goes near a router, and the
  walk-throughs asked the API with `curl` and the dev server for its modules. **Only opening the
  page in a browser shows it** — which is what the founder did.
- The router is a **factory** now, called from `main.tsx` after `configureApi` and `startI18n`, and
  `router-start.spec.ts` reads both entry points as text and fails if the order changes: an editor
  that sorts imports is enough to undo it, and this file records that happening three times
  already. Watched failing both ways.
- **Proved end to end by the founder's own browser**: the API's log had never recorded a request
  from it, and 35 seconds after the container restart it answered
  `GET /api/v1/client/auth/me UNAUTHENTICATED` — the first time that page has ever reached the API.

**`TP-464` is on `main` (PR #99, merged 2026-12-30) and the issue is Done**, with a verification
comment naming each measurement, the two sentences deliberately not ported, the router defect and
what `docs/SCREENS.md` still cannot be made to say. It has no sub-tasks: it is a task, raised out
of what the founder saw on the page rather than out of the backlog.

**`TP-465` the website's own corners and shadows (2026-12-30) — the design system was measured
from the back office**

`TP-464` found it and deliberately did not act on it. The nine cards of the website wore a corner
the website prototype never draws, and the two shadow tokens were the purple look's. **961 frontend
tests** (was 949), 255 of them in the website, which had 243. The eight rulings are `D69`.

- **`border-radius: 20px` appears nought times in `design/tourpass.html` and nought in
  `tourpass-booking.html`**, against **51** in `tourpass-app.html` and **383** in
  `tourpass-admin.html`. `TP-426`'s own comment counted the whole of `design/` — *"8px is used 740
  times, 20px 438, 10px 307"* — and **the whole of `design/` is mostly the back office**. The
  website's own radii are 3, 6, 10, 11 and 12px and 50%, and **61 of its 63 shadowed surfaces carry
  no radius at all**; the other two are circles. So an elevated surface on this site is a square
  one, and all nine declarations are gone.
- **The two shadow tokens were character for character `tourpass-app.html:31`'s own `--shadow` and
  `--shadow-lg`** — `0 2px 8px rgba(67,89,113,.10)` and `0 8px 26px rgba(67,89,113,.18)`, geometry,
  colour and opacity, with the identical pair in the admin's `classic` block. The website prototype
  shadows with the brand's ink in all 63 of its surfaces and the booking flow in 15 of its 16. So
  the cards were lit from the wrong half of the prototype, **at nearly twice the darkness and a
  third of the spread**.
- **No website/dashboard split, because no dashboard reads a shadow token.** Measured before
  deciding: each of the three is read in exactly one stylesheet, and all three are a website
  surface or the auth card, which wears the website's frame by `D68`. A parallel `--tp-site-*`
  family would have been five tokens where three do and a question to answer at every call site —
  *no abstraction before its second use*. **`--tp-radius-lg` is genuinely the dashboards'** and
  seven of their stylesheets read it, so it keeps its value and gains a comment saying whose corner
  it is.
- **The scale is the prototype's three levels, counted**: `0 10px 30px / .09` on 17 surfaces,
  `0 14px 38px / .12` on 15, `0 18px 44px / .13` on 5. `TP-464` added the middle one as
  `--tp-shadow-lg`, being the largest we had; counting made it the middle, so **the auth card now
  reads `--tp-shadow-md` and the value it renders has not changed** — `#1c24361f` in the built
  bundle before and after.
- **A card on the dark band gets its own shadow.** `--tp-shadow-on-dark`,
  `0 14px 36px rgb(11 26 22 / 0.28)` — a different hue at three times the opacity, because the
  surface under it is `#1C2436` and the ink shadow would not show at all. The prototype draws
  exactly one surface with it, the pillar card that `TP-455` had to invent from scratch.
- **An elevation is added only where the prototype draws one.** Twenty of the website's surfaces
  are written as its card — a `--tp-surface` background with a `1px solid` hairline — and nine of
  those are inputs and controls, which it shadows not at all. So four cards take the resting level,
  the two dark panels take none, and `.empty` and `.failed` stay flat.
- **The booking flow's small radii stay, and that is measured rather than skipped.** Its controls
  use 8px and 10px and `tourpass-booking.html`'s own are 8, 9 × 2, 10 and 14px — every one of them
  on an `inset 0 0 0 1px` bordered control, never on a shadowed card.
- **Watched failing four times.** The 20px corner put back on a programme card → 1 red; the client
  app's shadow put back in the scale → **2** red; the dark-band shadow changed → 1 red; and
  **`design/tourpass.html`'s own shadow changed** → 1 red, which is the only way to know the guard
  reads the prototype rather than a copy of it. All four restored, `design/` clean by `git status`.
- **Seen running** on the Docker stack. The live stylesheet declares
  `--tp-shadow-sm: 0 10px 30px #1c243617`, `--tp-shadow-md: … #1c24361f`,
  `--tp-shadow-lg: 0 18px 44px #1c243621` and `--tp-shadow-on-dark: 0 14px 36px #0b1a1647` — the
  measured opacities exactly — and **six rules read an elevation, every one of them square**:
  `programme-card .card`, `programme-filters .bar`, `programme-page .card`, `deals .deal` and
  `trust .bar` on the resting level, and `text-sections .pillar` on the dark-band one. `67 89 113`
  and `border-radius:20px` appear **nowhere** in what the site serves.
- **The dashboards render exactly what they rendered.** The client bundle is 604 KB and the admin
  708 KB, each reading one shadow token — `--tp-shadow-md`, the auth card's, at the same value —
  and the agent bundle reads none.
- Checked: **961 frontend tests** (50 shared, 32 ui, **255 website**, 624 dashboards), `typecheck`
  5/5, `lint` and `format:check` clean, `next build` and all three `vite build`s passing. The
  backend is untouched and no contract changed.

**`TP-465` corrected two claims `TP-464` made the day before, and both were mine**

- **`html[data-accent="classic"]` is `tourpass-admin.html`'s, not `tourpass-app.html`'s.**
  `data-accent` does not appear in the client app at all: the admin's `:root` is the brand
  (`--brand: #2a514c`) and `classic` is the purple, chosen as `(s.accent || 'brand')`, while the
  client app has no switch and its own `:root` *is* `--brand: #696cff`. The conclusion is unchanged
  and firmer — the app's own PDF invoice is drawn in the brand, so the purple is the look of the
  admin template it was built on — but the mechanism was attributed to the wrong file.
- **`rgb(67 89 113)` does not appear "only under `data-accent=\"classic\"`".** It appears **three
  times in the whole prototype**: twice in the client app's `:root` and once in the admin's
  `classic` block. Counting it is what showed our two tokens are that pair character for character,
  which is the precise form of the finding.
- Both corrected **inside `D68`** with a dated note rather than in a new entry, the `D31 §2`
  precedent: a reader of `D68` has to see it.
- And one about the tools: **`turbo run typecheck lint` runs neither, because there is no `lint`
  task** — turbo aborts with *"Could not find task `lint` in project"* and reports nothing, which
  reads exactly like a clean run. Two real type errors sat behind it until `next build` found them.
  `pnpm lint` is `eslint .` from `frontend/`, not a turbo task. **Run the command CI runs**, for the
  sixth time in this file.
- And one about `design/`: **a Python rewrite turns its CRLF into LF even when the content is put
  back**, so `git checkout -- design/` after watching a guard fail against the prototype.

**`TP-465` is on `main` (PR #100, merged 2026-12-30) and the issue is Done**, with a verification
comment carrying every count taken from `design/` as text and the two corrections it made to
`TP-464`'s claims. Its pull request's base was `main`, not the `TP-464` branch it sits on top of.

**`TP-38` the written pages (2026-12-30) — four of the prototype's ten pages existed, and the
other six had their words sitting in the design with nothing reading them**

`UC-W06`. About, Guides, Careers, the Journal, the FAQ and Contact, each at its own address in
both languages, **with every word a row in `cms_texts` rather than a string in the bundle**.
`modules/cms` is the **twelfth domain module**. **2,437 api tests across 129 files, 507
integration tests across 38 files, 994 frontend tests.** The eight rulings are `D70`.

- **The copy is rows because criterion 2 says so, not because it is tidier.** *"Given staff
  publish a text change in the admin, then the website shows it without a deploy"* — and
  `messages/en.json` is compiled into the bundle, so it cannot meet that at any price. The
  integration test is the only place that claim can be made: it changes a `cms_texts` row and
  asks again, against an application nobody restarts. What the catalogue keeps is the page's own
  furniture — the `aria-label` on each block and the title in the tab, which is interface.
- **The words are the prototype's own, read out of `design/tour-strings.js` and owned here
  afterwards** — 66 keys, 132 rows, the way `photos.mts` owns the photo maps. `tour-strings.js`
  is a browser module and cannot be imported, and the admin will edit the rows rather than the
  file, so `content-copy.spec.mts` reads the prototype **as text** and fails when one of these
  strings is no longer in it. Seventy tests, one per string plus the shape checks.
- **The blocks are the prototype's own names**, from `design/site-layout.js`'s `PAGES`:
  `intro, story, values`, `intro, list`, `intro, perks`, `intro, posts`. `list` is its name for
  **two different lists** — the guides on one page and the questions on another — so which is
  drawn comes from what the texts hold, and each answers `null` for the one it is not.
- **Three of its blocks are deliberately not built, and each is a fact rather than a shortcut.**
  `photo`, on About and Careers: **`MediaAsset` reaches a programme, a city, a place, a document,
  an invoice and a post — and no page**, so there is no column to hang one on, the same shape of
  gap `TP-440` found for cities and places. `roles`, on Careers: `tour-strings.js` carries **no
  copy for them at all**. `form`, on Contact: that is `UC-W08` (`TP-40`). A section the API sends
  and nothing draws is a gap with nothing saying why, so `sectionsOf` filters a stored list down
  to what can be drawn — and three unit tests assert exactly that.
- **Six routes, one component.** The pages differ only in which blocks they hold and the API is
  what says so, so `structure.txt`'s seven page components would have been seven places to add
  the eighth page to. Six route files rather than one `[page]` catch-all, so the route table goes
  on naming the site's pages and `next build` goes on listing them.
- **A draft is a 404 and an unknown slug is a 422.** Whether a page exists is not something to
  tell a visitor before it is published, so `getJsonOrNull` folds **only** 404 into "not there" —
  a 422, a 500 or a refused connection still throws, because a page that quietly 404s on them
  hides an outage behind a missing-page screen. A slug the product does not have is a malformed
  request naming `slug` in `D51`'s one shape, and the contract then lists the ten, which a free
  string could not.
- **The four legal pages are seeded as drafts with no words in them**, which is criterion 3 as
  far as it can honestly go: a privacy policy is not something to write from a design file. The
  rows exist, the pages 404, and **nothing links them** — the footer's rule since `TP-440` is
  that it lists only pages that exist, and `content-links.spec.tsx` is that rule asserted rather
  than left in a comment. They appear the day somebody publishes them, with no deploy.
- **The header's "Pages" menu is a `<details>`.** Its own comment has said since `TP-440` that a
  flat list *"becomes a menu when there are enough pages to need one"*; with nine links it is
  one, and the element the platform already has opens with no JavaScript, is reachable by
  keyboard and closes on Escape by itself. It does not close on a click elsewhere, which is the
  one thing a scripted menu would add and the only reason to write one. The FAQ's answers are
  `<details>` for the same reason.
- **Every card is square and lit with `--tp-shadow-sm`**, which is `D69` from the day before:
  61 of the website prototype's 63 shadowed surfaces carry no radius and all of them shadow with
  the brand's ink.
- **Watched failing, nine times.** On the backend: a draft served like a published page → 1
  integration test red; the surface filter dropped → 1; Arabic no longer falling back to the
  English → 1; the sections passed through unfiltered → 1 integration and 4 unit tests. On the
  frontend: the English read on an Arabic page → 1; a draft rendered instead of answering
  `notFound` → 1; a numbered list skipping a gap instead of stopping → 1; the footer no longer
  linking the pages → 2; a legal page linked although nobody published it → 2. All nine
  restored, all green.
- **Seen running** on the Docker stack, the website on `:3000` against the real API on `:4000`.
  `pnpm db:seed` reports **"Content pages: 6 published with 132 texts, 4 drafts with none"**. The
  API answers all six — about 12 texts `intro,story,values`; guides 18 `intro,list`; careers 11
  `intro,perks`; journal 8 `intro,posts`; faq 14 `intro,list`; contact 3 `intro` — the four legal
  pages **404**, and `styleguide` **422** naming `slug` and listing the ten. Then every route in
  both languages: nine pages, eighteen renders, all 200, with **About** reading *"Built by the
  people who run the trips."* and «أسّسها من ينفذون الرحلات بأنفسهم.» over three value cards,
  **Guides** eight people, **Careers** four perks, **Journal** six headlines, **FAQ** six
  `<details>`, and **no leaked translation key in any of the eighteen**. Each page is linked
  exactly twice — the header's menu and the footer — the four legal addresses appear **nowhere**,
  `<html lang="ar" dir="rtl">`, and the Arabic body carries **no Latin digit at all** (the one a
  first count found was inside a CSS-module class name).
- Checked: **2,437 api tests (+86)** across 129 files, 64 shared, **507 integration (+7)** across
  38 files, **994 frontend (+33)** — 50 shared, 32 ui, **288 website (was 255)**, 624 dashboards —
  `depcruise` clean (**574 modules, 2,227 dependencies**), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` with **13 routes where it had 7** and all three `vite build`s
  passing, and both contract halves regenerated: `website.json` went from 15 paths and 32 models
  to **16 and 33**, with `GET /pages/{slug}` and `ContentPage` in it.

**`TP-38` found three things, and the first was a shape the frontend and the API disagreed about**

- **The API stripped the page's slug from every key and the website looked for it, and the
  frontend's own spec passed anyway.** `GetPageQuery` answered `texts: { title, storyP1 }` while
  `content-page.tsx` read `texts['about.storyP1']` — so every page would have rendered a kicker
  and a title and **nothing else**, in both languages. The frontend spec was green throughout,
  because its fixture used the prefixed form: **a test double that lies**, for the fifth time in
  this repository (`SessionMiddleware`'s request double, the Prisma error shape, `addon-quote`'s
  own unit test, `TP-425`'s expiry fixture). The integration test named with the key is what
  found it, which is the whole argument for writing one. The key is now the row's own
  (`<slug>.<what>`), because the alternative gives one text two names — the admin editor shows
  `about.storyP1` and the page would have said `storyP1`.
- **My own fixture carried state between tests, and the failure printed two objects that look
  identical.** `publish()` upserted, so the Arabic row the first test wrote survived into the
  fallback test, which publishes an English text and **no** Arabic — and the assertion read
  `expected { en: 'Only English …' } to deeply equal { en: 'Only English …' }`. It clears the
  page's rows first now, so publishing means the whole page.
- **A spec that renders the site header is green where CI runs and red on a developer's machine,
  unless the settings read is stubbed.** `SiteHeader` fetches the enabled currencies and
  `apiBase()` falls back to `localhost:4000`: with the API up the fetch *succeeds* and
  `currencyToShow` then calls `cookies()`, which throws outside a request scope; in CI nothing is
  listening, the header's own `.catch` leaves the switch undrawn, and it passes. **This
  repository's recurring fault in the mirror** — *the local run was not the run CI does*, the
  other way round — and either way the result says more about what was listening than about the
  header.
- And two smaller ones. **`ContentSurface` has four members and none of them is `admin`** —
  `website`, `booking`, `payment` and `app` are the four front-ends that carry copy, because the
  admin is where copy is *edited* rather than a place it is published to; an integration test
  written against an `admin` surface is refused by Prisma. And **the structure plan writes a
  `.mts` spec on its own line** rather than with `+spec`, which `photos.spec.mts` already showed:
  `+spec` on `content-copy.mts` made `render.mjs` report a duplicate path.

**`TP-38` is on `main` (PR #101, merged 2026-12-30) and the issue is Done**, with a verification
comment naming each criterion and each finding. Its four build sub-tasks — `TP-115`, `TP-164`,
`TP-213` and `TP-262` — are Done; `TP-310`, QA on staging, stays To Do, because there is no
staging server. **`TP-13` is not finished**: it holds four stories and `TP-40` (`UC-W08`),
`TP-73` (`UC-S21`) and `TP-74` (`UC-S22`) are still open in it — read from Jira, not inferred.

**All three pull requests had `main` as their base** although the branches were stacked — `#99`
under `#100` under `#101` — and merging them bottom-up cost **no code conflict at all**, only this
file and the generated `BUILT.md`, which every entry appends to in the same place. Every commit of
all three was then checked reachable from `main` with `git merge-base --is-ancestor`, which is the
only cheap way to know a stack has not stranded one of its own halves.

**`TP-40` contact the team (2026-12-30) — the form Contact's `form` block was waiting for, and
the first thing on this website that the browser sends**

`UC-W08`. `POST /api/v1/website/contact`, the two columns behind it, and **`modules/messaging`,
the twelfth domain module**. `TP-38` published Contact's words two days ago with nothing under
them. **2,478 api tests across 132 files, 64 shared, 520 integration tests across 39 files, 1,022
frontend tests.** The eight rulings are `D71`.

- **The prototype's own store had nothing to port, and that is why this needed a decision first.**
  `design/tp-store.js:3049`'s `contact(o)` finds or creates a **customer** and pushes a **thread**
  with one message onto them — a table this product has no version of, and an inbox (`UC-G05`)
  that `USE-CASES.md` puts Post-MVP. So the founder chose: **one `enquiries` table**, which is both
  the record and what the rate limit counts. A second table beside it would be two places recording
  one fact, and a counter in this process is right with one instance and silently wrong with two
  (`D19`).
- **Where enquiries are delivered is a settings row, and with nothing configured the endpoint
  refuses.** `contact.enquiryTo` falls back to `contact.email`, so a business whose reservations
  desk is not its public inbox needs no deploy. `UPSTREAM_FAILED` (502) when both are empty is the
  ruling with something behind it: storing a question nobody will ever read is **the one failure a
  contact page must not have, and the one that looks like success from every side** — the visitor
  sees the confirmation, the row is there, and the team never hears. Seen running: with
  `contact.email` emptied the request answered 502 and **no enquiry row was written**.
- **The recipient is read from settings and never from the request.** A public form whose `to` came
  from its own body is a way of sending our mail to anybody, under our domain.
- **A select for the trip, prefilled from `?programme=<slug>`, and an unknown slug refused by
  name.** Dropping it silently would send the team a question about a trip with no trip on it;
  `422` naming `programme` lets a visitor clear one field and keep their words. Seen running:
  `/contact?programme=luxaswan5` renders that option `selected` in both languages, and the
  **language switch carries the parameter across** (`TP-460`'s fix, two days later, proved from the
  other end).
- **No acknowledgement email to the visitor** — the screen is the confirmation. An auto-reply is a
  second thing to translate, a second spam-filter liability, and mail sent to an address somebody
  mistyped. The **team's** email carries the question, the language it was written in and a
  `mailto:` back, which is the only action there is.
- **The row and its email commit together** (`D36`), and nothing is sent inside the transaction:
  `dispatch-outbox` does that a minute later, so an unreachable mail provider cannot make the form
  look broken to the person using it.
- **Three per address per quarter of an hour, measured from the oldest message still inside the
  window.** Not the newest, which would tell somebody to wait fifteen minutes when they have sixty
  seconds left. The address is normalised through `modules/customers`' own rule, so
  `SAM.Walkthrough@Example.com` and `sam.walkthrough@example.com` are one sender — **seen running**:
  the fourth message was refused `429` with `Retry-After: 900`, and a second spelling of the same
  address was refused too.
- **`enquiry_received` is the tenth template and the first written for the team rather than a
  customer.** `audience="staff"` (`TP-54`'s footer fix), the facts as rows, the question quoted, and
  **"Written in: Arabic"** so whoever replies knows which language to reply in.
- **Watched failing, twelve times, and two more were absorbed.** On the backend: the per-address
  count never fired → 1 integration test red; an unknown programme dropped instead of refused → 1;
  a message accepted with nowhere to deliver → 1; the delivery address published in `GET /settings`
  → 1; the window read from the newest message → 1. On the frontend: the email field losing
  `dir="ltr"` → 1; a label losing the control it names → 2; the form forgetting the programme they
  came from → 1; a way with nothing in it drawn anyway → 1; an elevation nobody declared → 1; a
  class the stylesheet has not got → 1; an Arabic key deleted → **2 files** red, the catalogue guard
  and `api.spec.ts`. And the allowlist guard: the website dropped from `compose.dev.yml` → 1. All
  restored, all green.
- **Seen running end to end**, the API built with `nest build` and started on the host against the
  Docker PostgreSQL, Mailpit and MinIO, with the worker rebuilt in its container so it carried the
  new template. `GET /settings` published the four ways to reach the team and **not** `enquiryTo`.
  An Arabic enquiry about `luxaswan5` was stored with its name's code points read back as
  `1606 1575 1583 1610 1577` (نادية) and its address normalised from `Nadia.Walkthrough@Example.COM`;
  the dispatcher's own cron sent it within the minute and Mailpit held **"A new website enquiry —
  نادية فاروق"** to `help@tourpass.eg`, `lang="en" dir="ltr"`, reading *From*, *Email*, *About:
  Luxor and Aswan, airport to airport*, *Written in: Arabic*, the Arabic question, a **Reply to
  them** button pointing at `mailto:nadia.walkthrough@example.com`, and the footer **"you work on
  this account."** Then six refusals, each naming its field in `D51`'s one shape and writing
  nothing. Then both pages rendered from that live API in both languages: `<html lang="ar"
  dir="rtl">`, **four controls and four labels**, four reserved message slots, thirteen options
  sorted in each language's own alphabet, `mailto:`/`tel:`/`wa.me` all built from the settings, and
  **no leaked translation key and no Latin digit in the Arabic prose**. Cleaned up afterwards: 0
  enquiries, 0 outbox rows, Mailpit emptied, the four contact settings left as the seed writes them.
- Checked: **2,478 api tests (+127)** across 132 files, 64 shared, **520 integration (+20)** across
  39 files, **1,022 frontend (+28)** — 50 shared, 32 ui, **316 website (was 288)**, 624 dashboards —
  `depcruise` clean (**587 modules, 2,276 dependencies**), `typecheck` 5/5 both sides, `lint` and
  `format:check` clean, `next build` with 13 routes and all three `vite build`s passing, and both
  contract halves regenerated: `website.json` went from 16 paths and 33 models to **17 and 35**,
  with `POST /contact`, `SentEnquiry` and `PublicContact` in it.

**`TP-40` found that the website has never been a browser origin, and nothing could have told us**

- **`ALLOWED_ORIGINS` listed the three dashboards and not the website, and the preflight this form
  sends answered `204` with no `Access-Control-Allow-Origin` at all.** A browser refuses that
  answer; `curl` does not care, and neither does any test. So the contact form would have failed
  **in a browser alone**, with the page saying "that did not go through" and every check green —
  the `TP-464` class of defect, found the same way: by sending what the browser sends.
  `compose.prod.yml` said so in its own words — *"That is also why the website is not in
  ALLOWED_ORIGINS: it is not a browser origin"* — which was **true for a month** and is false as of
  this task, because its pages render on the server and its contact form does not.
  **Proved both ways** on the running API: with the origin named, `Access-Control-Allow-Origin:
  http://localhost:3210`; from `https://not-us.example`, no such header.
- **It posts straight to the API rather than through a route handler of the website's own**, and
  that is the deciding argument rather than a convenience: a hop would make every enquiry arrive
  from the website server, so `IpRateLimitGuard` would treat the whole world as one address and
  `enquiries.ip` would record Next.js — the same fault `TP-85` found when `req.ip` was Caddy's.
- **`allowed-origins.spec.ts` is the guard**, a text reader over `compose.dev.yml`,
  `compose.prod.yml` and `backend/.env.example` in the family of `photos.spec.mts` and
  `env-list.spec.ts`. The rule lives in two YAML files and an example file, where no type and no
  test of the application can see it.

**And four smaller things, three of them in work this task touched**

- **A break that is not a break, for the third time in this repository.** Destructuring `enquiryTo`
  in the settings controller without publishing it left the whole suite green — the break removed
  nothing. Publishing it turned 1 integration test red. `TP-56` and `TP-461` each recorded the same
  shape, and the lesson is unchanged: **a break has to remove the thing being tested**, and one
  that changes nothing says a rule is covered when it may not be.
- **And the second absorbed break found a test that could not tell two readings apart.** Reversing
  the window's `orderBy` left the unit suite green, correctly — the ordering is in the command, not
  the domain — but the *integration* test could not see it either, because three messages sent in
  the same second make the oldest and the newest the same instant. A test that back-dates them to
  14, 8 and 1 minutes ago was added, and the break then turned it red. The same clamp-hides-a-bug
  shape as `TP-46`'s voucher release.
- **A break script that does not restore on failure deletes a rule.** Three frontend breaks were
  applied and left in place when the script crashed printing vitest's own box-drawing characters
  through a cp1252 console. `TP-57` recorded the first half of this lesson (never an empty
  replacement); the other half is a `finally`.
- **All three guards in `platform/config/` were absent from the plan**, and mine would have been
  the fourth. `env.schema.ts` gains its `+spec`, and `env-list.spec.ts` and
  `allowed-origins.spec.ts` get lines of their own, because each reads a *different* file — the
  arrangement `translated-column.spec.ts` already has one folder down. Same class as `TP-53`'s
  eleven missing integration tests and `TP-57`'s two renames: a plan that does not describe what
  exists is read for *what has no test* and answers wrongly.
- **One orphaned outbox row with no recipient, from a mid-development version of the command.**
  `outbox_messages.subject_id` has no foreign key (`TP-459`), so deleting the enquiry left the
  message behind, and it carried `to_email: ''` — the exact state ruling 2's guard exists to make
  impossible. Confirmed it is litter and not a defect the way this file asks: the outbox was
  emptied, the suite run, and it left **nothing**.

**`TP-58` set prices, seasons and deals (2026-12-31) — the editor's sixth tab, and the first
figure in this product that a programme can decline to have an opinion about**

`UC-S05`, the fourth story of `TP-11`. `GET /programmes/:id/pricing`, `POST :id/pricing/preview`,
`PUT :id/pricing`, and the tab behind them: what a child pays, a room to yourself, seasons, group
discounts, a private vehicle, the deal, and how the trip is paid for. `pricing_rules` and `deals`
have existed since `TP-88` and **only the seed had ever written to either**. **2,541 api tests
across 135 files, 540 integration tests across 40 files, 1,037 frontend tests.** The four rulings
are `D72`.

- **A payment term left empty is the company's, and the three columns had to stop being `NOT
  NULL` for that to be sayable at all.** They carried defaults of 20, 14 and 3, so every programme
  held its own copy of a figure the business sets once and there was nothing to override. The
  prototype does not work that way and says so in one line: `pxPricing` resolves the deposit as
  `pxNum(r.depositPct, st.depositPct > 0 ? st.depositPct : 20)` — **the programme's, then the
  company's setting, then 20** (`design/tp-store.js:2921`) — and its own admin form shows the site
  figure as a **placeholder** (`pxDepositPh`, `tourpass-admin.html:17371`). `seed-db.json` carries
  `depositPct: 20` and `balanceDays: 14`, which also **confirms `D43` ruling 2 from a second
  direction**: the prototype's `pxPricing` default of `balanceDays: 2` disagrees with the
  prototype's own settings, and the settings win.
- **`??`, never `||`, so 0 is a figure and null is an absence.** A programme really can ask for no
  deposit, and `paymentTermsOf` is the one place that decides. `modules/settings` owns it rather
  than `modules/pricing`, because settings imports nothing and anything that has to read a term
  can import it — `catalog`, `pricing` and `booking` all now do.
- **The screen is the only thing that can show the difference, and that is why it is a
  placeholder.** Each term renders **empty, with the company's figure greyed behind it**. A form
  printing 20 as a *value* turns the default into an override the next person cannot undo: they
  would have to know to clear it, and nothing on the screen would say so. Measured on the rendered
  markup in both languages — `placeholder="20"` / `placeholder="٢٠"` with **no `value` attribute
  at all**.
- **The preview prices rules the database does not hold, and the server does it.** `rulesFrom` →
  `pricingRulesOf` → `quote` → `amountsDue`, the same chain a real quote runs. A browser working
  out what a 25 % season does to a $690 trip is the one thing the frontend may never do: the
  engine rounds at every step, the child rule changes the head count as well as the price, the
  tier is skipped for a vehicle on purpose, and the single room is added after every discount.
  It is a `POST` because the form is a body, and `@HttpCode(200)` because nothing is created.
- **The rules are replaced, not diffed**, because a season has no identity to diff against: the
  prototype's own season is `{ from, to, pct }` (`:17355`, `tp-store.js:2927`) and `pricing_rules`
  has no column for anything else, so two seasons over the same dates **are** the same season.
  What that costs is written down — the row ids change on every save, so nothing may reference a
  pricing rule by id, and nothing does.
- **The deal is upserted and never replaced**, because `deals.seats_sold` counts real bookings.
  Deleting and rewriting the row resets it to 0, so "8 seats at 15 % off" would hand out eight
  more every time somebody pressed Save. Switching a deal off sets `active = false`; an empty form
  on a programme that never had a deal writes **no row at all**.
- **The prototype's `cost` field and its margin line are not ported**, and that is on the issue:
  `Programme` has no `cost_minor` column and what a trip costs TourPass is `UC-S19`. Adding one
  for a number nothing reads is a margin published by accident, which is what the `#45` review
  caught the public quote doing with `AddonLine.costMinor`.
- **These routes ask for `programmes.edit`, and `modules/pricing/permissions.ts` cannot be
  written.** The plan has it as `pricing.edit, rates.edit` and **neither is among `D37`'s sixteen
  sections**, so `sectionOf` refuses both at import. **Fourth time** a planned `permissions.ts`
  turns out to be unwritable (`TP-461` `audit.view`, `TP-56` `media.upload`, `TP-57`
  `departures.*`). There *is* a `deals` section — it belongs to the deals screen (`UC-S08`), and a
  deal on the pricing tab is part of the programme.
- **Watched failing, ten times.** On the backend, against the new 20-test suite: the preview
  reading saved rows instead of the body → **4** red; the deal replaced instead of updated → **2**;
  `paymentTermsOf` ignoring the programme's own figure → **1**; the version dropped from the
  `where` → **2**; a season of 0 per cent accepted → **3**. On the frontend, against 162 tests: the
  single-room group drawn on a day trip → **1**; a payment term losing its placeholder → **2**; a
  number into Arabic prose raw → **1**; a label losing the control it names → **2**; an Arabic key
  deleted → **3**. All ten restored, all green — and each break was **grepped for before it was
  believed**, after `TP-80` found two of its own that had matched nothing.
- **Seen running**, the API built with `nest build` and started on the host against the Docker
  PostgreSQL and MinIO, with `/health` answering `storage: ok`. An owner was created with a real
  encrypted secret and signed in **with 2FA**. The tab of `luxaswan5` read **null on all three
  terms with `companyTerms` 20/14/3 beside them** and no rule of any kind, which is `TP-90`'s
  finding confirmed from a sixth direction. The preview then priced 3 adults, a child and a single
  room under a 25 % season and a 10 % tier at **$2,914 with a $583 deposit** — and the tab was
  still at **version 1 with nothing in the database** afterwards. The save moved it to 2 and the
  **public quote agreed**: with the season moved to cover a real departure, `luxaswan5` went
  **$2,021 → $2,496** on the next request with no deploy, `childAges` appeared, and `seatsLeft`
  tracked the deal. Then the terms: `luxaswan5` given its own 50 % stayed at 50 % while
  **`abusimbel` and `alexday` followed the company's row from 20 % to 35 % and back**. Then the
  deal: five seats sold, the percentage changed and a limit added — **the same row id, the same
  five sold**, and the quote offering seven. Then every refusal, each naming its own field in
  `D51`'s one shape and **writing nothing**; a stale version → `409 VERSION_CONFLICT`; a **viewer**
  reading the tab (200) and refused the save (**403**); anonymous **401** on both. The audit log
  held **four rows for four saves** and none for any refusal, the first reading *no deal, no
  rules* → *four rules and a deal*. Finally the tab was rendered **from that live response** in
  both languages: **20 controls and 20 labels** each, all seven legends, no leaked translation key,
  and **no Latin digit anywhere in the Arabic page**. Cleaned up afterwards: both staff accounts,
  their sessions, challenges and audit rows deleted and the database reseeded — 12 programmes,
  0 audit rows, 0 pricing rules, 0 programmes with their own terms, and the three `deposit.*`
  settings rows back.
- Checked: **2,541 api tests (+63)** across 135 files, 64 shared, **540 integration (+20)** across
  40 files, **1,037 frontend (+15)** — 50 shared, 32 ui, 316 website, **639 dashboards (was
  624)** — `depcruise` clean (**601 modules, 2,364 dependencies**), `typecheck` 5/5 both sides,
  `lint` and `format:check` clean, `next build` and all three `vite build`s passing, and both
  contract halves regenerated: `admin.json` went from 23 paths and 67 schemas to **25 and 81**.
- **`D34` holds for the code and `TP-463` is measurable again.** `pricing/preview` appears in the
  admin bundle (712K) **once** and in the client (584K) and agent (216K) **not at all**. The
  client does carry *"Show the effect"* and *"Dates that cost more, or less"* — one message
  catalogue for the whole app, raised by `TP-55` and measured by `TP-56` and `TP-57` before this.
- **`TP-363`, QA on staging, stays To Do**, because there is no staging server.

**`TP-58` found five things, and the walk-through found three of them after every test was green**

- **The integration suite deleted two `settings` rows the seed owns, and every quote in the
  product then fell back to a constant with nothing saying why.** Its `afterAll` deleted
  `deposit.pct` and `deposit.balanceDays` unconditionally, with a comment saying they *"go back
  exactly as they were — including being absent, which is what CI starts from"*. That is true on
  CI, which never seeds; on a developer's database it **removes rows that were there**, so after
  one `pnpm test:int` `CompanyTermsQuery` answered `COMPANY_DEFAULT_TERMS` and a company figure
  changed in SQL did nothing at all. Found by changing it in the middle of the walk-through and
  watching two programmes ignore it. It **captures the rows in `beforeAll` and puts back exactly
  what it found** now, absent restored as absent — and the fix is proved the only way it can be:
  the suite was run again and all three rows survived. This is the **mirror of `TP-57`'s** leftover
  audit rows and the sixth time this repository has had to learn the rule, with a new half:
  *a suite restores what it changes*, which is not the same as cleaning up what it creates —
  **deleting a row you overwrote is a second change.**
- **A season whose dates were reversed pointed the planner at the percentage field.** The
  prototype checks a season as one combined `pxErrSeason` and so do we, which is right for a
  *reason*; but the **path** is what a form looks a control up by (`D51`), so `seasons.0.pct` for
  a good percentage next to a bad date range sends somebody to stare at the one field that is
  fine. `seasonFieldOf` now names `from`, `to` or `pct` with the one reason and the one message
  unchanged, and all three were verified against the running API. The spec had asserted
  `seasons.0.pct` for all four cases and **passed before and after**: it was describing the
  behaviour, not checking it, which is why only driving the real form found this.
- **`asRuleRows` is the twelfth one-rule-twice extraction in this repository.** Turning the
  database's rows into what a rule reads was a private helper in `get-quote.query.ts`; this task
  made it the third caller, and a copy would have joined `seatsFor`, `DEFAULT_CHILD_PCT`, the
  photo maps, `travellers-text`, `scheduleFrom`, `translatedOf`, `seatsLeft`, `bookLink`, the
  programme kinds, `translatedPair` and the Prisma error check. `invoice-counter.ts` and
  `version-conflict.ts` were extracted on exactly the same trigger — the second caller.
- **The domain and the validation pipe disagreed about a field's path, and only a test that drove
  both found it.** `pricingEditsProblem` answers `tiers.0.pct` while `ZodValidationPipe` answers
  `pricing.tiers.0.pct` for the same control, so a form highlighting one would have missed the
  other half of its own refusals — `D51`'s whole subject, a week on, inside one endpoint.
  `under(group, problem)` prefixes the domain's paths in the command, and the integration test
  asserts a pipe refusal and a domain refusal **against each other**, which is the only way to
  claim they are the same shape.
- **The plan had `pricing.controller.ts` all along and I had put the routes on
  `programmes.controller.ts`, taking it to thirteen.** Found while updating `structure.txt`, which
  is the pass that keeps catching this (`TP-52`'s two feature folders, `TP-53`'s eleven specs,
  `TP-57`'s two renames). Moved, with the plan's own comment already describing these exact
  routes — and the move then **changed every generated operation id** (`programmesControllerPricing`
  → `pricingControllerRead`), which `pnpm typecheck` reported as five errors in the frontend's
  `api.ts`. That is the contract doing its job: a controller is part of the published surface, and
  renaming one is a frontend change. The published document is **unchanged at 25 paths and 81
  schemas**, and `pricingSave` could go back to `save`, having only ever been a workaround for a
  duplicate identifier.

**And three smaller ones, two of them things this file had already written down**

- **A season has no name, in the prototype or in the schema.** `pricing_rules` holds `kind`,
  `from_date`, `to_date`, `min_pax`, `child_age_from`, `child_age_to`, `pct`, `amount_minor` and
  `vehicle_capacity` and nothing else; the prototype's editor renders from, to and pct
  (`:17355`) and its own normaliser keeps exactly those three (`:17006`). My first walk-through
  request sent a bilingual `name` and **zod stripped it**, which is correct and is why the read
  came back without one. Checked against the prototype before concluding anything, rather than
  filed as a defect.
- **`Prisma.JsonNull` again.** Restoring a captured `settings` row would not compile: a read gives
  `JsonValue`, which includes `null`, and a write refuses it. `TP-461` recorded the same thing one
  column over, and the translation is two lines — but the first draft of the capture typed the
  value `unknown` and then `Prisma.SettingCreateManyInput`, and neither compiled either.
- **`pnpm typecheck` is three `tsc` runs and `tsc -p tsconfig.json --noEmit` was green twice while
  the command was red**, and `pnpm lint` found fifteen unused imports `tsc` is not asked to look
  for. **Run the command CI runs**, for the seventh time in this file.


**`TP-59` publish or schedule a programme (2026-12-31) — the editor's seventh tab, and the first
thing in this product that puts something in front of the public on purpose**

`UC-S06`, the fifth story of `TP-11`. `POST /programmes/:id/publish` and the panel behind it: an
unfinished programme is refused **with the whole list**, a finished one goes live now or at a
time, and every publish saves a full revision. `programme_revisions` has existed since `TP-88`
and **nothing had ever written a row**. **2,589 api tests across 137 files, 64 shared, 551
integration tests across 41 files, 1,055 frontend tests.** The four rulings are `D73`.

- **Publishing is its own permission, narrower than editing, and it was read rather than chosen.**
  `programmes.publish` at `full`, which in `seed/seed-db.json`'s own role grid is the **owner and
  the manager alone** — the planner and the content editor hold 2. `UC-S06` is written *"As a
  manager"* where `UC-S02` is *"As a planner, content editor or manager"*, so the people who write
  a programme are deliberately not the people who decide it goes live, which is the whole point of
  a draft. `packages/shared/src/access/catalog.ts` had carried the note *"`TP-59` is the story with
  a route to ask for it"* since `TP-54`; **this corrects the issue's own sub-task description**,
  which said the permission was deliberately not added — written before the grid was read.
- **One command, not the two the plan had.** `publish-programme.command.ts` and
  `schedule-publish.command.ts` differ by one field and share the checklist refusal, the version
  check, the revision and the audit row; two of them is two copies of all four, and the second copy
  is the one that forgets the revision. The planned file is marked not built with the reason on its
  line.
- **The checklist is a pure function both callers run.** Criterion 1 is *"publishing is blocked
  and the missing items are listed"* and `UC-J04`'s is *"the checklist is no longer complete, so
  publishing stops"* — the same question asked by a person and by a job — so a copy inside the
  controller would let the job publish what the screen refuses. It is read **inside the
  transaction**, for the reason `TP-57` reads the seats sold there: the photograph somebody deleted
  a minute ago is a fact about the row and not about the form.
- **A `schedules` row is what the dates item asks for, and not a bookable date.** `paused` and
  `mode: 'request'` are states somebody chose on the dates tab — a by-request programme sells by
  enquiry — so requiring a date would mean a live programme could never be paused or re-published.
  What the item is really for is the programme with **nothing at all behind that tab**, which
  offers no date and no explanation (`TP-97`).
- **The person writes the revision, scheduling included, and the schema is what decided it.**
  `ProgrammeRevision.staffId` is **not nullable** and references `Staff`, so `UC-J04`'s job cannot
  write one at all. It is the better record anyway: `UC-S08` wants *"who published it and when"*,
  and the person who decided is the manager who pressed Schedule, not the cron that carried it out
  at three in the morning.
- **The snapshot holds the content the catalogue owns, and the architecture is what drew the
  line.** The basics with the base price and the terms, the cities in order, the days, the policy
  and the gallery. **Not the pricing rules or the deal** — `modules/pricing` owns `pricing_rules`,
  `modules/promotions` owns `deals`, and `PricingModule` already imports `CatalogModule`, so the
  read cannot go the other way without a cycle `depcruise` refuses. It is also the right answer: a
  season is a **date window that is still running** and a deal counts `seats_sold` against **real
  bookings**, so restoring last month's copy would reopen an ended promotion and reset a counter
  against money people have paid. The departures are out for that second reason alone, and the
  slug, the status and the version because a restore must not move a shared link, go live unasked
  or carry a second version number.
- **Nothing has to be revalidated, and that was measured rather than assumed.** Criterion 2 says
  *"within a minute (page revalidation)"*; every fetch in `apps/website` is `cache: 'no-store'`
  and `next build` reports **every route as dynamic**, because each reads the currency cookie
  before it can price anything (`D50`). So `web-revalidator.ts` and the website's
  `api/revalidate/route.ts` stay **planned and unbuilt** with the measurement on their lines, and
  the integration test makes the claim the only way it can be made: the **website's own public
  route** 404s on the draft and answers **200 on the same slug a moment later**, with nothing
  restarted.
- **A scheduled programme is already visible once its moment passes, with no job at all.**
  `visibleToVisitorsWhere` has read `publishAt` since `TP-55`, so `UC-J04` tidies the status rather
  than being what makes a page appear — shown by moving the time into the past and watching the
  same public route answer 200.
- **`PROGRAMME_NOT_READY` (409) is a new code and carries `details.checklist`**, each item with
  the tab that fixes it. Deliberately **not** `details.fields`, which is `D51` read rather than
  followed: none of these is an input of the request that was refused — the body holds one field,
  `when`, and nothing is wrong with it — and a form handed them as `fields` would look for controls
  on other tabs and find none.
- **A time that has already passed is refused**, as the prototype's own `schErrPast` does: a
  manager who typed last Tuesday has made a mistake, and publishing immediately would hide it. The
  **server** decides what "now" is; the panel only requires that a time is in the control, because
  a browser clock an hour out would otherwise refuse a time the server would accept.
- **The picked time is Cairo's**, through the new `cairoInstant`: the control holds a wall clock
  with **no zone at all**, and a planner typing 09:00 means 09:00 in Cairo whatever their laptop
  thinks (`D12`). The offset is **read at the time being named** — somebody scheduling a July
  launch from a desk in January gets July's `+03:00`.
- **Watched failing, seventeen times.** On the backend: the checklist not asked → 2 integration
  tests red; no revision written → 3; the version dropped from the `where` → 1; the status move
  unchecked → 1; a past time accepted → 1; `programmes.edit` in place of `programmes.publish` → 1;
  the snapshot carrying the slug and the status → 1 unit; the snapshot trusting the order it was
  handed → 1; an absent Arabic filled in from the English → 1; a day trip not asked for a meeting
  point → 1; `published → draft` added to the move table → 1. On the frontend: the scheduled time
  read as a slice of the ISO string → 1; the time control always drawn → 1; the Cairo hint dropped
  → 1; a control losing its label → 1; the offset written down instead of read → 3; a picked time
  read as UTC → 4. All restored, all green — and **each break was grepped for before it was
  believed**, after `TP-80` found two of its own that had matched nothing.
- Checked: **2,589 api tests (+48)** across 137 files, 64 shared, **551 integration
  (+11)** across 41 files, **1,055 frontend (+18)** — 59 shared, 32 ui, 316 website,
  **648 dashboards (was 639)** — `depcruise` clean (**608 modules, 2,392 dependencies**),
  `typecheck` 5/5 both sides, `lint` and `format:check` clean, `next build` and all three
  `vite build`s passing, and both contract halves regenerated: `admin.json` went from 25 paths and
  81 schemas to **26 and 82**, with `PublishedProgramme` in it, and all four documents gained
  `details.checklist` on `ProblemDetails`.
- **`TP-364`, QA on staging, stays To Do**, because there is no staging server.

**`TP-59` found four things, and the first was a test that proved less than it said**

- **A label test that counted pairs passed a control with a blank label.** The spec asserted every
  `<input id>` had a `<label for>` and the two sets agreed — and removing the label's words left
  the whole suite green, because `Field` still renders the element. It reads the words inside the
  element now, with the tags stripped, **because a radio's label wraps its input** and its text
  comes after it. Watched failing afterwards. `CLAUDE.md` asks for *"a label on every control"* and
  a pairing is not that.
- **A break with an empty replacement was refused by the watcher's own guard**, which `TP-57` added
  after one deleted a rule for fifteen minutes. The script now also asserts the file actually
  changed, because the second break's replacement *contained* its needle and the old "the needle is
  gone" check read that as a break that had not landed.
- **The checklist's day-trip branch keys off the code `day`, which a bespoke test type cannot be.**
  The first version of the integration fixture created its own `programme_types` row and the branch
  never fired, so a day trip published with no meeting point and the test said nothing. The `day`
  row is upserted now and removed only if this suite made it — and the suite finds its own rows **by
  slug prefix** rather than by kind, because it publishes through two different types.
- **The route answered 201 and the contract said 200.** Nest's default for a `POST`, and the answer
  describes the **programme's** new state rather than a thing that was made, with no address to hand
  back — so `@HttpCode(200)`, the same reading `POST :id/pricing/preview` already has one tab over.
  Found by the integration test, not by the contract check: `openapi.contract.spec.ts` reads
  whichever 2xx an operation *declares*, which is the declaration and not the behaviour.

**`TP-466` one `.env` per workspace (2026-12-31) — the website kept a fourth of its own, and the
reason it could not simply be deleted was measured four ways**

Raised out of a question rather than out of the backlog: the founder asked why
`frontend/apps/website/.env` exists when `frontend/.env` already does. It does because **Next reads env files from the directory it is
invoked in and does not walk up**, while Vite was *told* where to look —
`packages/config/vite/dashboards.ts` has set `envDir` two levels up since `TP-458`. So three
dashboards shared one file and the fourth app had its own, naming the same fact under a different
name (`NEXT_PUBLIC_API_URL` against `VITE_API_ORIGIN`). **1,065 frontend tests** (was 1,055), ten
of them the guard.

- **Three ways were tried and measured before the fourth, and the first three are why this is not
  a one-line change.**

  | Tried | What happened |
  |---|---|
  | `loadEnvConfig` from `@next/env` in `next.config.ts` | **Loads nothing.** Instrumented and run: `loadedEnvFiles: []`, value `undefined`. Next has already called it by then and the package caches the first call; `forceReload` exists but rebuilds `process.env` from a snapshot, deleting anything set since. The dependency was added and then removed again, so **no `D29` row** |
  | `node --env-file-if-exists=../../.env` in the script | Works through pnpm and from the shell, and is **refused the moment Next starts**: `next dev` relaunches itself and copies `process.execArgv` into the child's `NODE_OPTIONS`, where that flag is not allowed. Confirmed by running the bin directly, so it is Next and not pnpm |
  | A rename to `WEBSITE_PORT` | Impossible. `next dev` reads `PORT` through its own CLI option parser **before any config of ours loads** — proved by the error `option '-p, --port <port>' value '' from env 'PORT'`. `WEBSITE_PORT` in the repository-root `.env` is the port Docker publishes; the container always listens on 3000 |

- **So `apps/website/scripts/next.mjs` is the launcher, and `process.loadEnvFile` is the API that
  fits.** It is a runtime call rather than a command-line flag, so `execArgv` stays empty and
  Next's relaunch is unaffected; and **it does not overwrite a variable that is already set** —
  measured, not assumed (`PORT=9999` in the shell survived a file saying 3210), so Docker, CI and
  a deploy still win over the file, which is the precedence every other variable in this
  repository has.
- **Both halves were proved end to end, with a value nothing else could have produced.**
  `frontend/.env` was pointed at `http://env-proof.invalid:4999/api/v1/website` on port 3210, and
  `pnpm --filter @tourpass/website dev` answered `Local: http://localhost:3210` while the server
  log named `env-proof.invalid` twice. Before the launcher the same file moved neither: the dev
  server took 3000, found it in use and went to 3001, and the page quietly rendered against the
  `localhost:4000` fallback — **which is the whole danger**, since both fallbacks look like
  working defaults until somebody moves one.
- **`env-file.spec.ts` is the guard, because nothing else can see this.** The scripts could go
  back to a bare `next dev` tomorrow and `typecheck`, `lint`, every test and `next build` would
  all pass. It asserts, as text, that all three scripts go through the launcher, that the
  launcher resolves `../../../.env` and hands over to `next/dist/bin/next`, and that this app
  keeps no `.env`, `.env.example`, `.env.local` or `.env.development` of its own. **Watched
  failing four times** — a bare `next dev`, a launcher looking in the app, a changed handover and
  a `.env` put back — each one red, then restored and green at 326.
- **`frontend/turbo.json` gained `globalDependencies: [".env"]`.** All four apps read that file
  now, and turbo cannot see it as a task `input` because inputs may not reach outside the package
  — so without it a changed address would serve a cached build. The same class of silent
  staleness `TP-458` fixed one workspace over.
- **One thing improved by itself: `next build` no longer copies an env file into the build
  output.** It used to write `apps/website/.env` into `.next/standalone/apps/website/.env`; with
  no file in the project directory there is nothing to copy, and `find .next/standalone -name
  '.env*'` returns nothing. Both keys are public by design, so nothing leaked — but a secret put
  there would have been copied, and now cannot be.
- Checked: **1,065 frontend tests** (59 shared, 32 ui, **326 website**, 648 dashboards),
  `typecheck` 5/5, `lint` and `format:check` clean, `next build` compiled with the same 13 routes
  and all three `vite build`s passing. The backend is untouched and no contract changed.

**And it found that `frontend/.env` had been pointing at a port nothing listens on.** Its comment
said *"this machine publishes on API_PORT=4100"*; the repository-root `.env` sets no `API_PORT` at
all, so compose uses its default and the API is on **4000** — `docker ps` and `/health` both say
so. A dashboard run on the host would have asked 4100 and been told nothing was there, while the
fallback in `api-url.ts` would have been right. Corrected in the same change, with the ports now
written out rather than described.

**Two smaller ones, both in files this change touched.** ESLint reported `'process' is not
defined` in the launcher: `@tourpass/config`'s website block matches `*.{ts,tsx}` only, so a
`.mjs` under `apps/website/scripts/` had browser globals and nothing else — the block in
`frontend/eslint.config.mjs` that already turns `no-console` off for those scripts now declares
`process` as well. And `README.md` described four `.env.example` files and told a reader to copy
two for the frontend; there are three and one.

**Not built**

- `docs/structure/BUILT.md` has the count: **1,612 files in the repository of a planned 2,208**, regenerated 2026-12-31 after the env consolidation. It had said 1,611 of 2,207 after `TP-59` and 1,591 of 2,200 after `TP-58`. It had said 1,543 of 2,186 after `TP-40`, 1,511 of 2,168 after `TP-38`, 1,481 of 2,165 after `TP-465`, 1,480 of 2,164 after `TP-464` and 1,478 of 2,162 after `TP-57`. It had said 1,434 of 2,147 after `TP-56` and 1,377 of 2,128 after `TP-55`. It had said 1,319 of 2,109 after `TP-75` and 1,285 of 2,086 after `TP-72`. It had said 1,234 of 2,060 after `TP-54`. It had said 1,155 of 2,032 after `TP-80`, 1,150 of 2,028 after `TP-461`, 1,138 of 2,024 after `TP-460` and 1,137 of 2,023 after `TP-459`. It had said 1,134 of 2,020 after `TP-78`, and 1,116 of 2,008 after `TP-52`, 1,089 of 1,998 after `TP-50`, 1,078 of 1,996 after `TP-51` and 1,044 of 1,981 after `TP-371`. It had said 1,030 of 1,975 after `TP-49`, 1,010 of 1,967 after `TP-425`, 988 of 1,952 after `TP-53`, 975 of 1,936 after `TP-103`, 938 of 1,926 after `TP-47`, 922 of 1,922 after `TP-46`, 902 of 1,915 after `TP-456`, 900 of 1,913 after `TP-454`, 892 of 1,909 after `TP-97`, 887 of 1,906 after `TP-39`, 853 of 1,901 after `TP-455`, 849 of 1,897 after `TP-452`, 832 of 1,886 after `TP-369`, 818 of 1,879 after `TP-98`, 817 of 1,879 after `TP-453`, 816 of 1,878 after `TP-76`, 808 of 1,871 after `TP-92`, 784 of 1,856 after `TP-93`, and 621 of 1,830 for a long time before that: it is generated, and nobody had rerun the two tools.
- **Sprint 1 is closed (2026-12-21) and Sprint 2 is active.** `TP-92` was **done (2026-12-20)**
  and `TP-93` **(2026-12-19)**. **`TP-85` is built and In Progress and moved into Sprint 2** —
  everything that is code exists and is checked; it cannot close until a server exists, which is
  not something code can do. The two sweeps that were written down as missing rather than
  pretended — `D19`'s `sign_in_attempts` cleanup and `TP-93`'s idempotency-key expiry — now run
  hourly, together with `D13`'s session sweep.
- **The board was seven issues behind git a second time, and was reconciled on 2026-12-21.**
  `TP-43`, `TP-44`, `TP-99`, `TP-41`, `TP-100`, `TP-101` and `TP-45` were all still **In
  Progress** although every one of them had merged to `main` on the 18th or the 19th. Each moved
  to Done with a verification comment naming its pull request, which criteria are met and which
  are not. **Exactly the same count and exactly the same cause as 2026-12-15:** the work is
  reported in `CLAUDE.md` the day it lands and nobody transitions the issue, so the board drifts
  a whole slice behind at a time. Two criteria are recorded as still open on a closed issue —
  `TP-45`'s invoice (`TP-371`) and `TP-44`'s `TP-170` — and one sub-task, `TP-170`, is left To Do
  on purpose, because `TP-44` adds no endpoint by design and closing it would record one that
  does not exist. **The thing to change is the habit, not the backlog:** move the issue when the
  pull request merges, in the same step that updates this file.
- **The board was seven issues behind git and was reconciled on 2026-12-15.** `TP-36`, `TP-87`,
  `TP-90`, `TP-94`, `TP-440` and `TP-441` moved to Done with a verification comment each — four of
  them had **no comment at all** — plus 13 of their build-layer sub-tasks. `TP-439` was left In
  Progress for PR #34, which merged later the same day; it is ready to close. The three **QA on staging** sub-tasks
  (`TP-351`, `TP-446`, `TP-451`) stay To Do: `TP-85` does not exist, so nobody can do them.
  `TP-440` and `TP-441` were closed **with an acceptance criterion open on purpose** — the
  photographs — which is now `TP-452`.
- **Five epics had every story Done and all five still read `To Do`, found 2026-12-26 while
  closing `TP-51` — and all five are Done now.** `TP-4`, `TP-5`, `TP-6`, `TP-7` and `TP-9` — the
  catalogue, pricing, booking, client sign-in and email — had **no child in any state but Done**,
  verified by `parent in (TP-4, TP-5, TP-6, TP-7, TP-9) AND statusCategory != Done` returning
  nothing. This file had been calling four of them finished for days; the board did not say so,
  and the board is the record. **No epic in this project had ever been transitioned**, so this was
  a habit that was never started rather than one that lapsed. Each now carries a closing comment
  naming its children, the criteria inside it that belong to another issue, and what stood in for
  QA while staging does not exist.
- **And 17 build-layer sub-tasks of the catalogue slice had never been moved**, found the same
  way and moved in the same step. `TP-33`, `TP-34`, `TP-35` and `TP-37` merged on 2026-12-14 and
  every one of their *build* sub-tasks — the module query, the portal endpoint, the frontend page
  and the automated test — was still `To Do`: `TP-110`–`TP-112`, `TP-114`, `TP-159`–`TP-161`,
  `TP-163`, `TP-208`–`TP-210`, `TP-212`, `TP-257`–`TP-259`, `TP-261` and `TP-307`. The 2026-12-15
  reconciliation above moved 13 sub-tasks and they were `TP-36`'s and `TP-440`/`TP-441`'s; this
  slice's were missed. Counted in full before the move: **40** sub-tasks under a Done story were
  not Done, of which **21 are QA on staging** and cannot close until a server exists, **2 are open
  on purpose** (`TP-170`, because `TP-44` adds no endpoint by design, and `TP-430`) and these 17
  were simply behind. **23 are left** — 40 minus 17, and exactly those two groups and nothing
  else, measured after the move rather than inferred from it.
- **The automated-test sub-tasks ask for a test "named with the issue key", and three now are.**
  `filters.spec.ts` (`TP-441`) and both integration specs (`TP-319`, `TP-431`) name theirs. The
  tests covering `TP-36` and `TP-440` exist (`list-cities.query.spec.ts`,
  `list-places.query.spec.ts`, `deal-offers.query.spec.ts`, `countdown.spec.ts`, the 40 golden
  rows) but carry no key, so nothing ties those back to an issue. Worth one small pass over the
  names.
- **`TP-4` is finished.** `TP-97` closed it on 2026-12-23; every one of its seven stories and both its tasks are built.
- **`TP-6` is finished too.** `TP-47` closed it the same day: six stories and four tasks, from the
  date and the travellers through to the waitlist. The two acceptance criteria inside it that
  belonged to another issue are **both closed now**: `TP-47`'s *"the first entries that fit are
  offered them by email"* by `TP-78` on 2026-12-27, and `TP-45`'s invoice by `TP-371`.
- **`TP-9` is finished, and it was one story wide.** `TP-53` closed it on 2026-12-23, with
  `TP-103` the task underneath it. Its first criterion's *"with the invoice"* is open and is
  `TP-371`; its third asks that staff see a bounce, which is recorded and has no screen until
  `TP-11`.
- **`TP-10` is finished, and it is the first epic of the back office.** `TP-54` the staff sign-in,
  `TP-72` staff and roles, and `TP-75` the activity log, all on 2026-12-29 — plus `TP-461`, which
  was raised and built the day before because two of those three criteria had nowhere to write to.
  Nothing is left in it but **three QA-on-staging sub-tasks** (`TP-345`, `TP-360`, `TP-368`), which
  is where every closed epic's sixth layer has been since `TP-85`.
- `docs/ARCHITECTURE.md`, `docs/SRS.md`, `docs/CLEAN-CODE.md`.

**Open decisions — 12, and one of them blocks work now**

| | Blocks |
|---|---|
| **D35** can one person be a customer and an agent | `customers.prisma` and the agent module. After real bookings exist it becomes a live-data migration |

The rest — D11, D14, D18, D20, D21, D22, D23, D24, D25, D27, plus D26 open item 1 and **D19 open
item 1** (the per-IP figure, raised by `TP-93` on 2026-12-19) — block nothing
today. **`D19` was decided on 2026-12-16; `D15` and `D45` on 2026-12-17**, so none of those three
is among them any more.

**`D27` is the launch blocker and no code can clear it:** there is no registered company, and selling tour packages in Egypt needs a Ministry of Tourism licence. It gates the Paymob account (D18), the USD question (D26) and e-invoicing (D11). **Development is not blocked** — D28 builds every payment story against `FakeGateway` and the Paymob sandbox. Of the 32 epics only `TP-14` waits on it.

**Next, in this order.** `TP-453`, `TP-98` and `TP-369` were done on 2026-12-21, `TP-452`,
`TP-455` and `TP-39` on 2026-12-22, and **`TP-97`, `TP-454`, `TP-456`, `TP-46`, `TP-47`, `TP-103`
and `TP-53` on 2026-12-23** — the first of those finished `TP-4`, `TP-47` finished `TP-6` and
`TP-53` finished **`TP-9`**, which was one story wide. **`TP-425` and `TP-49` were both done on 2026-12-24** — the
first closes `D44`'s last follow-up, and the second makes the confirmation's own button lead
somewhere for the first time. **`TP-371` was done on 2026-12-24** — the invoice, which two closed
issues had been waiting on.

**Two corrections to the paragraph that stood here, both written by the session that wrote it.**
It said *"the next thing is `TP-51` (`UC-B11`, pay the balance)"* and **`TP-51` is `UC-B12`,
download an invoice**; paying the balance is `TP-50` (`UC-B11`). And `TP-51` could not be started
at all: its first acceptance criterion is *"given a succeeded payment, an invoice with a yearly
sequence number exists for it"*, which **is `TP-371`** — a task in `TP-12` that was ranked
**after** it. Same inversion as `TP-46`/`TP-41` and `TP-103`/`TP-53`, same fix: `TP-371` first.

**`TP-51` was done on 2026-12-26** — the invoice list, the document on screen and the PDF, with a
credit note under the invoice it corrects. The question it was left to decide is answered in `D57`:
**a credit note takes its own `TPC` series**, because `TPI-2026-0145` is the hundred and
forty-fifth *sale* and a shared series would make it the hundred and forty-fifth *document*.
It merged as **PR #82** and the issue moved to Done **in the same step**, which is the habit the
two seven-issue reconciliations above exist to enforce. `TP-458` merged alongside it as **#81**;
both were based on `main` rather than stacked, so neither could strand the other, and `main` was
re-checked green with the two of them on it.

**`TP-50` was done on 2026-12-26** — paying the balance, which `amountFor` has been able to name
since `TP-45` and nothing could reach. `D58` is what it decided: **the whole balance, never a part
of it** (the prototype's third amount, a percentage slider, lives in one of `D45`'s nine stale
files and `booking_payment_status` has no member for *partly paid*); **no second document**,
because `D56`'s one invoice already carries the whole trip and *is* the final one; and the balance
is paid **from the account that owes it**, so the anonymous website checkout now takes a first
payment only. It merged as **PR #83** and the issue moved to Done **in the same step**, the second
story running to do that after `TP-51`, which is the habit the two seven-issue reconciliations
above exist to enforce.

**`TP-52` was done on 2026-12-27** — cancelling a trip, the last route under `/trips/:ref` and the
first thing in this product that gives money **back**. `D59` is what it decided: a refund is **the
free window or a tier, never both** (the prototype publishes two rules that cannot both apply, and
`tp-store.js` and the admin's own validation show them as two settings on one programme); it comes
out of the **newest succeeded payment first**, one `Payment` row per slice and one credit note for
the whole of it; and the booking is **cancelled at once with the refund following**, so a provider
that will not answer leaves money owed rather than seats held — `D47` the other way round, because
the seats are the traveller's own to give back. The reason is shown and saved **always**, and the
refund is capped at what was paid. It merged as **PR #84** — all ten checks green, `contract-check`
included — and the issue moved to Done **in the same step**, the third story running to do that
after `TP-51` and `TP-50`. `TP-359`, QA on staging, stays To Do, because there is no staging
server. **`TP-8` is not finished**: `TP-80` and `TP-459` closed on 2026-12-29 and 2026-12-28, so what it
still holds is **`TP-462`** alone — the booking-lock finding, ranked at the head of `TP-14` because
it costs nothing until a second worker exists.

**`TP-78` was done on 2026-12-27** — the waitlist offer, which closes `TP-47`'s second acceptance
criterion and with it the one criterion left open in the finished `TP-6`. Three things it settled
are worth carrying forward: **an offer holds the seats**, so `seatsLeft` is `seats − seatsSold −
the seats under offer` and a date reads full to the public while somebody decides; **the link is a
one-time token**, claimed inside the booking's own transaction; and the queue is read **oldest
first but skipping anybody who does not fit**, which is the prototype's own `pxRemind` rule and
the reason no queue position is published. It merged as **PR #86** on 2026-12-28 — all ten
checks green, `contract-check` included — and `TP-78` with its four build sub-tasks had already
moved to Done, so nothing was owed on the board when it landed. `TP-348`, QA on staging, stays
To Do, because there is no staging server.

**`TP-461` the audit log has never been written to, and two criteria need it (2026-12-28)**

Not found by building anything — found by reading `TP-54`'s six sub-tasks in full while writing
their descriptions. **`AuditLog` has existed in `audit.prisma` since `TP-88` and nothing has ever
written to it**: a grep of `backend/apps/api/src` for `auditLog` finds only the generated Prisma
client. Two stories depend on that writer and **neither owns it**.

- **`TP-54`'s fourth criterion has no sub-task at all.** It reads *"Given every sign-in, then it is
  recorded in the audit log"*, and `TP-131` (domain), `TP-180` (module), `TP-229` (portal),
  `TP-277` (frontend), `TP-324` (test) and `TP-360` (QA) were each read in full: **not one of them
  mentions the audit.** `TP-55`'s third criterion says the same of every save.
- **The writer is ranked two stories after the first thing that needs it.** It sits inside
  `TP-152`, the module sub-task of `TP-75` (`UC-S23`), and the rank was `TP-54` → `TP-72` →
  `TP-75`. **Sprint 2's own goal states outright that "the audit log records each sign-in"**, so
  the sprint promises something whose task is behind the story that needs it.
- **Moving `TP-75` forward would have been the wrong fix**, which is why this is a new task rather
  than a re-rank. Its own two criteria are the **reading screen** — filter by staff member, action,
  entity and date, and show who, when and from which IP with sensitive fields masked — and a
  screen needs staff and rows to exist first. Same inversion as `TP-46`/`TP-41`,
  `TP-103`/`TP-53` and `TP-371`/`TP-51`; same fix: **the mechanism becomes its own task ahead of
  the story, and the screen stays where it is.**
- **What it builds:** `modules/audit/` owning `audit_log` — `audit-entry.ts`,
  `RecordAuditCommand` taking **the caller's transaction** (an audit row for a change that rolled
  back is a log of something that never happened, `D36`'s argument one table over), the list of
  masked keys, `audit.interceptor.ts` which `structure.txt` already plans as *"Records every admin
  write automatically"*, and the `audit.view` permission, since a section's permissions arrive with
  the module that owns it. `actorId` stays **deliberately not a foreign key** so the log survives
  the actor being deleted. **Masked on the way in, never on the way out**: a log that holds a secret
  has already leaked it to anyone with database access (Law 151 of 2020).
- Afterwards `TP-152` keeps the reader only, and `TP-180` gains the one call that records a
  sign-in. Ranked **immediately before `TP-54`** (which is immediately after `TP-80`) and recorded
  in `rankExceptions`; verified in Jira by `ORDER BY Rank ASC`.

**And one more thing `TP-180` says that nobody has acted on: there is no `staff_locked` template.**
`TP-54`'s second criterion alerts the owner when an account locks, which is an outbox row through
`NotifyCommand` (`D36`, `TP-103`) — so it needs an **eighth** `outbox_template` member and a
migration for it, beside the seven that exist. That is inside `TP-54`, so it gets no issue of its
own, but it is not a line of code either.

**`TP-459` was done on 2026-12-28, PR #88** — the `hold_expired` email, which closes `UC-J01`'s last
acceptance criterion, open on a Done issue since 2026-12-21. **The paragraph that stood here was
wrong on the one thing that mattered**: it said *"the handler has to read the reason"*, and there
is no handler. It is a call inside the transaction that cancels, for `D53`'s own reason — pg-boss
delivers at least once and `outbox_messages` has no unique key — and `BookingCancelled` carries
neither the customer, the address, the language, the programme nor the date, so a handler would
have had to re-read a booking that by then says `cancelled` whoever cancelled it. Reading `reason`
to tell a lapsed hold from a customer's own cancellation (`D59` sends no email for the second) is
a second opinion about a rule the command already knows.

**`TP-460` was done on 2026-12-28, PR #89** — the language switch, and the decision it was raised for
turned out to be a measurement: `next build` reports **every route of this site as dynamic**, so
`useSearchParams()` in the header costs nothing, no `Suspense` boundary is needed and no page has
to thread its `searchParams` into the layout (`D60`).

**`TP-461` was done on 2026-12-28, PR #90** — the audit log writer, which was ranked ahead of `TP-80`
rather than behind it for the reason the paragraph that stood here gave: `TP-80`'s criterion 2
flags a mismatched payment and `AuditLog` is the only place in the schema a flag can go, so the
dependency ran the other way. Two things it settled: the permission is **`settings.audit`**, not
an invented `audit` section — the prototype puts the log in the Settings hub, and `settings: 3`
is the owner alone, which is what `UC-S23` already said — and the row is written **inside the
caller's transaction**, never as an event handler, which is `D53`'s ruling for the third time.

**`TP-80` was done on 2026-12-29, PR #91** — reconciling payments with Paymob, the last of `TP-8`'s
planned work. **The epic is still not finished**: `TP-462`, the booking-lock finding raised by
`TP-459`, is a child of it and is To Do — ranked at the head of `TP-14` on purpose, because it
costs nothing until a second worker exists. It found that **nothing in this product had ever compared our figure with the provider's**:
`ApplyPaymentEventCommand` credited `payment.amountMinor` and never read `event.amount`, so a
provider that took a different amount was recorded as having taken ours. `D61` is what it decided,
and its fourth ruling came from **running** the job rather than reading the code — a success that
reports no amount is a parse failure, not a refund, and crediting the nought both adapters fall
back to would leave somebody who has paid still owing the money.

**`TP-54` was done on 2026-12-29, PR #92** — signing in with 2FA, the fourth portal and the first screen
behind a staff password. The two things it settled that reach beyond it: the password step answers
a **challenge** and not a session, because a cookie written before the second factor is a door
somebody holds with one of the two things we asked for; and the secret box **refuses to start**
when its key is missing, which is the opposite of every other optional dependency in this product
and right, because a secret stored in the clear is not a feature switched off. It also found that
`toOpenApi30` had been silently dropping `propertyNames`, so the one contract that used a record
published a model no client could read.

**`TP-72` was done on 2026-12-29, PR #93** — managing staff and roles, which is what made a staff account
creatable at all: `TP-54` could sign one in and nothing could make one. `D63` is what it decided,
and its third ruling closed **a real privilege escalation an integration test found** — `team.edit`
is level 2, so a manager could `PATCH` their own id onto the owner role, because editing your own
row is otherwise legitimate. The other thing to carry forward is smaller and keeps biting: the
admin menu builds every entry as `/<section>`, so a page for the `team` section has to live at
`/team`, and `TP-54`'s guessed `/staff` would have linked to nothing.

**`TP-75` was done on 2026-12-29, PR #94** — the activity log, which `TP-461` had been filling since the
day before with nothing able to read it. The thing to carry forward is the paging: `audit_log` is
**written to while it is being read**, so a page number repeats and skips rows as new ones arrive
and a total would be stale before it rendered — the cursor and the absent count are `D64`'s first
ruling, and the three indexes behind them were **measured on 20,000 rows** rather than guessed at.
It also closes **`TP-10`**, the epic that holds admin sign-in, staff and roles.

**`TP-55` was done on 2026-12-29, PR #95** — creating and editing a programme, the first admin **write** and
the first write several people reach for at once. `D64`'s one follow-up said it is where
`AuditInterceptor` is finally applied, and **building it showed why not**: an interceptor runs
outside the handler and has only the request body, so it can record `after` and never `before` —
and *"nothing is overwritten"* is a claim only before-and-after supports, so each command records
its own row inside its own transaction (`D65`). The other thing to carry forward is the save: it is
a **whole form, not a patch**, and the version it is checked against is **not a field on it**, so a
conflict is refused with nothing written and answered with a screen rather than "try again".

**`TP-56` was done on 2026-12-29, PR #96** — the days, the photographs and the policies, which gave the
editor its other three tabs and the product its **eleventh domain module**, `modules/media`. Three
things to carry forward. **The bytes come through the API and the magic bytes are the truth**: a
presigned upload would let the browser decide what lands in a bucket anybody can read, and a text
file renamed `.jpg` really is refused by what it is. **An upload is not a change to a programme**
— it answers a `mediaId` and nothing is shown until the gallery is saved — and removing a
photograph deletes no file, because a city tile may point at the same one. And **the policy keeps
the prototype's own `freeH` and `rules` keys** although they read badly: `booking-terms.ts` and
`D59`'s refund both read exactly those out of the `jsonb`, so a nicer name would have been a form
that silently refunds nobody. It also corrected `D29`'s promise of several sizes and WebP to the
one size a plain `<img>` actually reads.

**`TP-57` was done on 2026-12-30, PR #97** — the dates, the seats and the waitlist, which gave the editor
its fifth tab and read `departures.version` for the first time since `TP-88` created it. Three
things to carry forward. **A version belongs to the resource being edited**, so the schedule is
checked against the programme's and a date against its own: one number for the whole programme
means a content editor saving the Arabic refuses a planner editing next Monday's seat count
(`D67`). **A save generates its dates at once**, because the horizon job runs nightly and a planner
who saves a schedule and sees an empty list cannot tell that from a save that failed. And **the
waitlist is a queue nobody is given a number in** — `planOffers` skips a party too large rather
than stopping at it, so a position would be wrong for exactly the people who most want to know.
It also found, by doing it rather than by testing it, that **a date inside a blackout could be
added by hand** and would then have sold to nobody with nothing saying why.

**`TP-464` was created and built on 2026-12-30, out of the backlog order**, because the founder
opened the sign-in page and it did not look like the design. It is in Sprint 2 and is **not ranked**:
it answers a thing already built rather than taking a place in the queue. See its entry above and
`D68`.

**`TP-465` was created on 2026-12-30 and ranked at the head of the backlog**, out of what
`TP-464` measured and did not act on — the standing rule that a finding big enough to matter goes
on the board at once. It is ahead of `TP-58` because every page built on the wrong corner is
another page to restyle, which is the reason `TP-455` was ranked ahead of `TP-39`.

**`TP-38` and `TP-40` were pulled to the head of the backlog the same day**, after the founder
asked whether every website page exists. **Four of the prototype's ten do**: the home page, the
programmes list, a programme and destinations, plus the four booking steps. The six that do not —
**about, guides, careers, blog/journal, FAQ and contact** — are `UC-W06` (`TP-38`) and `UC-W08`
(`TP-40`) in **`TP-13`, an MVP epic nobody had started**; the header and footer link to none of
them, so nothing is broken, it is simply absent. `TP-74` (`UC-S22`, the admin's page editor) is in
the same epic and is what fills them, which is the mechanism-behind-the-story inversion this file
has recorded four times — so where the copy comes from is the first thing `TP-38` has to settle.
The destinations page is also missing its AI city guide half, and that is `v1.3.0` by plan.
**Settled the same day by `D70`, and `TP-38` is built**: the copy is rows in `cms_texts`, seeded
with the prototype's own words, so `TP-74` becomes the editor that publishes them rather than the
task those pages were waiting for.

The next thing is **`TP-60`** (`UC-S07`, check the ready-to-publish list), the sixth story of
`TP-11` — and `UC-S06` *includes* it, so `TP-59` built the domain rule it reads and the refusal
that carries it, and what is left is the `GET` that puts the list up **before** the button is
pressed and the button it then enables. The order, **verified in Jira by `ORDER BY Rank ASC` and not inferred**, is:

~~`TP-453`~~ → ~~`TP-98`~~ → ~~`TP-369`~~ → ~~`TP-452`~~ → ~~`TP-455`~~ → ~~`TP-39`~~ → ~~`TP-97`~~ →
~~`TP-454`~~ → ~~`TP-456`~~ → ~~`TP-46`~~ → ~~`TP-47`~~ → ~~`TP-103`~~ → ~~`TP-53`~~ → ~~`TP-425`~~ →
~~`TP-49`~~ → ~~`TP-371`~~ → ~~`TP-51`~~ → ~~`TP-50`~~ → ~~`TP-52`~~ → ~~`TP-78`~~ → ~~`TP-459`~~ → ~~`TP-460`~~ → ~~`TP-461`~~ → ~~`TP-80`~~ → ~~`TP-54`~~ → ~~`TP-72`~~ → ~~`TP-75`~~ → ~~`TP-55`~~ → ~~`TP-56`~~ → ~~`TP-57`~~ → ~~`TP-465`~~ → ~~`TP-38`~~ → ~~`TP-40`~~ → ~~`TP-58`~~ → ~~`TP-59`~~ → `TP-60` → …

**`TP-103` was moved ahead of `TP-53`, and the rank in Jira now says so.** It sat *after* the story
that cannot be built without it — no outbox table, no templates and no mail client — which is the
same inversion `TP-46`/`TP-41` had on 2026-12-17 and the same fix: re-ranked, and recorded in
`rankExceptions` in `jira-keys.json` with the anchor it was placed from.

**`TP-39` was bigger than this file's "English and Arabic" rule suggested**, and the 27-language
question it raised is closed by `D50`: `v1.0.0` ships two. It was also the first website story with
a rendering harness under it (`TP-455`), which is what let `dir="rtl"`, the Arabic digits and the
absence of a leaked translation key be *asserted* rather than looked at — and the harness then
found three live defects nobody had looked for.

`TP-453` and `TP-98` are on `main` (`#60` and `#61`); **`TP-369` is `#62`**. All three targeted
`main` rather than stacking, and that is what kept the cost of merging them in any order down to
documentation: `#60` landing under the other two, and then `#61` under this one, cost **no code
conflict at all** between them — only this file and the generated `BUILT.md`, which every entry
appends to in the same place.

**`TP-453` is on `main` (`#60`) and the other two are built and in open pull requests, so the real
top of the backlog is `TP-452`.** `TP-98` is `#61`, each pricing rule reading its own rows; `TP-369`
is the stored quote. **All three target `main` rather than stacking**, for the reason this file
records twice above — and `#60` merging while `TP-369` was being finished is the proof it was the
right call: two pull requests whose base is `main` cannot strand each other whichever order they
merge in, so it cost one documentation merge and **no code conflict at all**.

The four new tasks are **not** in `docs/PLAN.md`'s phase order, so they are ranked by what each one
costs if it waits rather than by which epic owns it, and that is written in `rankExceptions` in
`jira-keys.json` with the anchor each was placed from. `TP-455` sits before `TP-39` because `TP-39`
is the next website story and every page built without a rendering harness is another untested
page; `TP-454` is cheapest while only two forms exist; `TP-456` blocked no development at all and
only makes every release need two manual steps.

Everything the booking flow needed is built: `TP-99` the seat lock, `TP-41` itself, `TP-100`,
`TP-101`, `TP-45` and `TP-76` all landed between 2026-12-18 and 2026-12-21. This heading said
"`TP-46`" until 2026-12-18 and "`TP-98`" until 2026-12-21, and the first of those was wrong for a
day: a session reading the heading instead of the bullets forty lines down would have built the
voucher next and hit the no-booking-to-cancel problem that re-rank exists to avoid. Authentication
was built ahead of the backlog on 2026-12-15 at the founder's request (`TP-48`, `TP-424`,
`TP-102`).
1. **Both blocking decisions were taken on 2026-12-16, so nothing here waits on a decision now.**
   - **`D19` is decided.** Per address a PostgreSQL table, per IP Cloudflare, **five failed
     attempts in fifteen minutes, locked fifteen**, cleared on success, `429` with `Retry-After`.
     Two things were wrong with the entry before: it described `rate-limit.module.ts` counting in
     memory, **a file that has never existed**, and it answered *where* to count while `TP-48`
     had already fixed *how many* — "five, per address and per IP" — which **Cloudflare cannot
     do**, because it sees the IP and the address is in the request body. `TP-93` is unblocked.
   - **`D44` is the sign-in screen.** Email and password only until `D15`; the **minimum shell**
     — a router, the sign-in route, one protected page, sign-out — not `app-shell.tsx`, whose
     tabs would lead to pages `TP-49` onward have not built. `D29` gained `react-router`: it
     named forms, server state, validation, charts, maps and i18n for these apps and **no router
     at all**. `TP-272` is unblocked.
2. **Authentication is finished.** `TP-319` and `TP-431`, the two integration tests, are **done**
   (2026-12-16); **`TP-272` the sign-in page** and **`TP-93` the limits** are both **done
   (2026-12-19)**. Between them they close all three of `TP-48`'s acceptance criteria — the first
   by `return-to.ts`, the third by `sign-in-rate-limit.int-spec.ts` — so **`TP-48` itself can
   close**, after eleven days In Progress waiting for exactly those two.
   **`TP-424` now has one sub-task open, not two.** It was closed with `TP-430` and `TP-431`
   open on purpose, the same way `TP-440` and `TP-441` were; `TP-431` landed with PR #37, so only
   `TP-430` is left — and the screen it waited on now exists, with the three components it reuses.
3. **`TP-6` the booking flow**, which is the next slice and the reason the rest exists. It is
   **eleven issues, not seven** (twelve today — `TP-424` and `TP-453` joined it later): six
   stories (`TP-42` date and travellers, `TP-43` add-ons,
   `TP-44` traveller details, `TP-41` create the booking, `TP-45` pay, `TP-47` the waitlist) and
   four tasks (`TP-370` state machines — **done 2026-12-17**, `TP-99` seat locking — **done
   2026-12-18**, `TP-100`
   Paymob behind the port, `TP-101` the webhook), then `TP-53` the confirmation email in `TP-9`,
   which is **done (2026-12-23)** and was the whole of that epic.
   **`TP-42` is done (2026-12-17); `TP-43`, `TP-44`, `TP-99`, `TP-41` and `TP-100` on
   2026-12-18.** The website can book, and the payment port exists with a fake behind it. Next
   `TP-101` and `TP-45` landed the same day, so **`TP-41`'s first acceptance criterion is
   closed**: a booking is created and confirmed after the payment webhook. **`TP-46` the
   voucher is done (2026-12-23) and `TP-47` the waitlist the same day, so `TP-6` is finished** —
   every one of its six stories and all four of its tasks are built. Criterion 2 of `TP-47` is
   open on purpose: offering a freed seat by email is `TP-78` (`UC-J03`), its own story. `UC-J01` — the job that releases an
   expired hold, which is `TP-41`'s fourth criterion — is **done (2026-12-21)**. **`UC-J01` is
   `TP-76`, not `TP-92`**: this file said `TP-92` until 2026-12-20, when building `TP-92` showed
   `TP-76` has its own "Job handler and schedule" sub-task (`TP-251`). `TP-92` is the mechanism
   `UC-J01` was written against, not the job itself.
   The epic's rank was wrong and was corrected on 2026-12-17 — see the ordering note below.
   The website can browse, filter and quote and **cannot book** — the visitor reaches the end of
   the road and stops. Everything in `TP-5` was built for this.
   - **What exists and what does not.** The read side is there: eight website endpoints including
     `GET /programmes/:slug/departures` and `/quote`, 487 stored departures (472 open, 7,540 free
     seats), and since `TP-42` the first booking page at **`/book/<slug>`**, which asks the date
     and the travellers. There is still **no write endpoint at all** and no `booking` or
     `payments` module beyond `TP-370`'s two domain files, so the page's "Continue" leads
     nowhere until `TP-44`.
   - **`TP-369` the stored quote is a prerequisite of `TP-41`** (`D31 §1` and `D7`: the browser
     never sends a total). **This file said it was "ranked after `TP-41`" and that was simply
     wrong** — checked in Jira on 2026-12-17, the order was and is `TP-98` → `TP-369` → `TP-452`
     → `TP-39` → `TP-97` → … → `TP-41`, so it is already ahead of the thing that needs it.
     Nothing had to move. (The `…` is `TP-43` → `TP-44` → `TP-99`, which the next bullet put
     there the same day.)
   - **Three issues really were in the wrong order, and were re-ranked on 2026-12-17.** `TP-41`
     creates the booking at the *end* of the flow, and it sat ahead of the two steps that come
     before it and the lock it takes hold of: the order was `TP-41` → `TP-46` → `TP-43` → `TP-44`
     → `TP-45` → `TP-47` → `TP-99` → `TP-100` → `TP-101`. It is now the dependency order —
     **`TP-97` → `TP-43` → `TP-44` → `TP-99` → `TP-41` → `TP-46` → `TP-100` → `TP-101` → `TP-45`
     → `TP-47`** — which is the order this file's own next-steps list already described. Recorded
     in `rankExceptions` in `jira-keys.json`; a rerun must not put them back.
   - **`TP-46` the voucher moved to after `TP-41`** (2026-12-17). It was the top of the backlog,
     but its third acceptance criterion — "the booking is cancelled, the voucher use is released"
     — **needs a booking**, and `TP-41` was ranked below it. Building the release path with
     nothing to release it from is how a criterion gets marked met by a test of itself.
   - **Read `D45` before `TP-45`.** The artifact holds two payment flows and `design/` holds one.
4. **Finish `TP-5` pricing**: `TP-98` is **done (2026-12-21)** — the rules read their own rows
   behind `PricingRule`, and the arithmetic deliberately did not become a strategy chain — so what
   is left is `TP-369` (the stored quote — nothing persists a quote today, so nothing guarantees
   the price a visitor saw is the price they are charged).
5. ~~**`TP-452` the photographs**~~ — **done 2026-12-22**. `TP-441`'s first acceptance criterion
   is met and `TP-440`'s cards carry real photographs.
6. ~~**Finish `TP-4`**~~ — **done.** `TP-39` landed on 2026-12-22 and `TP-97` on 2026-12-23. The
   epic that holds the programme catalogue is complete: browse, filter, the programme page, the
   home page, the site shell, destinations, the photographs, two languages, two currencies, and
   the schedule and departure generation underneath them.
7. **`TP-85`'s server.** The code is **on `main`** (PR #39); what is left is a VPS, five DNS
   records for the hosts plus **three more for email** (`D15`), the certificate choice, two
   database users and five GitHub secrets — the eight steps in `infra/README.md`, none of which
   is code. The `deploy` workflow runs on every merge today and **fails at its first step with a
   message naming the missing secrets**, which is the intended behaviour until a server exists. Until then Sprint 2's three QA sub-tasks
   and `TP-351`, `TP-446` and `TP-451` cannot close, and no story can meet the Definition of
   Done's first line, "every acceptance criterion passes on staging".
8. **Start the D27 legal track**, which runs for months in parallel.

**Done: the `tourpass-contract` MCP server is approved** (2026-12-15) and answers — three
read-only tools over `openapi/website.json`.

**On permissions, settled 2026-12-11:** a section's permissions arrive with the module that
owns it, version by version — not all sixteen at once. Only the features `v1.0.0` builds get
codes, because a permission no route can ask for is a permission nobody can test. `seed-db.json`
keeps the full nine-by-sixteen grid, and `pnpm db:seed` projects it onto whatever permissions
exist through `allows()`, so each module's codes are granted the moment it lands.

**`v1.0.0`'s scope was confirmed by the founder on 2026-12-15: the website, the customer
dashboard and the admin dashboard — and no agent portal.** That is what `v1.0.0` already held, so
nothing moved between versions. The arithmetic, counted from `docs/backlog/backlog.json`:

| | Epics | Stories |
|---|---|---|
| Website | `TP-4` 7, `TP-5` 2, `TP-6` 7, `TP-13` 4 | **20** |
| Customer dashboard | `TP-7` 4, `TP-8` 6 | **10** |
| Admin dashboard | `TP-10` 3, `TP-11` 9, `TP-12` 10 | **22** |
| Shared | `TP-9` email | **1** |
| | | **53** |

The fuller client dashboard is `v1.1.0` (15 stories) and the agent portal is `v1.2.0` (19) —
neither is in scope. `TP-1`, `TP-2`, `TP-3` and `TP-14` carry tasks, not stories.

**`TP-7` has four stories, not three.** This file said three (sign in, see the booking, see the
invoice) until 2026-12-15. The fourth is `UC-B16` reset a forgotten password, which `D38` added on
2026-12-11 and this file was never corrected for. **`TP-7` is finished**: `TP-48` sign in,
`TP-425` the reset, `TP-49` the trip itself and `TP-51` the invoice, which closed it on
2026-12-26. (This file said the fourth was "`TP-50`, the invoice" and it is `TP-51`; `TP-50` is
paying the balance, in `TP-8`.)

**Nothing is left on the "find out, not decide" list.** `index.html` was the last entry and was
answered on 2026-12-15 (see "How to read the prototype"): it is the entry shell that runs the
other four parts, and its bulk is an older published snapshot of the same database the seed
carries.

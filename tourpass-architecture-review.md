# Architecture playbook

A reusable reference for building a product like TourPass: a transactional web product with a
public site, several signed-in portals, money, and a team that will grow.

**How to read it.** Every section states a decision, the reason, and the cost. Where TourPass
made a choice, it is marked as a worked example — copy the reasoning, not the answer. Where
something is a trap, it says so and shows the code that avoids it.

**What it is not.** It is not a record of what TourPass has decided. That is
[`docs/DECISIONS.md`](docs/DECISIONS.md), and where the two disagree, the register wins.

---

## 0. The three questions to answer before any folder exists

Most structure arguments are really unanswered product questions. Answer these first; each one
changes the data model, and changing them after real records exist is a live-data migration.

| # | Question | Why it is structural |
|---|---|---|
| 1 | **Who are the audiences, and can one person be two of them?** | A customer who is also an agent is either one row with two roles or two rows that link. Decide before either table grows |
| 2 | **Is it one company, or many?** | Multi-tenancy puts a tenant id on nearly every table and a filter on nearly every query. Adding it later is a rewrite; carrying it when nobody needs it is a tax on every line |
| 3 | **Do "versions" mean releases or plans you sell?** | `v1`, `v2` as releases are git tags. As subscription plans they are entitlements in the database. Totally different systems, same word |

A fourth, for anything that takes money: **what currencies, and when?** Enabling one currency at
launch is a business decision; writing code that can only ever hold one is an engineering mistake
that costs a rewrite. Build the multi-currency path, enable one.

---

## 1. The shape

```
repo/
├── backend/                  its own package.json, lockfile, turbo.json
│   ├── apps/api/             one deployable: the API and the worker
│   └── packages/             config, shared
│
├── frontend/                 its own package.json, lockfile, turbo.json
│   ├── apps/
│   │   ├── website/          the public site (server-rendered)
│   │   └── dashboards/       every signed-in portal, built once per portal
│   └── packages/             config, ui, shared, api-client
│
├── infra/                    Dockerfiles, compose, reverse proxy, smoke tests
├── docs/                     decisions, plan, diagrams, the file tree
└── seed/                     data the seed script loads
```

### One repository, two workspaces

**Decision:** backend and frontend are separate pnpm workspaces in one git repository, each with
its own lockfile. The only thing crossing between them is a generated API contract.

**Why not one workspace:** a single lockfile means a frontend dependency bump can change what the
backend installs. Two lockfiles mean the two halves move independently and a Docker build for one
never installs the other's packages.

**Why not two repositories:** the contract would have to be published and versioned, and a change
that spans both sides would need two pull requests that must land in order.

**The cost, stated plainly:** `pnpm install` twice, and a change touching both sides is one commit
in one repository but two installs on a fresh machine.

### One app per runtime, not per audience

This is the mistake most worth avoiding, and the one this project made and corrected.

TourPass began with four frontend apps: a Next.js site and three Vite dashboards. The three
dashboards were, in every way that cost anything, the same application: the same React, the same
Vite, the same TypeScript settings, the same shell. Each carried its own `package.json`,
`tsconfig.json`, `vite.config.ts`, `eslint.config.mjs` and `.env.example`. A change to any of
those was a change made three times.

**The rule:** split applications by **runtime**, not by audience.

| Runtime | Why it is its own app |
|---|---|
| Server-rendered site | Runs a Node server, needs SEO, has its own router and build |
| Static single-page app | Ships files, no server, different build entirely |

Audiences inside the same runtime are **portals in one app**:

```
apps/dashboards/src/portals/{client,agent,admin}/
```

### But keep the outputs separate

One source tree, **one build per portal**:

```bash
vite build --mode agent     # dist/agent, carrying no client or admin code
```

Each portal is deployed to its own hostname. This is the part people drop, so here is exactly
what each half buys:

| What | What it buys |
|---|---|
| **Separate hostnames** | Session isolation. A cookie on `admin.example.com` cannot be read by script on `app.example.com`, whatever the bundle contains |
| **Separate builds** | Customers never download staff code; staff code is never published to the public internet; deploying one portal does not restart the others |

A common claim is that separate origins make separate builds unnecessary. Half true: cookie
isolation comes from the hostname. But with one bundle on three hostnames, anyone can download
the admin dashboard and read it — the endpoint names, the permission names, the internal labels.
That is a map handed to an attacker, and every customer pays for it in bytes.

Since the source is already one tree, separate builds cost one extra line in a script.

**How one shell serves three builds.** `index.html` carries a placeholder, and a plugin replaces
it before the bundler reads the file, so the entry module — and therefore the whole import graph —
is decided per build:

```html
<script type="module" src="/src/portals/%PORTAL%/main.tsx"></script>
```

```ts
function portalShell(portal: Portal): Plugin {
  return {
    name: 'portal-shell',
    transformIndexHtml: {
      order: 'pre',                                   // before the bundler parses the HTML
      handler: (html) => html.replaceAll('%PORTAL%', portal),
    },
  };
}
```

**Verify it, do not assume it.** Grep each bundle for text only another portal has:

```
dist/client → "client dashboard": 1   "agent dashboard": 0   "admin dashboard": 0
```

---

## 2. Backend: a modular monolith

One deployable, divided inside along two axes.

```
apps/api/src/
├── main.ts          the API process
├── worker.ts        background jobs, same modules
│
├── portals/<portal>/<feature>/    HTTP only: controllers, DTOs, guards
├── modules/<domain>/              the rules, and the tables they own
└── platform/                      plumbing: config, database, events, jobs, http, auth
```

**Portals** are the shape of the API each audience sees. **Modules** are where a rule lives, once.
**Platform** is everything technical that carries no business meaning.

### The four rules that make it hold

1. **Portals hold HTTP only.** No database client, no rules. A portal translates a request and
   calls a module.
2. **A rule lives in exactly one module.** If admin and client both cancel a booking, they call
   the same command. Two copies drift the day one is fixed.
3. **A module is reached only through its `index.ts`.** Reaching into its files ties the caller
   to how it is built today.
4. **Modules never import portals, and there are no cycles.**

These are worth nothing unwritten. Enforce them:

```js
// .dependency-cruiser.cjs
{
  name: 'portals-no-prisma',
  severity: 'error',
  from: { path: '^src/portals/' },
  to: { path: '(^|/)(@prisma/client|prisma)(/|$)|^src/generated/prisma' },
}
```

### Do not layer every module the same

A common piece of advice is to give every module `application/`, `domain/`, `infrastructure/` and
`presentation/`. Resist it for small modules; the folders cost more to navigate than they explain.
Start with commands, queries and rules, and add structure when a module earns it.

And note the trap in that advice: putting `presentation/controllers/` **inside a module** puts the
HTTP layer in two places and quietly kills rule 1. Controllers belong to portals.

### The worker

Same codebase, different entry point, different process. It imports the modules it needs, not all
of them. It exists so a slow job — an email, a report, a webhook retry — never sits inside an HTTP
request.

---

## 3. Data: the decisions that bite

Splitting the schema into one file per module is right and cheap. It is also the least important
decision on this page. The ones below cause real damage when they are made late.

### Money

**Never a float. Always an integer in the smallest unit, plus a currency.**

```prisma
totalMinor  Int       // 125000 = 1,250.00
currency    String    @db.Char(3)
```

A `Float` column for money loses cents at scale and compares wrong. Storing a currency next to
every amount is what lets a second currency arrive as a settings change rather than a rewrite —
even when the business enables exactly one at launch.

### Time

- **Store and compute in UTC.** Always.
- **Display in the user's zone.** Only at render.
- **A date is not a timestamp.** A trip that departs on 3 March departs on 3 March in every time
  zone. Use `date`, not `timestamptz`, or the trip moves for somebody.

```prisma
createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamptz(3)
departsOn   DateTime  @db.Date
```

Test the rules measured in hours — cut-offs, holds, reminders, free cancellation — **with the
clock set to each daylight-saving transition** in the market you serve. That is where they break.

### Translated text

If every text a user reads must exist in two languages, make that the column's shape:

```prisma
title  Json  // { "en": "...", "ar": "..." }
```

Two columns per field works until the third language. A `jsonb` object with a fallback helper does
not change the schema when one arrives.

Remember the rest of it: right-to-left pages need `dir="rtl"`, and numbers may need local digits.
That is a layout decision, not a translation one, and it is cheaper before the first screen.

### Identifiers

Prefer a time-ordered UUID (v7) over a random one: the same opacity, but it indexes well because
new rows land at the end of the B-tree instead of scattering.

### Audit

An audit table is **append-only**: a created timestamp, no updated timestamp. Its actor column
usually cannot be a foreign key, because the actor may be staff, a customer, or a background job.
Say that in a comment, or the next person "fixes" it.

### Deletion

Decide per table, before writing it: hard delete, soft delete, or archive. Cascade only where the
child genuinely has no meaning without the parent. A booking should not vanish because a customer
row did.

### Migrations

- One migration per change, reviewable.
- **Prove every migration runs from an empty database in CI.** A migration that only works against
  your laptop's database is a deploy that fails at the worst moment.
- Run them as a **separate deploy step before the new containers start**, with a database user
  that has schema rights. The application's user should not.
- For a breaking change, go **expand → migrate → deploy → contract**: add the new shape, move the
  data, ship code that reads the new shape, and only then drop the old. Each step is deployable.

---

## 4. Frontend: configuration belongs in one place

An app folder should hold what a tool genuinely requires and nothing else. For a bundled app that
is usually four things:

```
apps/dashboards/
├── index.html        the bundler's entry
├── package.json      the package manager builds its graph from this
├── tsconfig.json     the editor finds a file's settings by walking up to this exact name
└── src/
```

Everything else moves out:

| What | Where it goes |
|---|---|
| ESLint | **One** flat config at the workspace root, scoped by folder |
| Bundler config | A shared package; the app's script points at it with `--config` |
| TypeScript | A shared base; the app's file is one line |
| Environment | One `.env` at the workspace root where the tool supports it |

**Why `tsconfig.json` cannot move.** The editor's language service finds a file's configuration by
walking up to the nearest file with that exact name. Rename it or move it to the root and the
terminal still typechecks while the editor stops resolving path aliases. One line is the price of
working autocomplete:

```json
{ "extends": "@acme/config/tsconfig/vite.json" }
```

**`${configDir}` is what makes that one line possible** (TypeScript 5.5+). It resolves against the
config that extends, not the one that defines, so the shared file can own `paths` and `include`:

```json
{
  "compilerOptions": {
    "baseUrl": "${configDir}",
    "paths": { "@/*": ["${configDir}/src/*"] }
  },
  "include": ["${configDir}/src/**/*.ts", "${configDir}/src/**/*.tsx"]
}
```

**Why `package.json` cannot move.** The workspace manifest is how the package manager discovers
packages, builds the dependency graph and creates links. Without one, a workspace dependency never
resolves and `--filter` has nothing to filter. It also keeps a genuine boundary: an app that does
not declare a dependency physically cannot import it, which no lint rule can match.

### Inside the app

```
src/
├── platform/      plumbing every portal uses: api client, env, auth, routing, providers, i18n
├── modules/       domain pieces more than one portal shows
└── portals/<portal>/
    ├── main.tsx       starts the framework, nothing else
    ├── router.tsx
    ├── core/layout/   this portal's shell
    └── features/<feature>/
        ├── index.ts      the only way in
        ├── api.ts
        ├── hooks/ pages/ components/
```

Mirror the backend's names. If the backend has `portals/admin/bookings`, the frontend has
`portals/admin/features/bookings`. A screen and its endpoints are then always found in the same
place, by name, with no index to consult.

**`main.tsx` and the root component are two files on purpose.** One starts the framework and
touches the DOM; the other is the top of the component tree. Different concerns, and the first is
never tested.

**What goes in `platform/` versus a portal:** does more than one portal need it? Sessions, yes —
every portal has a signed-in user. Permission checks, usually not — a staff permission matrix is
the admin portal's business, and putting it in the shared folder invites the other portals to grow
a dependency on something they do not have.

### Shared packages

```
packages/
├── config/      lint, TypeScript, formatter, bundler  — the configuration no app repeats
├── ui/          buttons, inputs, tables  — look, no business meaning
├── shared/      formatting, i18n, hooks  — logic, no UI
└── api-client/  generated per portal from the API contract
```

**The test for where something goes:** if it knows what a *booking* is, it belongs to a feature.
If it would make sense in a different product, it belongs in a package.

**Do not add a fourth shared place.** One repo with `packages/ui`, `packages/shared`, `src/modules`
**and** `src/shared` is a repo where nobody knows where the button lives.

**Generate the API client, never hand-write it.** The server's contract is the source; a hand-kept
copy of request and response types is a second source that silently drifts. Fail CI when the
generated client differs from the committed one.

---

## 5. Boundaries, enforced

Rules nobody can break by accident are worth more than rules in a README.

```js
const portals = ['client', 'agent', 'admin'];

const common = [
  { group: ['@/portals/*/features/*/*'], message: 'Import a feature through its index.' },
  { group: ['**/apps/*/src/**'],         message: 'Apps do not import each other.' },
];

export default [
  { files: ['**/*.{ts,tsx}'], rules: restrict(common) },

  // inside a portal: the other portals are out of reach
  ...portals.map((portal) => ({
    files: [`apps/dashboards/src/portals/${portal}/**/*.{ts,tsx}`],
    rules: restrict([...common, {
      group: portals.filter((o) => o !== portal).map((o) => `@/portals/${o}/**`),
      message: 'A portal never imports another portal: they are built and deployed separately.',
    }]),
  })),
];
```

Four rules worth enforcing on any project of this shape:

1. A feature is used only through its `index.ts`.
2. A file inside a feature uses relative imports **inside that feature only**.
3. A portal never imports another portal.
4. An app never imports another app; a link to one is a plain URL.

**Test the rules.** Write a deliberate violation, confirm the build fails with a message that says
*why*, then revert. A boundary rule nobody has seen fire is a boundary rule that may not work.

---

## 6. Authentication and authorization

### Where each piece lives

| Piece | Backend | Frontend |
|---|---|---|
| Session | `platform/auth/` issues and verifies the cookie | `platform/auth/` asks the API who is signed in |
| Permissions | the identity module **refuses the request** | `can()` **hides the button** |
| If removed | the system is **exposed** | the system is **safe**, the interface is ugly |

> The backend is the lock. The frontend is the sign on the door.

Anyone can open developer tools and make `can()` return true. They will see the buttons, and every
click will come back 403.

### The rules

- **Sessions as rows in the database, not stateless tokens**, unless you have a reason. Any
  instance serves any request, a deploy signs nobody out, and a session can be revoked the moment
  it needs to be. The cost is a lookup per request and a job to delete expired rows.
- **The cookie is `httpOnly`.** The browser never reads it. The frontend asks the API who the
  actor is; it does not parse a token.
- **Scope the cookie deliberately.** A cookie set on the parent domain is sent to *every*
  subdomain. Host-only cookies — no `Domain` attribute — are what keeps a staff session off the
  customer's origin. This is the control; the separate hostname only works because of it.
- **Check the permission, then check the scope.** `booking.update` does not mean *any* booking.
  Ownership is a second check, and it is the one people forget.
- **Never branch on a role name in code.** `if (user.role === 'ADMIN')` scatters policy across the
  codebase. Declare the permission the route requires and let one place decide.
- **Reject cross-origin writes on the admin surface.** No wildcard CORS; verify the `Origin`
  header exactly and fail closed when it is unset in production.
- **Add a content security policy.** A separate hostname does not help against script running on
  that same hostname. Output encoding, CSP and trusted types do.
- **Serve user-uploaded files from a different registrable domain**, not a subdomain. Subdomains
  are same-site, and same-site is enough to matter for cookies.

---

## 7. Jobs and events

**Put the queue in the database you already run, until you have a reason not to.**

The usual answer is Redis plus a queue library. The reason to prefer a Postgres-backed queue is
not "one less service" — it is that **an event can be published in the same transaction as the
work that caused it**. A booking cannot be saved while its confirmation event is lost, and no
event is ever emitted for work that rolled back.

With a separate queue service you need an outbox table to get the same guarantee, which is the
database-backed queue you were avoiding, plus Redis.

Revisit it when several instances need a shared cache or a cross-instance channel. Not before.

Whatever you choose: retry with backoff, a dead-letter queue, and jobs that are safe to run twice.

---

## 8. Running it

### One command, and one tier

```bash
docker compose up                      # everything
docker compose --profile backend up    # database, storage, mail, API, worker
docker compose --profile frontend up   # the apps
```

Compose profiles do this. **The catch:** there is no way to mark a profile as the default, so the
bare command needs `COMPOSE_PROFILES=all` in `.env` — which makes copying `.env.example` the first
step of setup rather than something you do when a port clashes. A `--profile` flag on the command
line overrides the file, so all three forms work regardless.

### Mount source, not dependencies

Bind-mount `src` only. Dependencies stay inside the container, because the host's are built for
the host's platform. The honest cost: **changing a dependency means rebuilding the image.** The
alternative — mounting `node_modules` — fails the moment two services race to seed the same volume.

### Local stand-ins for paid services

A mail catcher and an S3-compatible store in the dev stack mean nothing leaves the machine and
nobody needs an account to run the project.

### A smoke test that proves the stack is alive

A request collection, run from the terminal or a GUI, that asks each part the one question that
proves it works: the API answers with its name and version, each app serves its page, the stand-ins
are reachable.

**This is not a formality.** On its first run against TourPass it found that none of the three
dashboards was reachable in Docker: the start command passed `-- --host`, the package manager
forwarded the `--` as an argument, and the bundler swallowed the flag — so it bound localhost
inside the container while the published port reached nothing. Containers up, ports mapped,
`docker compose ps` healthy, and nothing worked. No other check would have caught it.

Assert something only a working import chain produces — a constant exported by a shared package
appearing in rendered HTML — so a broken workspace link fails in the terminal, not in a browser.

---

## 9. Continuous integration

Run on every pull request, and make them required:

| Check | Catches |
|---|---|
| Lint, typecheck, build, format | the ordinary |
| **Boundary rules** | the architecture decaying quietly |
| **Contract check** | a generated client drifting from the server |
| **Migrations against an empty database** | a migration that only works on your laptop |
| Unit, integration, end-to-end | behaviour |

Build images in CI and have the server **pull the tag CI tested**. A server that builds its own
copy is running something no check ever saw.

---

## 10. Versioning: three different things

Do not let one word cover three systems.

| | What it is | Where it lives |
|---|---|---|
| **Product release** | what ships to users: `1.2.0` | a git tag and a changelog |
| **API version** | the contract: `/api/v1/...` | a route prefix |
| **Package version** | an independently released library | its own manifest |

They move at different speeds. A product release rarely needs a new API version.

**One codebase that keeps evolving.** Never `v1/` and `v2/` folders holding copies of the product.
Old releases live in tags, not in directories.

**Raise the API version only for a breaking change**, and when two versions run together, share
the services and the rules — separate only the controllers, DTOs and mappers. Copying a domain
because a contract changed is how one product becomes two.

---

## 11. Process, briefly

Three habits that hold a structure together better than any folder layout.

**A decision register.** One file, one entry per decision: context, the decision, what it costs,
and the follow-ups applied in the same change. Add an entry rather than editing a settled one, so
the reasoning survives. Mark the open ones **Open** — an unanswered question written down is worth
more than a guess written in code.

**One source per generated thing.** Diagrams, the backlog and the file tree each come from one
source and a script. Edit the source, rerun the tool, never hand-edit the output. The moment a
generated file is edited by hand, every generated file becomes suspect.

**A plan in vertical slices.** Each sprint ends with a working flow on a staging environment, not
with a finished layer. A sprint that delivers "the database layer" delivers nothing anyone can
look at.

Two smaller ones that pay for themselves:

- **Normalize line endings** with a `.gitattributes` on day one. Without it, a mixed-platform team
  sees dozens of files marked modified with no content change, and real diffs get lost in them.
- **Write a snapshot of what exists** next to the plan of what is intended, generated from the
  version control index. "146 files of a planned 1,752" is a fact; "mostly done" is not.

---

## 12. Do not scaffold the plan

The strongest temptation once a structure is agreed is to create all of it: every folder, every
placeholder file, the whole tree in one commit.

Do not.

| | |
|---|---|
| **Open questions become guesses** | Files written against an undecided question get rewritten when it is answered |
| **An empty file lies** | A tree of placeholders cannot tell you what works. A folder holding one marker file says honestly: the shape is agreed, the code comes with its work |
| **Restructuring gets expensive** | This project changed its frontend structure twice in one day. With 1,600 placeholder files that is a week, not an afternoon |

The structure document **is** the plan. Files arrive with the work that needs them.

---

## 13. Checklist for a new project

**Before the first folder**

- [ ] Audiences listed, and whether one person can be two of them
- [ ] One company or many
- [ ] Releases or plans
- [ ] Currencies: which are enabled, and which the code must be able to hold
- [ ] Time zones, and which fields are dates rather than timestamps
- [ ] Languages, and whether any is right-to-left
- [ ] What counts as personal data, and the law that governs it

**Foundation**

- [ ] Workspaces, package manager, task runner
- [ ] Shared config package: lint, TypeScript, formatter, bundler
- [ ] One lint config per workspace, scoped by folder
- [ ] Boundary rules written **and tested with a deliberate violation**
- [ ] Docker with profiles, and local stand-ins for paid services
- [ ] CI: lint, types, build, format, boundaries, migrations from empty
- [ ] `.gitattributes`
- [ ] Decision register started, with the open questions already in it

**Before the first feature**

- [ ] Schema conventions fixed: ids, money, time, translated text, audit, deletion
- [ ] Error shape, request ids, configuration validated at startup
- [ ] Sessions, cookie scope, permission model
- [ ] API contract generated, client generated from it, drift fails CI
- [ ] A smoke test that proves a running stack

**Never**

- [ ] A float for money
- [ ] A local timestamp in the database
- [ ] A role name branched on in code
- [ ] A business rule that exists only in the frontend
- [ ] A secret anywhere but a server environment variable
- [ ] A generated file edited by hand

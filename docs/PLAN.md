# Build plan

How TourPass gets from an empty repository to a product with real customers.

Rewritten 2026-11-27. The previous version split the work into **layers** (database, then rules, then API, then screens), which contradicts `SDLC.md`: *"Each sprint ends with working software on staging, not with finished layers."* This version splits the work into **vertical slices** — the same epics that are already in Jira as `TP-1` … `TP-32`.

**Read first:** `CLAUDE.md` (the rules), `DECISIONS.md` (what is settled and what is not), `INFRASTRUCTURE.md` §6 (where files go), `SDLC.md` (how a story moves).

**This plan is live in Jira.** The backlog is ranked in the phase order below, so the top of the backlog is always the next thing to build, and `TP Sprint 1 — Foundations` (sprint id 6) already holds Phase 0. A change to the phase order here has to be re-ranked in Jira — see `CLAUDE.md` → Work process.

---

## Two tracks, running at the same time

Neither waits for the other. Only the launch waits for both.

| Legal track (D27) | Technical track |
|---|---|
| Lawyer consultation: which licence, how long, what capital | Everything below |
| Company formation, commercial registration, tax card | |
| Ministry of Tourism licence | |
| Paymob merchant account, USD confirmation (D26), bank account | |

**The legal track is the critical path to launch, not the code.** It takes months and it starts now. Of the 32 epics only `TP-14` depends on it — the other 31 are built, tested and demonstrated meanwhile against `FakeGateway` (D28).

---

## Before the first line of code

| | What | Why |
|---|---|---|
| 1 | Settle **D12** (UTC everywhere) | It changes how every date is stored and compared |
| 2 | Settle **D13** (sessions in Postgres) | It changes auth and the load balancer |
| 3 | Settle **D16** (migrations run in CI, not at startup) | It changes the deploy pipeline |
| 4 | Settle **D29** (library choices) if that entry is written | Stops two features picking two different chart libraries |
| 5 | Generate **`test/golden/prototype-quotes.json`** (D17) | Pricing cannot be verified without it |

Item 5 is the one that is easy to skip and expensive to skip. Generate it from the prototype before porting any pricing rule.

---

## The phases

Sprints are two weeks (`SDLC.md` §1). **The sprint counts below assume one developer working full time.** Halve the working hours and double the calendar. They are a shape, not a promise — velocity is measured after three sprints and the plan is corrected then.

### Phase 0 — Foundations · Sprint 1

**Epics:** `TP-1` Foundations, `TP-2` Database and seed, `TP-3` Platform services

The two workspaces with their own lockfiles, Docker Compose (Postgres, MinIO, Mailpit), CI running on every PR, a staging server that deploys on merge, and the module boundary rules enforced by lint. Then the Prisma schema for the MVP tables and a seed that loads the prototype data with one command. Then the platform layer: config validation, error shape, events, jobs, idempotency, rate limiting, logging, health, sessions.

**Done when:** `pnpm dev` starts everything locally, CI is green, staging answers `/health` with a version number, and `pnpm db:seed` loads the prototype's counts exactly.

**Why these three together:** nothing after this can be demonstrated without all three. It is the only phase that ends without a customer-visible feature, and it must not be allowed to grow beyond one sprint.

---

### Phase 1 — The product can sell · Sprints 2–5

This phase ends with a visitor booking a trip and paying. It is the heart of the business and it is built in dependency order.

| Sprint | Epic | Ends with |
|---|---|---|
| 2 | `TP-5` Pricing and quotes | The quote API returns **exactly** the prototype's numbers for every row of the golden file |
| 3 | `TP-4` Programme catalogue | A visitor browses, filters and reads programmes on staging, in English and Arabic, with live departures |
| 4–5 | `TP-6` Booking and deposit payment | A visitor completes the four booking steps and pays through `FakeGateway`; seats are held and cannot be oversold |

**Pricing goes first on purpose.** It is the rule set most likely to be ported subtly wrong, it has a reference to check against (D17), and every screen after it displays its output. Getting it wrong late means repricing live bookings.

`TP-6` is the only two-sprint epic in the MVP: it carries the seat lock (`SELECT … FOR UPDATE`), the idempotency key, the payment webhook and the waitlist. Its integration test for two people buying the last seat at the same moment (`seat-lock.int-spec.ts`) is part of the definition of done, not a follow-up.

---

### Phase 2 — The customer is looked after · Sprints 6–7

| Sprint | Epic | Ends with |
|---|---|---|
| 6 | `TP-9` Email notifications, `TP-7` Client sign-in and trips | The customer receives a confirmation in their language, signs in with a link or OTP, sees the trip and downloads the invoice |
| 7 | `TP-8` Balance, cancellation and holds | Reminders go out, balances are paid, cancellations follow the saved policy, unpaid holds release their seats, payments reconcile with the gateway |

After Phase 2 the full money lifecycle works end to end: hold → deposit → reminder → balance → cancellation → refund. This is the point at which the product could take real money, if the company existed.

---

### Phase 3 — The business can be run · Sprints 8–12

Until here the catalogue comes from the seed. This phase is what lets staff run TourPass without a developer.

| Sprint | Epic | Ends with |
|---|---|---|
| 8 | `TP-10` Admin sign-in, staff and roles | Staff sign in with 2FA, see only what their role allows, and every change is audited |
| 9–10 | `TP-11` Admin programme management | A planner builds, prices, schedules and publishes a programme, with revisions and a publish checklist |
| 11–12 | `TP-12` Admin bookings, customers and money | Staff search and export bookings, book for a phone customer, change dates, cancel, refund, record manual payments, issue invoices and manage vouchers |

`TP-10` comes first because the other two are meaningless without permissions — and permissions retrofitted onto finished screens is the most common way an admin panel leaks data.

**Start entering real programmes during sprint 10**, not after launch. Content takes longer than anyone expects: photos, day descriptions, policies, prices and their Arabic translations.

---

### Phase 4 — Launch readiness · Sprint 13+

**Epics:** `TP-13` Website content and settings, `TP-14` Launch readiness

Content pages and company settings editable without a deploy. Then: security review, load test with k6 before the season (Egyptian tourism peaks October to April), backups with a **tested** restore, monitoring and alerts, the legal pages written and reviewed, and the real Paymob account swapped in for `FakeGateway`.

**This phase cannot complete until the legal track does.** Everything else in it can be finished and waiting.

**Launch gate — none of these is optional:**

- [ ] Company registered, tourism licence issued (D27)
- [ ] Paymob live account, USD processing confirmed (D26 open item 1)
- [ ] Webhook signature verification tested against a forged payload (D18)
- [ ] A restore drill actually performed, and timed (D23)
- [ ] SPF, DKIM and DMARC on the sending domain (D15)
- [ ] Privacy policy and terms reviewed by a lawyer (D14)
- [ ] Staging holds no real personal data
- [ ] Rate limiting live at the edge (D19)
- [ ] `FakeGateway` provably cannot start in production (D28)

---

## After the MVP

The later versions are epics in Jira and are refined to stories only when they are next (`SDLC.md` §3). In recommended order:

| Version | Epics | Why this order |
|---|---|---|
| `v1.1.0` Client dashboard | `TP-15` … `TP-19` | Serves customers you already have. Reviews feed the catalogue's ratings, which help sell. |
| `v1.2.0` Agent dashboard | `TP-20` … `TP-23` | Agents bring bookings. This is the first version that grows revenue rather than serving it. |
| `v1.3.0` AI | `TP-24` … `TP-26` | A differentiator, not a foundation. Needs a daily budget cap before it is switched on (D25). |
| `v1.4.0` WhatsApp and marketing | `TP-27`, `TP-28` | **Start Meta business verification during the MVP** (D24) — the approval queue is weeks long. |
| `v1.5.0` Loyalty and insights | `TP-29` … `TP-32` | Last, because it optimizes a business that must already be working. |

Reconsider the order after launch with real data. If agents turn out to drive most bookings, `v1.2.0` moves ahead of `v1.1.0`.

---

## How one story is actually done

The loop, per `SDLC.md`:

1. The story meets the Definition of Ready (clear criteria, no open decision blocking it).
2. One branch: `feat/TP-123-<topic>`.
3. Sub-tasks in order: domain → module → portal → frontend → automated test → **QA on staging**.
4. One PR with the issue key; CI must be green; the OpenAPI contract check must pass.
5. Merge deploys to staging. QA happens **there**, not on a laptop.
6. Done means the Definition of Done in `SDLC.md`, not "it works on my machine".

**Rules that are easy to break under pressure, and most expensive to fix later:**

- A business rule is ported from the prototype **as a tested function first**, then its screen is built. Never the reverse.
- Prices come out of the pricing module. The browser never sends a total.
- No Prisma and no business rules in `portals/`.
- Every text a traveller reads exists in English and Arabic from the first commit, not in a translation sprint at the end.
- 390px wide, visible focus, a label on every control — checked per story, not audited at the end.

---

## What would make this plan wrong

Written down so it can be noticed early:

| Risk | Signal | What changes |
|---|---|---|
| The licence takes a year, or is refused | The first lawyer consultation | Operate under a licensed agency (D27, question 3), or stop |
| Paymob cannot process USD | Merchant onboarding | D26 reopens; pricing may move to EGP, and the multi-currency paths already built are what make that survivable |
| Pricing does not match the golden file | Sprint 2 | Stop and fix. Everything downstream shows these numbers. |
| One developer is slower than one sprint per epic | Velocity after sprint 3 | Re-plan with the real number. Do not cut testing or the Arabic. |
| Content is not ready at launch | Sprint 10 | Start entering programmes earlier; it is not a developer task |

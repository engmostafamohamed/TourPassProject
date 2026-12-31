# Decisions

The decision register for TourPass. One entry per decision that is not obvious from the code.

**How to use it**

- Every entry has a stable id (`D1`, `D2`, …). Reference it from commits, Jira issues and other docs.
- **Status** is one of:
  - `Decided` — settled; build to it.
  - `Open` — a recommendation is written, but nobody has accepted it yet. **Do not build the affected part until it is decided.**
  - `Needs outside advice` — open, and the answer comes from an accountant, a lawyer or a provider, not from us.
- Never delete an entry. When a decision changes, add a new entry and mark the old one `Superseded by Dn`.
- **Follow-ups** lists what else must change when the entry is accepted. Apply them in the same change (see CLAUDE.md).

**Index**

| id | Decision | Status |
|---|---|---|
| | **Part A — settled** | |
| D1 | Paymob instead of Stripe | Decided |
| D2 | pg-boss instead of Redis + BullMQ | Decided |
| D3 | Admin dashboard on Vite + Refine, not Next.js | Decided |
| D4 | VPS + Docker Compose instead of Vercel | Decided |
| D5 | Four frontend apps instead of one `apps/web` | Decided |
| D6 | One OpenAPI contract per portal | Decided |
| D7 | The server stores prices and departures; the browser never sends a total | Decided |
| D8 | Components are imported into Jira as `comp-*` labels | Decided |
| | **Part B — open** | |
| D9 | National ID and the domestic rate | Narrowed by D26 — agent KYC only |
| D10 | Pricing currency and the exchange rate | Deferred by D26 — applies when a 2nd currency is enabled |
| D11 | Egyptian e-invoicing (ETA) | **Needs outside advice — highest risk** |
| D12 | Time zone and daylight saving | Decided |
| D13 | Where the session is stored | Decided |
| D14 | Server location and cross-border data transfer | Needs outside advice |
| D15 | Transactional email provider | Decided |
| D16 | When database migrations run | Decided |
| D17 | The golden price file | Decided |
| D18 | Paymob integration scope and webhook verification | Open |
| D19 | Rate limiting across instances | Decided |
| D20 | Arabic text search | Open |
| D21 | Passport and KYC file handling | Open |
| D22 | Admin dashboard network exposure | Open |
| D23 | Backups and restore drills | Open |
| D24 | WhatsApp Business onboarding lead time | Open |
| D25 | Numbers still written as examples (SLO, RPO/RTO, AI budget) | Open |
| D26 | USD is the only currency on the platform | **Decided — two items still open** |
| D27 | Legal entity and tourism licence | **Open — launch blocker** |
| D28 | Payment gateway during development | Decided |
| D29 | Library choices | Decided |
| D30 | Build sequence: vertical slices, not finished layers | Decided |
| D31 | Three design rulings: quote store, state machines, invoice submission port | Decided |
| D32 | Every use case is a story from the start; sub-tasks wait for refinement | Decided |
| D33 | Docker is how TourPass runs, locally and in CI | Decided |
| D34 | The three dashboards are one app, built once per portal | Decided |
| D35 | Can one person be a customer and an agent at once? | Open |
| D36 | Customer sign-in is email only; no SMS | Decided |
| D37 | A permission is a code; a level ranks it | Decided |
| D38 | A customer gets a password, at the end of booking | Decided |
| D39 | One session middleware and two shared guards, not a guard per portal | Decided |
| D40 | The backend resolves modules the way Node does | Decided |
| D41 | What writes the logs, reports the errors and answers `/health` | Decided |
| D42 | Which commit messages are refused, and who cuts a release | Decided |
| D43 | Four rulings before the first price is computed | Decided |
| D44 | The sign-in screen, which the prototype does not have | Decided |
| D45 | `geoPay`: payment by the visitor's location | **Decided — deferred, revisit with D26** |
| D46 | Where the job queue lives, and who installs it | Decided |
| D47 | What an unpaid hold costs, and what asking the provider is worth | Decided |
| D48 | An unpriced child takes a seat | Decided |
| D49 | What a stored quote promises, and what happens when it cannot keep it | Decided |
| D50 | The enabled currencies are a settings row; `v1.0.0` ships two languages | Decided |
| D51 | One shape for "which input was wrong" | Decided |
| D52 | What a voucher is in `v1.0.0` | Decided |
| D53 | A confirmation is a call inside the transaction, not an event | Decided |
| D54 | A forgotten password is a six-digit code, and what a refusal may say | Decided |
| D55 | A trip is reached by reference **and** customer, and a refusal says nothing more | Decided |
| D56 | One invoice per booking, numbered from a counter row, and submitted outside its own transaction | Decided |
| D57 | A credit note is its own series, and an invoice is read on screen as well as downloaded | Decided |
| D58 | A balance is paid from the account that owes it, and all of it at once | Decided |
| D59 | A refund is the window or a tier, taken out of the newest payment first | Decided |
| D60 | The website is server-rendered per request, so a client component may read the search | Decided |
| D61 | A payment difference is an audit row, and the provider's figure is what was paid | Decided |
| D62 | A staff sign-in is two steps, the TOTP secret is really encrypted, and five wrong passwords lock the account | Decided |
| D63 | Nobody may grant a role that reaches further than their own, and an invitation is the only way in | Decided |
| D64 | The activity log is paged by cursor and has no total, and its filters live in the address | Decided |
| D65 | A programme saves as a whole form against its own version, and records its own audit row | Decided |
| D66 | A day is numbered by its position, a photograph is uploaded before it is listed, and the policy keeps the prototype's own field names | Decided |
| D67 | A departure carries its own version, a seat floor is read inside the transaction, and the waitlist is a queue nobody is given a number in | Decided |
| D68 | The prototype does have a sign-in screen, and the auth pages wear it | Decided |
| D69 | The website's own corners and shadows, measured from its half of the prototype | Decided |
| D70 | The written pages are rows, not strings, and six routes draw them with one component | Decided |
| D71 | An enquiry is a row the team is emailed about, and the website is a browser origin | Decided |
| D72 | A payment term left empty is the company's, and a preview prices rules nobody has saved | Decided |
| D73 | Publishing is a checklist, a revision and one command; nothing has to be revalidated | Decided |

---

# Part A — settled

These were decided when the prototype was handed over. They are listed so nobody re-opens them by accident.

## D1 — Paymob instead of Stripe

**Status:** Decided

Stripe does not onboard companies registered in Egypt. Paymob is the payment gateway.

It sits behind a `PaymentGateway` port, so the booking rules never name a provider and a second gateway can be added without touching them.

## D2 — pg-boss instead of Redis + BullMQ

**Status:** Decided

Background jobs run on pg-boss, a queue that lives inside the same PostgreSQL database.

This is not only "one service less to run". Because the queue is in the same database, an event is published **in the same transaction** as the work that caused it. A booking cannot be saved while its confirmation event is lost, and no event is ever sent for work that was rolled back. Redis would need an outbox table to get the same guarantee.

Redis is reconsidered at the Scale stage (see `INFRASTRUCTURE.md` §2), when several API instances need a shared cache and a cross-instance publish channel.

## D3 — Admin dashboard on Vite + Refine, not Next.js

**Status:** Decided

The admin dashboard is signed-in only and needs no SEO or server rendering. Refine supplies tables, forms and permission handling, which is most of an admin screen.

## D4 — VPS + Docker Compose instead of Vercel

**Status:** Decided

One VPS running Caddy, the website, the API, the worker and PostgreSQL, with Cloudflare in front and S3-compatible storage (R2) for files. Cheaper, and the growth path is written in `INFRASTRUCTURE.md` §2.

## D5 — Four frontend apps instead of one `apps/web`

**Status:** Decided

`website` (Next.js), `client-dashboard` (Vite PWA), `agent-dashboard` (Vite), `admin-dashboard` (Vite + Refine). Each app is deployed and scaled on its own, and each one only ever sees its own portal's endpoints.

## D6 — One OpenAPI contract per portal

**Status:** Decided

`backend/apps/api/openapi/<portal>.json`, one generated client per portal through orval. The frontend never imports backend code, and an app cannot call an endpoint belonging to another portal.

## D7 — The server stores prices and departures; the browser never sends a total

**Status:** Decided

The prototype takes the total from the browser and computes departures on the fly without storing them. Neither is acceptable in production:

- Every price is computed by the pricing module in the API. A total arriving from a client is ignored.
- Departures are stored as `Departure` rows and locked with `SELECT … FOR UPDATE` when seats are held, so the last seat cannot be sold twice.

The prototype's other demo shortcuts are rejected for the same reason: auto-created customer passwords (`tourpass` + phone digits) and static staff logins.

## D8 — Components are imported into Jira as `comp-*` labels

**Status:** Decided — 2026-11-26

The backlog gives every issue a list of domain modules in its `components` field. The Atlassian connector has no operation that creates Jira components, only one that reads them, so components cannot be created automatically.

Each component is imported as a label instead: `comp-booking`, `comp-payments`, and so on. `backlog.json` is unchanged — the mapping happens at import time — so the domain modules stay the single source of truth in the docs and the ERDs.

**Follow-ups:** none. If Jira components are created by hand later, the same `components` field can be applied on top of the labels.

---

# Part B — open

## D9 — National ID and the domestic rate

**Status:** Narrowed by D26 — 2026-11-26. The customer-facing half is gone; what remains is agent KYC.
**Decision owner:** the business, with legal advice

> **Update (D26).** The platform sells in USD only, so there is no EGP and therefore no domestic rate and no ID gate anywhere in the booking flow. **No national ID is collected from customers at all.** The `nid` field on `Customer` and the `resident` flag are not built.
>
> Identity documents still appear in one other place, unrelated to pricing: **agent KYC** (`idType: 'nid'`, `idLast4`, and the `nid_front` / `nid_back` documents in `UC-P02`). A commercial partner proving who they are is a legitimate and necessary use, but it is still sensitive personal data, so the storage rules below and in D21 apply to it.
>
> The rest of this entry is kept for the record and for the day a domestic rate is reconsidered.

**Context**

`design/tour-money.js` holds a rule that is easy to miss: EGP is not offered to everybody. An Egyptian resident pays a **domestic rate** instead of the tourist price, and that rate is unlocked only once a **national ID** (14 digits) has been confirmed.

Two problems come with it:

1. **Privacy.** A national ID is sensitive personal data under Egypt's Personal Data Protection Law No. 151 of 2020. Storing it brings obligations: a lawful basis, explicit consent, encryption, a retention period, and a deletion path.
2. **Fraud.** A national ID is not a secret. Anyone can find a valid-looking number and claim the resident price. Validating the number's checksum proves nothing about who is using it.

**Options**

| Option | What it means |
|---|---|
| A. Store a hash only | Keep `sha256(national_id + pepper)` and a `residency_verified` flag. Never store the number itself. Duplicate use is still detectable because the same number produces the same hash. |
| B. Store the encrypted number | Full number, encrypted at the column level. Needed only if the number must be shown back to staff or to an auditor. |
| C. Drop the ID gate for the MVP | Staff grant the domestic rate manually after checking a document on a call, and record who approved it. |
| D. Drop the domestic rate from the MVP | One price for everyone at launch; add the domestic rate later. |

**Recommendation: C for the MVP, moving to A.**

The ID gate is self-service fraud protection that does not actually protect anything. Manual approval by staff is slower but honest, needs no sensitive data at launch, and removes a whole class of legal obligation from the first release. Move to A when the volume makes manual approval impractical.

**Whatever is chosen, the number itself is never stored in plain text and never leaves the server.**

**Follow-ups if the domestic rate changes:** the pricing module and its tests, the booking screens that show currency, `docs/DATA-MODEL.md`, the pricing ERD, and the stories under epic TP-5 (Pricing and quotes).

## D10 — Pricing currency and the exchange rate

**Status:** Deferred by D26 — 2026-11-26. Not cancelled: every rule below applies the moment a second currency is enabled.
**Decision owner:** the business

> **Update (D26).** USD is the only currency enabled at launch, so no customer sees a converted price today and there is no rate to approve or margin to set **right now**.
>
> The multi-currency capability is still being built, and enabling EGP for Egyptian customers is an expected future step. **Build the rate-freezing and margin behaviour into the pricing module now** — retrofitting it into a live booking flow later is far more expensive than carrying it from the start.
>
> Two places where an exchange rate exists even today: the accounts (an Egyptian company's invoices carry an EGP equivalent, see D11) and any future EGP payout (D26, open item 2).

**Context**

Prices are authored in **USD** (`design/tour-money.js`: "Prices are authored in USD; everything else is derived at display"). EUR and EGP are shown using a rate from settings — the prototype ships `usdEgp: 48.6`. Paymob settles in **EGP**.

So a customer sees a number in EGP, pays in EGP, and our price list is in USD. Three questions have no answer yet:

1. **Where does the rate come from?** A hand-edited setting, or a provider refreshed by the daily job (`UC-J09 Refresh exchange rates`)?
2. **When is it frozen?** If the rate moves between the deposit and the balance payment, which rate applies to the balance?
3. **Who carries the movement?** If EGP weakens 5% between booking and departure, the margin is gone.

**Recommendation**

- The rate used is **frozen into the booking** at the moment of booking, stored next to the amount and the currency, exactly as `INFRASTRUCTURE.md` §4.7 already requires. The balance is charged at the booking's frozen rate, not today's.
- The daily job refreshes the rate from a provider, and a **staff member approves a move larger than a set threshold** before it takes effect, so a bad feed cannot reprice the catalogue.
- The displayed EGP price carries a **margin of 2–3%** over the raw rate to absorb normal movement. The margin is a setting, not a constant in code.

**Still needs a decision:** the rate provider, and the margin percentage.

**Follow-ups:** the pricing module, `Booking` fields in `docs/DATA-MODEL.md`, the pricing ERD, and the story for UC-J09.

## D11 — Egyptian e-invoicing (ETA)

**Status:** Needs outside advice — **deferred by D27**. There is no registered company and no tax registration yet, so the question cannot be answered. Ask it as part of the D27 consultation, and re-open this entry the moment the tax card exists.
**Decision owner:** the company accountant

**Context**

Egypt's Tax Authority runs a mandatory electronic invoicing system for registered businesses. The prototype issues its own invoices (`invoice-kit.js`, and the seed data carries a tax id: `512-334-118`), and the backlog has an `invoicing` module and `UC-S17 Issue invoices and credit notes` — **with no mention of ETA anywhere**.

If TourPass is a registered company selling in Egypt and ETA submission applies to it, then issuing our own PDF is not enough: each invoice has to be signed and submitted to the ETA portal, and the returned UUID stored.

**What to do**

Ask the accountant one question this week: *does TourPass have to submit its sales invoices to the ETA e-invoicing system, and from which date?*

- **If no:** record that here with the date and move on.
- **If yes:** this is a new epic, not a task. It brings a signing certificate (and the hardware or service that holds it), a submission client with retries, storage of the returned UUID on every invoice, credit-note handling, and a reconciliation report. It is a launch blocker, because invoices start on the first real booking.

**Follow-ups if required:** a new epic in `docs/backlog/source.mjs`, the invoicing ERD, `docs/DATA-MODEL.md`, and a `v1.0.0` scope review — the epic is not currently budgeted.

## D12 — Time zone and daylight saving

**Status:** Decided — 2026-12-03, as recommended below.

**Context**

Egypt reintroduced daylight saving time in 2023: clocks move forward in late April and back in late October. Several TourPass rules are measured in hours:

- The booking **cut-off** before a departure.
- The **hold** on unpaid seats (`expire-holds.job.ts`).
- **Balance reminders** a set number of days before departure.
- The **free cancellation window** (`policy.freeH`, 24 hours by default).

If any of these is computed in local time, then twice a year a "48 hours before" window is really 47 or 49 hours. A booking closes an hour early, or a reminder goes out at 3am.

**Recommendation**

- **Every calculation is in UTC.** `timestamptz` columns, UTC arithmetic, no exceptions.
- **Cairo time is a display concern only** — applied when rendering, never when deciding.
- Trip dates stay `date` with no time zone: a departure on 12 March is 12 March everywhere.
- Add an automated test that runs the cut-off and reminder rules across both 2027 DST transition dates.

**Follow-ups (applied 2026-12-03):** `docs/INFRASTRUCTURE.md` §4.1 now states the rule and names the DST test; `docs/SDLC.md` §6 lists the daylight-saving case in the testing ladder. The availability and notifications modules carry it when they are written (epics `TP-4`, `TP-8`, `TP-9`).

## D13 — Where the session is stored

**Status:** Decided — 2026-12-03. Sessions are rows in PostgreSQL.

**Context**

`INFRASTRUCTURE.md` §3.1 records a project decision not to use a stateless-server design, and states the two consequences: the load balancer needs sticky sessions, and **users must sign in again whenever a release is deployed or an instance fails**.

In the first months there will be frequent deploys. Every deploy signs out every customer who is signed in, including anyone part-way through a booking.

**Options**

| | Session in process memory (current) | Session row in PostgreSQL |
|---|---|---|
| Load balancer | Needs sticky sessions | Any instance serves any request |
| On deploy | Everyone is signed out | Nobody notices |
| Instance failure | Those users are signed out | Served by another instance |
| Cost | None | One indexed read per request (sub-millisecond) |

**Recommendation: store sessions in PostgreSQL.** It removes the sticky-session requirement and the sign-out-on-deploy problem at once, and the cost is a primary-key lookup. Sessions are then just another table the `iam` module owns, with a scheduled job deleting expired rows.

**Follow-ups (applied 2026-12-03):** `INFRASTRUCTURE.md` §3.1 — the stateless note and the sticky-session requirement are gone, and the growth diagram no longer carries them; `CLAUDE.md` says sessions are rows. The session tables were already in the ERDs (`CustomerSession`, `AgentSession`, `StaffSession` in `erd-agents`, `erd-system` and the customer ERD), so no model change was needed. The Caddy configuration landed with the staging setup `TP-85`. **The expiry-cleanup job is done with `TP-92`** (`expire-sessions`, daily at 03:20 UTC, `D46`) — not with `TP-95` as this line expected: `TP-95` wrote `SessionService.deleteExpired` and tested it, and nothing ran it on a schedule until pg-boss existed. An expired row was never honoured in the meantime, so the sweep is a table that stops growing and not a hole that was open.

## D14 — Server location and cross-border data transfer

**Status:** Needs outside advice

**Context**

The VPS provider and region are not named anywhere. Two forces pull in opposite directions:

- **Latency.** Frankfurt or Amsterdam is roughly 60–80ms from Egypt and well supplied by cheap providers. A local Egyptian host is faster but the market is smaller.
- **Law.** Egypt's PDPL No. 151/2020 restricts transferring personal data outside Egypt. Cloudflare R2 and a European VPS both mean customer data — names, passports, phone numbers — is stored abroad.

**What to do**

Ask the lawyer: *may TourPass store customer personal data on servers outside Egypt, and under what conditions (consent wording, a licence, a data transfer agreement)?*

Most answers are workable with the right consent text and contracts; the point is to know the condition before signing a two-year hosting contract, not after.

**Recommendation pending the answer:** a European region (Frankfurt or Amsterdam) with a written transfer basis, Cloudflare in front for latency, and the consent text reviewed by the lawyer.

**Follow-ups:** `INFRASTRUCTURE.md` §2, the privacy policy content in the CMS, and the consent fields in the `customers` module.

## D15 — Transactional email provider

**Status:** Decided — 2026-12-17, as recommended below.
**Decided by:** the founder
**Related:** D36 (email is the only channel at launch), D38 (a customer gets a password at the end of booking), D44 (the sign-in screen is password-only until this entry), D19 (a locked-out customer's only way back in is a reset email), `TP-103` (the email outbox), `TP-53` (UC-B14), `TP-425` (UC-B16)

**Decision: Resend in production. Staging sends to Mailpit and can reach nobody.**

`INFRASTRUCTURE.md` listed "Resend, Brevo or Amazon SES" without choosing.

Resend, because the thing that actually costs days here is an approval queue and it has none. Amazon SES is roughly twenty times cheaper per message and starts every new account in a **sandbox that sends only to addresses already verified**; leaving it needs a review that takes days. At this volume the whole saving is a few dollars a month and the risk is discovering that review in launch week. Brevo's free tier is more generous — 300 a day against Resend's 100 — but its API is mixed in with marketing tooling we do not want and its deliverability reputation is the weaker of the two.

**Staging never sends through a provider, and that is two reasons agreeing.** `CLAUDE.md` requires that staging never holds real personal data, so staging must not be *able* to email a real person — a test booking that mails a real customer is exactly the accident this prevents. Independently, Resend's free tier verifies **one** domain, so putting a second environment on a real provider would cost the Pro plan by itself. `docker compose` already runs Mailpit; staging points at it and every message it "sends" is readable in a web page. This also means the three **QA on staging** sub-tasks can check *that* an email was produced and what it said, which is what they are for, without a domain existing.

**The port and its two adapters**

`platform/mail/mail.client.ts` declares `MailClient`, and the adapter is chosen by configuration:

| Adapter | Where | How |
|---|---|---|
| `ResendMailClient` | production | One `POST https://api.resend.com/emails` with `fetch` |
| `SmtpMailClient` | development, CI, staging | `nodemailer` to Mailpit |

**No `resend` package.** Sending is a single POST with a JSON body and a bearer token; the package wraps that in a dependency to keep current. This is D41's ruling applied again — `nestjs-pino` and `@nestjs/terminus` were both declined because the thing each wrapped was already here or was ten lines. `nodemailer` **is** taken, because Node has no SMTP client and that is not ten lines. Both rows are in D29.

**What this entry does not decide, and what will still catch us**

- **The sending domain's DNS.** SPF, DKIM and DMARC must exist before the first real email or booking confirmations land in spam. That is work on a real domain, not code.
- **Resend cannot verify a domain behind Cloudflare's proxy.** A proxied record does not resolve to what the check reads, so verification simply never completes. This is the same trap as `TP-85`'s certificate, where Caddy cannot finish an ACME challenge behind the orange cloud — in both cases the records involved must be DNS-only.
- Resend allows 72 hours of propagation before it marks a domain failed, so **the domain is added the day the domain exists**, not the day the first email is written.

**Follow-ups**

1. D29 gains `nodemailer`, and records the `resend` package as declined. — *applied 2026-12-17*
2. `infra/README.md`'s prerequisite list gains the sending domain's three DNS records, beside the five it already names. — *applied 2026-12-17*
3. `TP-103`'s "done when" names the port, the two adapters and the Mailpit rule, and the mail variables (`MAIL_TRANSPORT`, `MAIL_FROM`, `RESEND_API_KEY`, `SMTP_URL`) arrive with it. They are deliberately **not** added to `env.schema.ts` now: a validated variable nothing reads is a setting that can rot without a test noticing. — *open, with `TP-103`*

## D16 — When database migrations run

**Status:** Decided — 2026-12-03, as recommended below.

**Context**

Nothing says who applies migrations. The tempting shortcut is to run them when the application starts. With more than one API instance that is a real hazard: two instances start at the same moment and both try to change the schema.

**Recommendation:** migrations run as **a separate deploy step, before the new containers start**, from the CI job, using a database user that may change the schema. The application's own database user has no schema rights (`INFRASTRUCTURE.md` §4.6 already asks for this split).

Combined with the expand → migrate → contract rule already in §4.5, this makes a rolling deploy safe: the old code keeps working against the new schema while it drains.

**Follow-ups (applied 2026-12-03):** the "done when" of `TP-83` (CI) and `TP-85` (staging deploy) now names the migration step and the two database users, in `docs/backlog/source.mjs` and in Jira. The workflow files themselves are written inside those tasks.

## D17 — The golden price file

**Status:** Decided — 2026-12-03, as recommended below.

**Context**

CLAUDE.md requires that our prices match `test/golden/prototype-quotes.json`. **That file does not exist yet.**

Pricing is the part of the prototype most likely to be ported subtly wrong — child pricing, single supplements, seasons, tiers, vehicle costs, deposits. Without a reference the error is only found when a customer is charged.

**Recommendation:** before any pricing code is written, generate the file from the prototype itself: run `progx.quote()` over a matrix of programmes × dates × traveller mixes × add-ons and write the results. The ported implementation must then reproduce every row exactly.

It is task `TP-90` under epic `TP-2` (Database and seed), in Sprint 1, and a prerequisite for every story of `TP-5` (Pricing and quotes) in sprint 2.

**Follow-ups (applied 2026-12-03):** `TP-90`'s "done when" now states the matrix it must cover and that no pricing code starts before it, in `docs/backlog/source.mjs` and in Jira. The test path was already recorded in `docs/SDLC.md` §6. The task sits in `TP-2` rather than `TP-5` because it is generated from the prototype, not from our pricing module, so it belongs with the seed work that runs first.

## D18 — Paymob integration scope and webhook verification

**Status:** Open — **the account part is blocked by D27**; a merchant account needs a registered company. The integration itself is built against the sandbox and `FakeGateway` meanwhile (D28), and the webhook signature rule below applies from the first line of code, not from launch.

**Context**

"Paymob" is decided (D1); what we actually integrate is not. Paymob offers card payments, mobile wallets (Vodafone Cash and others) and instalments (ValU), and each is enabled separately on the merchant account.

**Recommendation for the MVP:** cards plus mobile wallets. Wallets are how a large share of Egyptian customers pay, and leaving them out costs bookings. Instalments can wait until there is volume to negotiate with.

**Non-negotiable, whatever the scope:** the webhook **must** verify Paymob's HMAC signature before the payload is trusted. Without it the endpoint is a public URL that accepts "payment succeeded" from anyone. This belongs in the webhook's acceptance criteria, not in a developer's memory.

Also required: a test account and a live account kept strictly apart, a reconciliation job against Paymob's settlement reports (`UC-J05`), and a documented refund path (`UC-S15`).

**Follow-ups:** the acceptance criteria of the stories under epic TP-6, and the payments sequence diagram.

## D19 — Rate limiting across instances

**Status:** Decided — 2026-12-16
**Raised by:** `TP-48`'s third acceptance criterion, the one thing PR #35 could not meet
**Related:** D13 (sessions are rows), D29 (`@nestjs/throttler`), `TP-93`, `TP-48` (UC-B09), D15 (the email provider, still open), `TP-425` (UC-B16, reset a forgotten password)

### What this entry said before, and why it was wrong

It opened with "`rate-limit.module.ts` counts in the process's own memory", in the present tense. **That file has never existed.** Nothing in this repository counts anything, and `@nestjs/throttler` is named in D29 and not installed. The entry described a state the code never reached, and anyone reading it would have believed a first layer of defence was already there.

It also answered the wrong question. It asked **where** the counting happens and recommended Cloudflare. But `TP-48` already fixes the numbers — "given five wrong attempts, then further attempts are rate-limited **per address and per IP**" — and **Cloudflare cannot count per address.** It sees the IP; the email is in the request body. So the recommendation covered half of one criterion and the other half had no home.

### Decision

| | |
|---|---|
| Per **email address** | A table in PostgreSQL. Correct across instances from the first day |
| Per **IP** | Cloudflare Rate Limiting at the edge, as this entry always recommended |
| Threshold | **5 failed attempts in 15 minutes**, per address and per IP separately |
| Penalty | **Locked for 15 minutes.** A fixed window, not a growing one |
| Reset | The counter is cleared the moment a sign-in succeeds |
| Response | `429` → `RATE_LIMITED`, with `Retry-After` in seconds |

**Why PostgreSQL and not the process's memory.** This entry's own objection to a counter table was that it "puts a write on the hot path of every request". That is true of general API rate limiting and false of sign-in: a person signs in a few times a day, not a few times a second. The write is on a cold path, and in exchange the count is right whether one instance runs or four. The alternative — `@nestjs/throttler` in memory — is correct today and **wrong silently** the moment a second instance starts, which is the exact failure this entry was opened to prevent.

**Why a fixed 15 minutes and not a growing lockout.** A growing penalty has to store the lockout's own stage, not just the attempts, and it can hold a real customer out for an hour. **Resetting a forgotten password sends an email, and `D15` is open**, so today a locked-out customer has no way back in but to wait. Fifteen minutes is a wait; an hour is a support ticket for a business with no support desk yet. Revisit when `TP-425` (UC-B16) can actually send.

**Why the response says `Retry-After`.** The form has to be able to say *how long*. Without it the only honest message is "try again later", and a customer who waits 30 seconds and is refused again reads that as broken rather than locked.

### What this does not cover

`TP-93` also rate-limits **OTP, booking and contact**. Those thresholds are set with the features that own them, each one on its own issue, because a booking attempt and a sign-in attempt are not the same risk. This entry fixes the mechanism and sign-in's own numbers.

**Follow-ups**

- A `sign_in_attempts` table owned by the `customers` module, with a pg-boss job that deletes rows past their window. — *table **done** with `TP-93` (`20261219183232_sign_in_attempts`); the sweep **done** with `TP-92` (`expire-sign-in-attempts`, hourly, `D46`). The window was always enforced by the query, so the limit was correct before the sweep existed; what it adds is a table that stops growing — and, because the rows are hashes of addresses people typed into a public form, one that stops holding them past the window they are read in (Law 151 of 2020).*
- `@nestjs/throttler` installed for the per-IP layer in development and CI, where Cloudflare is not in front of anything. — ***done** with `TP-93`*
- The Cloudflare rule, and a note in `INFRASTRUCTURE.md` §3.5. — *§3.5 done with `TP-85`; the rule itself needs the server*
- `TP-48`'s `it.todo` in `customer-sign-in.int-spec.ts` becomes a real test. — ***done** with `TP-93`: `sign-in-rate-limit.int-spec.ts`, 11 tests*
- `RATE_LIMITED` gains `Retry-After` on `ApiProblemResponses` and in the contract. — ***done** with `TP-93`: the header is set by `ProblemDetailsFilter` from `details.retryAfterSeconds`, so every future limit gets it without touching a controller*
- Caddy must hand the API the visitor's real address, or a per-IP limit counts the whole internet as one. — *done with `TP-85`: `trusted_proxies` plus `TRUST_PROXY_HOPS=1`*

**Open item 1 — five per IP locks out a shared office, and the founder has to choose (raised by `TP-93`, 2026-12-19).**
This entry sets the same number for both layers: five failures in fifteen minutes, per address *and* per IP. Per address that is right — it is one account, and the person who owns it is the one typing. Per IP it is a different thing: an office, a hotel, a university or any carrier-grade NAT puts hundreds of people behind one address, and **one person's five typos then locks every one of them out of signing in for fifteen minutes.** TourPass sells to travellers, who are very often on hotel Wi-Fi.

It is built exactly as this entry says — the default is 5 — and made configurable (`RATE_LIMIT_IP_MAX`, `RATE_LIMIT_IP_WINDOW_MINUTES`) rather than silently raised, because the number is a decision and not a detail. What has to be decided is the production figure for the Cloudflare rule, where the realistic answer is a much larger per-IP allowance (a flood is thousands, not six) with the per-address limit left to do the account protection. **Nothing is blocked today:** the per-address table is the layer that actually defends an account, and Cloudflare does not exist until there is a server (`TP-85`).

## D20 — Arabic text search

**Status:** Open

**Context**

`INFRASTRUCTURE.md` §4.3 specifies `tsvector` and `pg_trgm` for English and Arabic search. PostgreSQL ships no Arabic text-search configuration, so `to_tsvector` gives Arabic no stemming and no normalization. Practically:

- `أحمد`, `احمد` and `إحمد` are three different words.
- `القاهرة` and `قاهرة` do not match.
- Text with diacritics does not match the same text without.

A visitor searching `الاقصر` would not find `الأقصر`.

**Recommendation:** normalize Arabic before indexing and before querying, in one shared function:

- `أ إ آ ٱ` → `ا`
- `ة` → `ه`
- `ى` → `ي`
- `ؤ ئ` → `و ي`
- strip diacritics and the tatweel `ـ`
- strip the leading `ال` for matching purposes

Store the normalized form in its own column, index it with `pg_trgm`, and keep the original for display. This covers the catalogue and the city guide comfortably. Elasticsearch stays out of scope (`INFRASTRUCTURE.md` "Later, only when needed").

**Follow-ups:** a normalization helper in the shared backend package with its own tests, a normalized column on searchable tables, and the story for UC-W12 (Site search, epic TP-32).

## D21 — Passport and KYC file handling

**Status:** Open

**Context**

Two flows upload identity documents: traveller passports (UC-B04, UC-A03) and agent KYC documents (UC-P02). These are the most sensitive files the platform will ever hold, and the only rule written so far is that passport numbers are encrypted.

**Recommendation**

- **Direct upload to R2 with a presigned URL.** The file never passes through the API, so a large upload cannot occupy a request worker.
- **Server-side encryption at rest**, and the object key is a random id — never the customer's name or passport number.
- **Virus scanning** before the file is accessible, through a job. Staff open these files on their own machines.
- **Private by default.** Access only through a short-lived signed URL issued after a permission check.
- **A retention period**, after which the file is deleted automatically — a passport scan has no reason to exist two years after the trip.
- **Never on staging.** Staging uses anonymized data; a real passport must not leave production.

**Follow-ups:** `docs/DATA-MODEL.md` (the media module), the storage platform service, and the acceptance criteria of the stories for UC-B04, UC-A03 and UC-P02.

## D22 — Admin dashboard network exposure

**Status:** Open

**Context**

`admin.tourpass.com` is a public hostname. Everything behind it is protected by sign-in and 2FA, which is correct, but the sign-in page itself is reachable by anyone on the internet — so it can be probed and attacked continuously.

`INFRASTRUCTURE.md` §3.1 already anticipates this: "later, the admin API can run alone and be reachable only from the office or a VPN".

**Recommendation:** put **Cloudflare Access** in front of the admin hostname from day one. It authenticates at the edge, so an attacker never reaches the application at all, and it costs nothing at this size. An IP allowlist is the simpler alternative if staff work from fixed locations.

2FA stays regardless — this is a layer in front of it, not a replacement.

**Follow-ups:** the Cloudflare configuration, and a task under epic TP-10 or TP-14.

## D23 — Backups and restore drills

**Status:** Open

**Context**

`INFRASTRUCTURE.md` §4.4 asks for daily backups with WAL archiving, off-site and encrypted, with monthly restore drills. Three things are unassigned: **where** off-site is, **who** runs the drill, and the real RPO and RTO numbers (the doc gives "e.g. 15 minutes" and "e.g. 1 hour" as examples).

**Recommendation**

- Backups go to **a different provider from the VPS**, not another folder on the same machine. A provider account problem must not take the backups with the server.
- A **restore drill once a month** onto a scratch server, with the result and timing written down. A backup nobody has restored is not a backup.
- Decide the real numbers. A reasonable starting pair for this business: **RPO 15 minutes** (at most 15 minutes of bookings lost) and **RTO 2 hours** (back up within two hours). Both must be achievable with the chosen setup — if the restore drill takes three hours, the RTO is wrong, not the drill.

**Follow-ups:** a runbook in `docs/runbooks/`, and a task under epic TP-14 (Launch readiness).

## D24 — WhatsApp Business onboarding lead time

**Status:** Open

**Context**

WhatsApp is in `v1.4.0`, late in the plan. But WhatsApp Cloud API needs Meta Business verification and per-template approval, and both are external queues measured in days to weeks, not hours.

**Recommendation:** start the Meta business verification **now**, during v1.0.0 development. It costs nothing to have it ready early, and the alternative is a finished feature waiting weeks on an approval nobody started.

**Follow-ups:** none in code. A note on epic TP-27 that onboarding starts early.

## D25 — Numbers still written as examples

**Status:** Open

Several numbers in `INFRASTRUCTURE.md` are written as illustrations and have never been decided:

| Number | Written as | Needs |
|---|---|---|
| Availability SLO | "e.g. 99.9%" | A real target, with what happens when it is missed |
| Booking API latency | "e.g. p95 under 500 ms" | A real target to alert on |
| RPO / RTO | "e.g. 15 minutes / 1 hour" | See D23 |
| AI budget | "daily limits per visitor and for the whole platform" | Actual figures, per visitor and per day, in settings |

The AI one is the most urgent of these: the Claude API is a per-token cost reached through a public chat box on the website. Without a hard daily cap in settings — not in code — one bad day is an unbounded bill.

**Follow-ups:** `INFRASTRUCTURE.md` §3.6, the settings module, and the AI stories under epic TP-24.

## D26 — USD is the only currency on the platform

**Status:** Decided — 2026-11-26. Two items below are still open.
**Decision owner:** the business
**Supersedes:** D10. **Narrows:** D9.

**Decision**

**USD is the only currency enabled at launch.** Prices are authored, displayed and charged in USD. EUR and EGP are not offered to customers.

**The multi-currency capability is kept, not deleted.** Egyptian customers paying in EGP are a likely future step, so adding a currency must be **a settings change, not a rewrite**. Concretely:

| Kept | Not enabled at launch |
|---|---|
| Money stored as minor units **plus a currency column**, everywhere | Any currency row other than USD |
| The currency table, the stored rate, and `UC-J09 Refresh exchange rates` | The currency switcher in the UI (hidden while one currency is enabled) |
| Conversion and rounding logic, with tests | — |
| The rate frozen onto each booking (see D10) | — |

So `UC-J09` and `UC-W07` both stay in the catalogue. `UC-W07`'s acceptance criteria say it plainly: with one currency enabled no switch is shown; enabling a second makes it appear **with no code change and no deploy**.

**What is genuinely not built**

- The `gated` mechanism that came with EGP in `design/tour-money.js`, and with it the **domestic rate** and the **national ID gate** (D9). No `nid` field and no `resident` flag on `Customer`.
- **Important:** re-enabling EGP later does **not** bring the domestic rate or the ID gate back with it. A currency and a pricing policy are two different things. Reintroducing the domestic rate would be a new decision, and D9's analysis is the starting point for it.

**Open item 1 — can Paymob charge in USD? (blocking; cannot be asked until D27)**

Two different currencies appear in a card payment, and only one of them matters here:

| | What it is | Consequence |
|---|---|---|
| **Processing currency** | The amount and currency actually charged to the cardholder | This is what the customer **agreed to**. It must match what the website showed. |
| **Settlement currency** | What arrives in our bank account a few days later | Affects our margin, not the customer's experience. |

| Processing | Settlement | Verdict |
|---|---|---|
| USD | USD | ✅ Ideal — no conversion anywhere |
| USD | EGP | ✅ **Acceptable** — the customer is charged exactly $500; Paymob converts on the way to our account. A cost, not a defect. |
| EGP | EGP | 🔴 **The failure case** — the customer sees `$500` and their statement says `24,500 EGP`. The number they agreed to is not the number charged, the price changes with the rate, and it produces disputes and chargebacks. |

So the requirement is precise: **processing must be in USD.** Settlement in EGP is a business cost we can accept.

If processing in USD turns out to be impossible, this decision has to be revisited — obtain a USD-enabled account, add a second gateway for foreign cards, or show both amounts prominently before the customer confirms.

**This question cannot be asked yet:** it needs a merchant account, which needs a registered company (D27). Ask it during onboarding. Egyptian tourism companies commonly hold USD-enabled accounts, so the likely answer is yes — but it must be confirmed, not assumed.

The five questions to put to Paymob at that point:

1. Can our merchant account **process card payments in USD**, so the cardholder is charged the exact USD amount shown on our website?
2. What **settlement currency** options exist — USD to a USD bank account, or EGP only? If EGP, what rate and conversion fee apply?
3. Which payment methods support USD processing — cards only, or wallets too?
4. What are the fees for USD transactions, and are international cards priced differently?
5. What documents are needed to enable USD?

**Open item 2 — agent payout currency — answered 2026-11-26**

Agent commissions are earned in USD and **paid out in USD**, credited to the agent's account in USD.

`design/tp-store.js` supports five payout currencies (`USD, EGP, EUR, SAR, AED`). As with customer pricing, the capability is kept and only USD is enabled at launch: a payout record still carries a currency and a frozen rate, so enabling EGP payouts later is a settings change.

Known trade-off: an agent holding an EGP bank account receives USD, and their own bank converts it at that bank's rate, so the conversion cost sits with the agent. Revisit this entry if agent recruitment in Egypt proves difficult.

The rate frozen onto each payout batch follows the same rule D10 describes for bookings.

**Open item 3 — a note, not a decision: the accounts still see EGP**

Selling in USD does not remove EGP from bookkeeping. An Egyptian company's invoices and tax filings carry an EGP equivalent at the official rate on the invoice date. This lives in the invoicing module, not in pricing, and is part of D11.

**Who the customers are**

At launch this targets foreign travellers. Egyptian-issued cards charged in USD can hit the cardholder's foreign-currency limit or be declined outright, so selling to Egyptian residents realistically needs EGP.

That is a stated future intention, not a hypothetical — which is exactly why the capability above is kept rather than deleted. Enabling EGP should then cost a settings change and a Paymob configuration, not a rewrite of pricing.

**Follow-ups**

| What | Change |
|---|---|
| `docs/DATA-MODEL.md` | Drop `nid` and `resident` from `Customer`. **Keep** the currency table, the stored rate, and the currency column on every money field. |
| `docs/backlog/source.mjs` | Done 2026-11-26: `UC-W07`'s criteria now state that one enabled currency hides the switch, and enabling a second reveals it with no deploy. `UC-J09` and `E30` unchanged. |
| `docs/diagrams/tools/model.mjs` | No change. `UC-W07` and `UC-J09` keep their names and scope. |
| Pricing module | Multi-currency code paths, with tests. One enabled currency in the settings seed. |
| `CLAUDE.md` | Money rule updated to name USD as the only **enabled** currency. |

Open item 1 can still change the launch currency. It cannot change the capability, which is built either way.

## D27 — Legal entity and tourism licence

**Status:** Open — launch blocker. Opened 2026-11-26.
**Decision owner:** the founder, with a lawyer or a company-formation office
**Blocks:** D11, D18, D26 open item 1, and epic TP-14.

**Context**

As of 2026-11-26 TourPass has no registered company; the founder operates as an individual. Software is not the constraint. Three things can only be obtained by a registered and licensed business:

1. **A Paymob merchant account** — Egyptian payment gateways require commercial registration and a tax card.
2. **A business bank account**, and a USD one for D26.
3. **The right to sell tour packages at all.**

**The licence question**

Selling tour packages in Egypt is a regulated activity. Travel agencies are licensed by the Ministry of Tourism under Law 38 of 1977 in categories A, B and C, and the category that permits selling tours and transport carries requirements on capital, premises and a qualified manager.

**This file is not legal advice.** The point it records is this: the licence is the **longest-lead item in the project and the only one that can make finished software unusable**. Everything else in this register is a choice between options. This one is a gate.

**Questions for the lawyer, in this order**

1. Which licence category covers selling multi-day tour packages online to foreign travellers, and what are its capital, premises and staffing requirements?
2. How long do formation and licensing realistically take, end to end?
3. Can we operate at first as a **sales channel for an already-licensed agency**, with bookings contracted in their name, while our own licence is in progress? What would that change in the contract, the invoice and the customer's terms?
4. Which company form fits — LLC, one-person company or sole proprietorship — given that we will want a USD account and possibly investors later?
5. What does the Personal Data Protection Law require of us as a data controller from the very first customer record? (links to D14)

**Recommendation — two tracks, in parallel, starting now**

| Legal track | Technical track |
|---|---|
| Consultation; choose the route | Sprint 1 Foundations (`TP-1`, `TP-2`, `TP-3`) |
| Formation, commercial registration, tax card | Catalogue, pricing, booking |
| Tourism licence | Full booking flow against a fake gateway (D28) |
| Paymob merchant account and USD account | Swap in the real gateway |

**Do not pause development, and do not launch before the legal track finishes.** Of the 32 epics only `TP-14` (Launch readiness) genuinely depends on this; the other 31 can be built, tested and demonstrated meanwhile.

**Follow-ups:** a task under epic `TP-14` recording the legal prerequisites as a release gate; revisit D11, D18 and D26 once the entity exists.

## D28 — Payment gateway during development

**Status:** Decided — 2026-11-26
**Depends on:** D27

No Paymob merchant account can exist until D27 completes, and no booking story can be called done without a payment step. The port that D1 already requires resolves both.

- `PaymentGateway` is the only thing the booking module ever talks to. No module imports a gateway implementation directly.
- Two implementations exist during development:
  - **`FakeGateway`** — deterministic, used by every automated test. It can be told to succeed, fail, time out, and send the same webhook twice, so the idempotency and timeout rules are tested properly rather than hoped for.
  - **`PaymobGateway`** against Paymob's sandbox, once sandbox credentials are available.
- The implementation is chosen by an environment variable.

This means the whole of epic `TP-6`, and the payment parts of `TP-8` and `TP-12`, can be **built, tested and demonstrated in full before the company exists**. Only the switch to live credentials waits on D27.

**A rule that comes with it:** `FakeGateway` must never be selectable in production. The env schema rejects it when the environment is production and the application **refuses to start**, rather than quietly accepting fake payments.

**Follow-ups:** `backend/apps/api/src/modules/payments/`, `platform/config/env.schema.ts`, and the acceptance criteria of the stories under `TP-6`.

## D29 — Library choices

**Status:** Decided — 2026-11-27

`INFRASTRUCTURE.md` names the framework-level stack (NestJS, Prisma, Next.js, Vite, Refine, Tailwind, orval, Vitest, Playwright, pg-boss, zod). `structure/structure.txt` then plans files that need a library nobody had named — `clicks-chart.tsx`, `route-map.tsx`, `rich-text-editor.tsx`, `invoice.template.tsx`, `image-processor.ts`, `totp.ts`, `egyptian-phone.ts`. Without this entry, two features pick two different chart libraries and both ship.

**Rule:** a library not listed here is not added without a new entry in this file. "It was already in the lockfile" is not a decision.

### Backend

| Need | Library | Notes |
|---|---|---|
| Database driver | `@prisma/adapter-pg` | **Not a choice: Prisma 7 refuses to connect without a driver adapter.** Added 2026-12-09 when `TP-89` became the first code to instantiate a client. It is part of Prisma, which this table already names |
| Rate limiting | `@nestjs/throttler` | The per-IP layer in development and CI, where Cloudflare is not in front of anything. **Per-address counting is a PostgreSQL table, not this** (D19, decided 2026-12-16): in-process counters are right with one instance and silently wrong with two. Named here since 2026-11-27 and **installed with `TP-93`** (2026-12-19), as one named throttler behind `IpRateLimitGuard`, imported by the portal that uses it rather than registered globally |
| Password hashing | `@node-rs/argon2` | Added 2026-12-15 with `TP-48`, the first code to hold a password. **`iam.prisma` had already promised argon2id and this table named nothing**, so the schema described an algorithm the repository did not have. Argon2id is what OWASP recommends and what the comment in the schema says; the default parameters of this package are `m=19456, t=2, p=1`, which is OWASP's floor. Not `argon2` (node-argon2): it is a node-gyp addon that compiles on install, and this repository builds on Windows for development and `node:22-alpine` in Docker — two toolchains to keep working for one hash. `@node-rs/argon2` is a Rust napi binding with prebuilt binaries for both, so nothing compiles anywhere. One hasher serves `customers` and `iam` alike, in `platform/crypto/`, rather than the `iam/infrastructure/argon2.hasher.ts` `structure.txt` planned before D38 gave a customer a password too |
| 2FA (`totp.ts`) | `otplib` | TOTP, works with any authenticator app |
| Phone numbers (`egyptian-phone.ts`) | `libphonenumber-js` | Normalizes Egyptian mobile formats to E.164 |
| Images (`image-processor.ts`) | `sharp` | Installed 2026-12-29 with `TP-56`, the first code that accepts a file rather than only putting one there. **One stored size, not several** (`D66` ruling 5): `media_assets` has a single `width` and `height`, so a second size needs a migration and a `srcset` nobody has asked for — recorded here rather than left as a row that promises more than the code does. It also **rotates to the EXIF orientation and strips every other piece of metadata**, which is why a library is right for this at all: a phone photograph carries where it was taken, and a public catalogue is no place for it (Law 151 of 2020). It needs no install script, so `pnpm-workspace.yaml` is untouched. |
| Invoice PDF (`invoice.template.tsx`) | `@react-pdf/renderer` | The planned file is already `.tsx`. **Arabic needs an embedded Arabic font** (Noto Naskh Arabic or Cairo) or the text renders as boxes — this is a known failure, not a surprise to discover at launch |
| Email templates | `@react-email/components` + `@react-email/render` (**and `react`, `react-dom`**) | Named in `structure.txt` from the start and **installed 2026-12-23 with `TP-103`**, the first code that writes an email. The two packages are what the name means in practice: the components are the table-based primitives every mail client agrees on — an email is still HTML tables and inline styles in 2026, and writing those by hand is how a message renders in Gmail and collapses in Outlook — and `render` turns one into a string. **It brings `react` and `react-dom` into the API image**, which is the honest cost: the server-rendering path is `react-dom/server`, so the backend now holds a UI library to produce HTML for a mail client. That is still cheaper than two copies of every message — `@react-email/render`'s `toPlainText` derives the text part from the HTML, so there is no second body for somebody to forget to update. `pnpm` warns that about twenty individual `@react-email/*` packages are deprecated: the project folded them into `components`, which is what is installed here, and they arrive only as its transitive dependencies. **Not MJML and not a handwritten table layout**: MJML is a second template language to compile, and the layout is the part nobody should write twice |
| Sending the email | **None** for Resend, `nodemailer` for SMTP | Added 2026-12-17 with `D15`. **This table had named how an email is written and never how it is sent.** Resend's send endpoint is one `POST` with a JSON body and a bearer token, so `ResendMailClient` uses `fetch` and the `resend` package is declined below — D41's ruling again. `nodemailer` is taken because the other adapter talks SMTP to Mailpit in development, CI and **staging**, where D15 forbids a real provider, and Node has no SMTP client. **Installed 2026-12-23 with `TP-103`.** `@types/nodemailer` lags the runtime by three majors (types 8.0.2 against nodemailer 11.1.0), which was accepted rather than worked around — the two calls this adapter makes, `createTransport(url)` and `sendMail`, have been stable for a decade, and it was checked by running it: a message rendered through React Email and delivered to Mailpit |
| Dates and time zones | `date-fns` + `date-fns-tz` | All arithmetic in UTC (D12); Cairo only for display |
| CSV export | `papaparse` | Bookings, reports, bank payout file |
| Virus scanning | **ClamAV** in its own container | For passport and KYC uploads (D21) |
| Arabic search normalization | **Written by us**, in the shared package | No library normalizes Arabic the way D20 needs; it is ~30 lines with tests |
| Running a TypeScript script | **None.** Node 22 and 24 strip types natively | `pnpm db:seed` runs `src/seed/seed.mts` straight from source. No `tsx` or `ts-node`, so there is one less thing to keep current |
| Reading the `Cookie` header | **None**, 15 lines in `session-cookie.ts` | Added 2026-12-10 with `TP-95`. Not `cookie-parser`: it is a dependency *and* an `app.use` line that has to be registered before anything reads a cookie — and when it is missing every request simply looks signed out, which is the kind of failure that reaches production. The code that writes the cookie is in the same file, so the two cannot drift. We never need signed cookies: the token's row is the proof |
| Unit tests | `vitest` | Added 2026-12-10 with `TP-95`, the first code with testable functions. Already named in `INFRASTRUCTURE.md`; `turbo.json` and `tsconfig.build.json` were written for it. Specs sit beside their code as `<file>.spec.ts`; `.int-spec.ts` is reserved for tests that need a database and is not in the unit run |
| OpenAPI document | `@nestjs/swagger` | Added 2026-12-11 with `TP-96`. **Not a choice:** it is how a Nest application describes itself, and `structure.txt` already planned `openapi.setup.ts` around it. It is part of NestJS, which this table already names. It pulls in `@scarf/scarf`, whose install script reports the install to an external service — that script is blocked in `pnpm-workspace.yaml` (`allowBuilds: '@scarf/scarf': false`) and the package then does nothing |
| Object storage (`s3.client.ts`) | `@aws-sdk/client-s3` | Added 2026-12-22 with `TP-452`, the first code to put a file anywhere. **This table named `sharp` for resizing an image and nothing for storing one**, although `INFRASTRUCTURE.md` has said S3-compatible (R2) since `D1` and `structure.txt` has planned `s3.client.ts` since the start. Chosen over the `minio` client because the bucket in production is **R2, not MinIO** — MinIO is only the local stand-in (`TP-84`) — and over hand-rolling SigV4, which is a signing algorithm nobody should write twice. Modular v3, so only the S3 client is installed. **`@aws-sdk/s3-request-presigner` is deliberately not added**: nothing needs a signed URL today, a public catalogue photograph must *not* have an expiring one, and `D21` — which is Open — is what decides how private files are served. |

### Frontend

| Need | Library | Notes |
|---|---|---|
| Server state | **TanStack Query** | orval generates hooks for it directly from the OpenAPI file |
| Forms | `react-hook-form` | With the zod schemas orval already generates per portal |
| Routing (the three Vite apps) | `react-router` | Added 2026-12-16 with `D44`. **This table named no router at all** — Refine was named for the admin portal and brings its own, so the client and agent portals had nothing, while `structure.txt` planned a `router.tsx` for each. The declarative `createBrowserRouter` form, so a route's guard is data a test can read rather than a component tree it has to render. Not TanStack Router: its draw is typed route params, and these portals' routes carry ids, not query grammars |
| Charts | **Recharts** | React-native API, works right-to-left, enough for `clicks-chart` and `funnel-chart` |
| Maps (`route-map.tsx`) | **MapLibre GL** + OpenStreetMap tiles | Free, no API key, no per-view billing. Not Google Maps |
| Rich text (`rich-text-editor.tsx`) | **TipTap** | Good RTL support; stores structured JSON, not raw HTML |
| Internationalization | `next-intl` (website), `react-i18next` + `i18next` (the three Vite apps) | The website's needs are routing-based (`/ar`), which `next-intl` handles natively. `i18next` is named here from 2026-12-19 with `TP-272`: it is the engine `react-i18next` binds React to and cannot be installed without, but this table's own rule is that a package absent from it is not added, and a peer dependency is still a package |
| Compiling `.tsx` in a test | `@vitejs/plugin-react` | **Already in this repository and not in this table**, which is the finding: `TP-272` added it to `apps/dashboards` on 2026-12-19 to compile the sign-in screen, and the rule three paragraphs up says a library absent from here is not added. Written down on 2026-12-22 with `TP-455`, which needed the same thing in `apps/website` — `tsconfig.json` there sets `jsx: "preserve"` because that is what Next.js wants, Vite will not parse it, and overriding it through `esbuild` has had no effect since Vitest moved to rolldown. Not `jsdom` and not `@testing-library/react`: these components are server-rendered, so `renderToStaticMarkup` into a string is what the visitor actually receives, and neither library is needed to read a string. Nothing here renders a component to drive it |
| Accessibility testing | `@axe-core/playwright` | Runs inside the e2e suite, so a11y is checked per story. **That suite still does not exist** — no config, no spec, and neither it nor Playwright is in any `package.json`. It was named in `INFRASTRUCTURE.md` from the start and `apps/website`'s own test config claimed it was already running, which is why nobody looked for three weeks (`TP-455`). Whatever needs a real browser — typing, submitting, following a link, a contrast check — waits for it; everything that is settled in the markup does not, and is tested today |
| Validation in the browser | `zod` | Added 2026-12-11 with `TP-96`. orval writes a zod schema per portal from the contract, and `react-hook-form` above already depended on them existing. Same library as the backend, so one grammar across both |

### Deliberately not used

| Not using | Why |
|---|---|
| A client state library (Zustand, Redux) | TanStack Query covers server state, which is almost all of it. Add one only when a real need appears, as its own decision |
| Google Maps | Billed per view and needs a key in the browser. MapLibre costs nothing at this scale |
| Moment.js | Unmaintained and large |
| `@hookform/resolvers` | Added 2026-12-19 with `TP-272`. It is the usual way to validate a `react-hook-form` with zod, and it is a dependency for fifteen lines of glue: `safeParse`, then the first problem per field in the shape the library wants. `platform/forms/zod-resolver.ts` is that, against **the contract's own generated schema**, which is what `D44` asks for. Same call the backend made for reading a cookie header. Revisit if a form ever needs nested fields — every one in this app is flat |
| An ORM other than Prisma, or a query builder alongside it | One way to reach the database |
| Elasticsearch | `INFRASTRUCTURE.md` is explicit: Postgres full-text first (D20) |
| The `resend` package | Added 2026-12-17 with `D15`. It wraps one HTTP POST. A dependency earns its place by doing something we would otherwise have to write; this one would save about fifteen lines and add a version to track, an API surface to learn and a release to follow. `nodemailer` above is the contrast — SMTP is a protocol, not a POST |

**Follow-ups:** the dependency lists in `backend/package.json` and `frontend/packages/*`, and the task under epic `TP-1` that sets up the workspaces (`TP-82`).

---

## D30 — Build sequence: vertical slices, not finished layers

**Status:** Decided — 2026-11-27
**Related:** `docs/PLAN.md`, `docs/SDLC.md` §1

A layer-first sequence was proposed: draw the full database BRD, create the whole project structure, import every package, finish the API with all of its base concerns (logging, DTOs, migrations, resources, response shape), and only then start the frontend — website, then admin dashboard, then client dashboard, with the agent dashboard in a later version.

**The first three steps are kept.** They are Phase 0 in `PLAN.md` and epics `TP-1`, `TP-2` and `TP-3` in Jira: the workspaces, the Prisma schema and seed, and the platform layer (config, error shape, events, jobs, idempotency, rate limiting, logging, sessions, OpenAPI). Nothing after them can be demonstrated without them.

**"Finish the whole API, then the whole frontend" is not kept**, for three reasons:

| Reason | Detail |
|---|---|
| Nothing is demonstrable for months | `SDLC.md` requires every sprint to end with working software on staging. A layer is not working software. |
| Integration errors surface late | Roughly forty endpoints would be written before the first screen consumes one. Response-shape mistakes would be found in bulk, and reworking them costs far more than getting them right one story at a time. |
| A complete upfront file tree is mostly empty | The structure in `INFRASTRUCTURE.md` is a target, not a scaffold to create on day one. It changes as the work proceeds, so creating it all at once produces files that are then deleted or moved. |

**Backend-before-frontend is kept, at story level.** The sub-task order inside every story is already domain → module → portal → frontend → automated test → QA on staging. That gives the focus of building the server side first without the cost of integrating everything at the end.

**Frontend order.** Website and the small client pieces (`TP-7`: sign in, see the trip, download the invoice) stay in the MVP, because without them a customer pays and then has nothing. The admin dashboard follows as three epics (`TP-10`, `TP-11`, `TP-12`), with `TP-10` first so permissions are not retrofitted onto finished screens. The agent dashboard stays in `v1.2.0`: it grows revenue rather than serving the customers already paying.

**On the database BRD:** the data design is already done — ten domain ERDs plus `erd-full` with 87 entities, and `docs/DATA-MODEL.md` with every field. What is missing is the Prisma schema itself, which is task `TP-88` in Sprint 1. A separate formal SRS is deferred: the 49 stories already carry Given/When/Then acceptance criteria, so it would restate them in another form. Write it only if an outside party (a bank, an investor, a licensing authority) asks for one.

**Follow-ups:** `docs/PLAN.md` (the phases), and the Jira backlog rank, which now follows that phase order.

---

## D31 — Three design rulings: quote store, state machines, invoice submission port

**Status:** Decided — 2026-12-02
**Related:** D7 (the browser never sends a total), D11 (ETA e-invoicing), `docs/ROADMAP.md` §9

A review of the whole product before the first commit (`docs/ROADMAP.md`) found three places where
the plan said *what* must be true but not *how*, and where the cheap moment to decide is now, before
there is live data to migrate. Each one is a day or two of work today.

### 1. The quote is stored on the server

D7 says the browser never sends a total. That stops tampering, but on its own it does not stop the
other failure: the price moving between the quote the customer read and the moment they pay. A deal
ends, a season boundary is crossed, a departure's own price is edited, and the customer is charged a
number they never agreed to.

**Decision:** a quote is saved server-side with an id and a short expiry, and the booking request
carries the id. The server re-prices and compares before charging. A difference is returned to the
customer to accept, never charged silently.

### 2. Booking and payment status live in a state machine

> **Correction (2026-12-17, while building `TP-370`). The two lists below are wrong, and the
> schema is right.** This entry was written on 2026-12-02; `TP-88` shipped the schema afterwards.
>
> | | This entry said | The schema has, since `TP-88` |
> |---|---|---|
> | Booking | `draft`, held, confirmed, completed, cancelled | held, **`pending_payment`**, confirmed, completed, cancelled |
> | Payment | `initiated`, pending, succeeded, failed, refunded | pending, succeeded, failed, refunded, **`expired`** |
>
> `draft` and `initiated` have never existed. `pending_payment` and `expired` do, and 73 bookings
> and 75 payments in the database carry those values. `docs/structure/structure.txt` also already
> wrote the real chain — `held → pending_payment → confirmed → completed | cancelled` — so this
> entry was the only place that disagreed. **The decision this section makes is unaffected; only
> its examples were stale.** What is built follows the schema, and `booking.spec.ts` and
> `payment.spec.ts` each assert their list equals the database enum, so the two cannot drift again.
>
> Two rulings came with the real lists:
> - **There is no way back from `pending_payment` to `held`.** A failed card does not un-ask for
>   the money; a retry is a new `Payment` row against a booking that is still waiting for one. The
>   seeded data agrees — all four bookings with a failed payment sit in `pending_payment`, with
>   their hold already lapsed.
> - **`expired` is not `failed`.** A kiosk code nobody paid before its time ran out is a different
>   thing from a card that was declined, and the schema has carried that distinction all along.
>
> A new error code came with it too: `PAYMENT_STATE_INVALID`. An illegal payment move means the
> provider is contradicting itself, which is worth a 409 and a look — a **repeated** event is not
> this, and `providerEventId` already ignores those (`TP-101`).

**Decision:** the allowed transitions for booking and payment are declared in
one table and applied by one function, which throws on an illegal move. Status is never assigned by
an arbitrary `if` in a command.

The rules that depend on it are already written across `UC-B13`, `UC-J01`, `UC-J06`, `UC-S14` and
`UC-S15`: a completed booking cannot be cancelled, a cancelled booking cannot be refunded twice, a
held booking becomes confirmed only through a payment event. Scattered checks are how one of those
is eventually missed.

### 3. Invoices are issued through a submission port

D11 cannot be answered until the company exists, and the answer may be that every sales invoice must
be signed and submitted to the ETA portal. Writing the invoicing module without a seam for that means
rewriting a live, legally sensitive module later.

**Decision:** invoices are issued through an internal submission port with a no-op adapter at launch,
and the yearly sequence number comes from a counter row locked in the same transaction (a sequence
derived from a count of rows produces gaps and duplicates under concurrency). If ETA submission
applies, it becomes an adapter plus the returned UUID stored on the invoice — not a rewrite. This
does not make D11 any less of a launch blocker; it only limits what it costs.

**Follow-ups (applied 2026-12-02)**

| What | Change |
|---|---|
| `docs/backlog/source.mjs` | Three tasks appended: `T29` under E5, `T30` under E6, `T31` under E12. Appended rather than inserted, because `build.mjs` numbers task refs by position and `jira-keys.json` maps those refs to issue keys |
| `docs/backlog/backlog.json`, `BACKLOG.md` | Rebuilt: 31 tasks, 371 issues |
| Jira | `TP-369`, `TP-370`, `TP-371` created and ranked beside their epics' other issues; keys recorded in `jira-keys.json` |
| `docs/ROADMAP.md` | §9 records the rulings with the rest of the system design |

---

## D32 — Every use case is a story from the start; sub-tasks wait for refinement

**Status:** Decided — 2026-12-03
**Supersedes the rule in:** `docs/SDLC.md` §3 ("only the next version is broken down to stories")
**Related:** D30 (vertical slices), `docs/ROADMAP.md`

**Context**

Until now only `v1.0.0` was broken down. The five later versions were 18 epics with a goal line each,
so 52 of the 101 use cases existed in Jira only as a phrase inside an epic description. That was
defensible while the next version was the only one being planned, and it stopped being defensible
once the whole roadmap was written out (`docs/ROADMAP.md`): scope questions, duration estimates and
"where does this use case live" all had to be answered from the docs rather than from the backlog.

**Decision**

Every use case is a story in Jira from the start, in its own version, carrying its user-story
sentence and 2 to 5 acceptance criteria. **Sub-tasks stay deferred:** a later version's story has no
sub-task layers until that version is refined.

The split is deliberate. Acceptance criteria are what planning, estimating and scoping need, and they
age slowly because they describe the business rule. Sub-tasks are an implementation plan — which
module, which portal, which screen — and they age fast, so writing 270 of them for work 6 to 18
months out would mostly produce issues that are rewritten before anyone opens them.

**What this does not change**

- Story points still wait for refinement (`SDLC.md` §9).
- Sprints still hold only what is being built now.
- The Definition of Ready is unchanged: a story enters a sprint only when its sub-tasks exist.

**Follow-ups (applied 2026-12-03)**

| What | Change |
|---|---|
| `docs/backlog/source.mjs` | 52 stories added for the later versions, each with `layers: ''` |
| `docs/backlog/build.mjs` | A story takes its epic's version instead of a hard-coded `v1.0.0`; `layers` may be empty; only a `v1.0.0` story carries the `mvp` label; a post-MVP story with sub-task layers now fails the build |
| `docs/backlog/backlog.json`, `BACKLOG.md` | Rebuilt: 101 stories, 423 issues |
| Jira | `TP-372` - `TP-423` created under their epics with their fix versions; keys recorded in `jira-keys.json` |
| `docs/SDLC.md` §3, §10 | The refinement rule rewritten |

---

## D33 — Docker is how TourPass runs, locally and in CI

**Status:** Decided — 2026-12-05
**Asked for by:** the founder, during `TP-84`
**Related:** D4 (VPS + Docker Compose), D16 (migrations before the new containers start)

**Context**

`TP-84` was written as "Postgres, MinIO and Mailpit start with one command" — containers for the
services a developer cannot install conveniently, with the apps themselves on the host. The founder
asked for something wider: **the whole product running from one command on Docker, and CI building
the images.**

That is a better fit for this project. One developer on Windows, a VPS on Linux, and a staging
server that has to behave like production: the closer those three are, the fewer problems appear
only on one of them.

**Decision**

| | |
|---|---|
| Local | `docker compose up` at the repository root starts nine containers: Postgres, MinIO, Mailpit, API, worker, website and the three dashboards |
| Images | Three Dockerfiles in `infra/docker/`, each with a `dev` stage for compose and a `runtime` stage for the registry |
| API and worker | One image, two processes; the worker only overrides the command |
| Dashboards | Built to static files and served by Caddy, so **no Node runs in production** for them. One Dockerfile builds any of the three through `--build-arg APP=` |
| CI | `docker-build.yml` builds all five images on every pull request and pushes them to GHCR on merge to `main`, tagged with the commit |
| Deployment | The server pulls the tag CI tested; it never builds its own copy |

Measured on the first build: api 61 MB, website 69 MB, a dashboard 24 MB. The runtime images carry
no build tools and run as a non-root user.

**What is deliberately not one image**

Putting the backend and the frontends in a single container was considered and rejected. They have
different runtimes (a Node server, a Next server, static files), different release rhythms and
different scaling needs — the API is what a booking rush loads, not the admin dashboard. One image
would mean redeploying everything to change a button, and shipping a Node runtime to serve files
that need none.

**The cost, stated plainly**

Only `src` folders are bind-mounted into the dev containers; `node_modules` stays inside, because
the host's are Windows builds. So adding a dependency or changing a config file means
`docker compose up --build` again. The alternative — mounting `node_modules` as volumes — was tried
first and failed: two services seeding the same volume raced over pnpm's workspace symlinks.

**Follow-ups (applied 2026-12-05)**

| What | Change |
|---|---|
| `infra/docker/`, `infra/caddy/`, `infra/compose/` | Three Dockerfiles, the dashboard Caddyfile and `compose.dev.yml` |
| `compose.yaml`, `.env.example`, `.dockerignore` | At the repository root, so the command is one line and host build state never enters an image |
| `.github/workflows/docker-build.yml` | Five images per run; push on `main` only |
| `docs/backlog/source.mjs` | `TP-84`'s "done when" rewritten to the whole stack, and the Jira issue with it |
| `frontend/apps/website/next.config.ts` | `output: 'standalone'`, which the website image needs |
| `backend/turbo.json` | `dev` and `dev:worker` now build their dependencies first — found because the API could not resolve `@tourpass/shared` in a clean container |

**Amendment — 2026-12-06: one tier at a time**

The decision above is unchanged; the stack is only easier to start in parts. Every service now
belongs to its tier's Compose profile and to `all`:

```bash
docker compose up                      # everything, as before
docker compose --profile backend up    # database, storage, mail, API and worker
docker compose --profile frontend up   # the website and the three dashboards
```

**The one cost:** the bare form now reads `COMPOSE_PROFILES=all` from `.env`, because Compose has no
way to mark a profile as the default. So `cp .env.example .env` became the first step of setup
rather than something you do only when a port clashes. A `--profile` on the command line overrides
the file, so the three forms work whatever `.env` says.

Asked for by the founder during the same sprint: working on one tier should not mean running the
other. Frontend-only is genuinely useful — the four apps render without the API, which is what
layout work needs — and backend-only is what the API and the worker need while the schema grows.

---

## D34 — The three dashboards are one app, built once per portal

**Status:** Decided — 2026-12-06
**Asked for by:** the founder, while reviewing the frontend tree
**Related:** D5 (one app per audience), D6 (one client per portal), D33 (Docker)

**Context**

`client-dashboard`, `agent-dashboard` and `admin-dashboard` were three workspace packages. They
were also, in every way that costs anything, the same application: the same React and Vite, the
same TypeScript settings, the same ESLint, the same shell. Each one carried its own
`package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.mjs` and `.env.example`, and a
change to any of those was a change made three times.

The founder read that tree and asked the right question: if the backend is a modular monolith —
one app, with `portals/`, `modules/` and `platform/` inside `src/` — why is the frontend five
folders saying the same thing?

**Decision**

The three dashboards become **one app, `frontend/apps/dashboards`, built three times.**

| | |
|---|---|
| Source | `src/platform/` (plumbing), `src/modules/` (what more than one portal shows), `src/portals/{client,agent,admin}/` — the shape `backend/apps/api/src` already uses |
| Build | `vite build --mode client` writes `dist/client`, and the same for `agent` and `admin`. One `index.html` with `%PORTAL%` in it picks the entry module, so a build never pulls in another portal |
| Deployment | **Unchanged.** Three images, three hostnames, three origins |
| Website | Stays its own app. It is Next.js and runs a server; it has nothing to share with a static build |

**What this does not give up**

The reason there were three apps was never the tooling — it was that a session on
`admin.tourpass.com` must be unreachable from `app.tourpass.com`. Three builds keep that exactly:
each image carries one portal and is served from one hostname. Verified on the first build —
`dist/client` contains no agent or admin code, and so on for the other two.

A single bundle with three routes **was rejected** for that reason: it would put all three portals
on one origin and hand any cross-site scripting bug on a customer page the staff dashboard.

**What it costs**

`--mode` now carries meaning, so `vite build` without one fails with a message saying so. The
three portals share a `node_modules` and a lockfile entry, so a dependency only one of them needs
is installed for all three — the price of one `package.json`, and a small one while the three are
this close.

**Follow-ups (applied 2026-12-06)**

| What | Change |
|---|---|
| `frontend/apps/dashboards/` | Created; `client-dashboard/`, `agent-dashboard/` and `admin-dashboard/` deleted |
| `packages/config/vite/dashboards.ts` | The three builds, the per-portal port, `publicDir` and the `%PORTAL%` shell plugin |
| `packages/config/eslint/boundaries.mjs` | A new rule: a portal may not import another portal. Features are still reached only through `index.ts` |
| `packages/config/eslint/frontend.mjs` | One flat config for the workspace; the nine per-package ESLint files are gone |
| `infra/docker/dashboard.Dockerfile` | `--build-arg APP=client-dashboard` becomes `--build-arg PORTAL=client`; the build stage builds that portal alone |
| `infra/compose/compose.dev.yml`, `.github/workflows/docker-build.yml` | The same rename; service names, ports and image names are unchanged |
| `docs/structure/structure.txt`, `docs/INFRASTRUCTURE.md` §6.2–6.3, `CLAUDE.md`, the READMEs | The tree, the portal table and the feature-folder rule |
---

## D35 — Can one person be a customer and an agent at once?

**Status:** Open
**Raised by:** an outside architecture review of the repository, 2026-12-08
**Blocks:** the shape of `customers.prisma` and the agent module, before either is built

**The question**

Today `Customer` and `Agent` are separate entities with separate sessions, separate portals and
separate hostnames. Nothing links them. The review asked whether one person may hold more than
one kind of account — a travel agent who also books a holiday for their own family with the same
email address.

**Why it has to be answered before the code**

| If the answer is | Then |
|---|---|
| **No** | What exists is right. One email, one kind of account; an agent who wants to book personally uses another address |
| **Yes** | A person is one row and the accounts hang off it, or the two stay separate and are linked. Either way it changes `customers.prisma`, the agent module and the sign-in flow |

Changing it after bookings exist means migrating live customer records, which is the kind of
migration that is cheap now and expensive later.

**Recommendation: no, not at launch.** The prototype has no such case, the MVP has no agent
portal (that is `v1.2.0`), and keeping the two apart is what keeps the sessions apart. If it is
ever wanted, the clean route is a `Person` row that both point at — which is a migration, not a
rewrite, as long as both tables keep their own id.

**A second question from the same review, answered here**

The review asked whether `v1`, `v2` and so on mean **product releases** or **subscription plans**
sold to customers (Basic, Pro, Enterprise). For TourPass they are **product releases**:
`v1.0.0` to `v1.5.0` are what ships when, they are git tags, and all 423 Jira issues are ranked
against them. TourPass sells tours, not software, so there are no plans and no entitlements.
This is written down only because the two are easy to confuse, and the answer changes the data
model if it is ever the other one.
---

## D36 — Customer sign-in is email only; no SMS

**Status:** Decided — 2026-12-09
**Asked for by:** the founder, answering a scope gap found while planning Sprint 2
**Related:** D15 (email provider), `TP-48` (UC-B09), `TP-103` (email outbox)

**Context**

`TP-48` said a customer signs in "with my email **or phone**" and named an SMS gateway among its
external systems. Nothing backed that up: no SMS task in any of the 423 issues, no provider
decision, no cost line. `CLAUDE.md` had said the opposite all along — "email in the MVP;
WhatsApp Cloud API later". A third of the story's first acceptance criterion pointed at a system
nobody had agreed to build, and Sprint 2 was about to build the story.

**Decision**

| | |
|---|---|
| Sign-in channel | **Email only.** Both the magic link and the 6-digit code arrive by email |
| SMS | **Not in the product.** Not in `v1.0.0`, and not planned for a later version |
| Second channel | **WhatsApp, in `v1.4.0`.** `LoginTokenChannel` keeps `whatsapp_otp` ready for it |

**Why not SMS**

An Egyptian sender id has to be registered before a single message can be sent, which is lead
time the MVP has no reason to spend. WhatsApp reaches this market better than SMS and is already
on the roadmap, so the second channel was never going to be SMS even later. Carrying it would
have meant a provider decision, a task, a cost line and a second delivery path to test — for a
channel the product does not want.

**What this does not change:** the one-time code itself. "Email only" is about delivery, not
about dropping the OTP. A customer can still ask for a code instead of a link.

**Follow-ups (applied 2026-12-09)**

| What | Change |
|---|---|
| `docs/diagrams/tools/model.mjs` | SMS gateway dropped as an external system and as an actor; `UC-B09` external systems now `[EML]`; `LoginToken.channel` is `email_link, whatsapp_otp`; the notification channel enum drops `sms`; the customer sign-in sequence reads "Enter email" with an email provider |
| 30 diagrams | Regenerated. No mention of SMS is left anywhere in `docs/` |
| `docs/backlog/source.mjs` | `UC-B09`'s first criterion, so a rebuild cannot put the phone back |
| Jira `TP-48` | Description edited to match, with a comment recording the decision — before any code |

**Still open:** `backend/apps/api/prisma/schema/customers.prisma` has `sms_otp` in
`LoginTokenChannel`. It belongs to `TP-88`, whose branch is unmerged, so it is removed there and
the init migration regenerated — not patched from a branch stacked on top. Noted on `TP-88`.
---

## D37 — How a role's section level becomes a permission the API checks

**Status:** Decided — 2026-12-09
**Raised by:** the founder, asking why the plumbing was being built before the authorization model
**Decided by:** the founder
**Related:** D13 (sessions as rows), `TP-104` (permission matrix), `TP-95` (portal guards)

**The two models do not match**

The prototype says **section × level**. Nine roles, sixteen sections, four levels
(0 hidden, 1 view, 2 edit, 3 full), in `seed/seed-db.json` → `roles[].perms`:

```
owner    agents 3 · bookings 3 · broadcasts 3 · content 3 · customers 3 · deals 3
         invoices 3 · marketing 3 · messages 3 · overview 3 · payments 3
         programmes 3 · reports 3 · reviews 3 · settings 3 · team 3

support  bookings 1 · broadcasts 1 · customers 1 · messages 3 · overview 1 · reviews 2
```

The schema says **a permission per action**: `Permission(code, module)` and
`RolePermission(roleId, permissionCode, level)`, and `CLAUDE.md` names them
`<section>.<action>` — `bookings.refund`, `payouts.approve`.

A level is a rank; a code is a named action. Nothing yet says how one becomes the other, and
three tasks need the answer before they can be written: the guard has to know what it checks,
every endpoint has to declare something, and `TP-104` has to seed something.

**The options**

| | What it means | Cost |
|---|---|---|
| **A. Levels only** | The guard takes a section and a minimum level: `@RequireLevel('bookings', 2)`. Sixteen sections, four levels, nothing else to maintain | A refund and an edit are the same level. Anything needing finer control has nowhere to go |
| **B. Codes only** | Every action is its own permission; the nine roles become nine sets of codes | The prototype's matrix has to be expanded by hand into codes, and the admin's role editor stops being a grid |
| **C. Codes, ordered by level** | A code carries the level it needs — `bookings.view` 1, `bookings.edit` 2, `bookings.refund` 3 — so the grid still edits levels and the API still checks a code | One mapping table to keep honest: `permission-catalog.ts` collecting each module's `permissions.ts` |

**Decision: C — a permission is a code, and a level ranks it.**

The schema already carries `level` on `RolePermission`, which only makes sense if a level ranks
codes. This keeps the admin's screen the grid the prototype has — what the nine roles were
designed around — while the API checks a named action, so `bookings.refund` can be raised above
`bookings.edit` later without touching the grid.

**How it works**

Each module declares its own permissions with the level each one needs:

```ts
// modules/bookings/permissions.ts
export const permissions = {
  'bookings.view':   1,  // view
  'bookings.edit':   2,  // edit
  'bookings.refund': 3,  // full
} as const;
```

`modules/iam/permission-catalog.ts` collects every module's file into one catalogue, which is
what seeds the `permissions` table. A role holds a level per section; the guard resolves a code
to its section and required level and compares.

```ts
@RequirePermission('bookings.refund')   // a named action, not a role name
```

**The rules that come with it**

1. **Never branch on a role name.** `if (user.role === 'owner')` scatters policy; a route declares
   the permission it needs and one place decides.
2. **A permission is not a scope.** `bookings.refund` does not mean *any* booking. Ownership and
   data scope are a second check, and the one people forget.
3. **The grid stays the editable surface.** Staff see sections and levels, because that is what
   the business thinks in. Codes are how the API enforces it.
4. **The frontend's `can()` is interface only** — it hides a button. The API checks again.

**Cost, stated plainly:** one mapping table to keep honest. A new action means a line in its
module's `permissions.ts`; forget it and the route has no permission to require. The catalogue
test should fail when a route declares a code the catalogue does not hold.

**Follow-ups**

| What | Change |
|---|---|
| `TP-104` | Moves to **Sprint 1, before `TP-95`**. It defines the catalogue, so the guard and the contract can be written against something |
| `TP-89` | Loads the 9 × 16 matrix through the catalogue, so `permissions` and `role_permissions` stop being empty |
| `TP-95` | The guard resolves a code to its section and required level |
| `TP-96` | Every admin endpoint declares its permission in the contract |
---

## D38 — A customer gets a password, at the end of booking

**Status:** Decided — 2026-12-09
**Decided by:** the founder
**Supersedes:** the passwordless reading of `UC-B09`. **Revisits:** D36.

**Context**

The prototype carries **two** ways in, side by side, and the use-case map had only recorded one.
Found on 2026-12-09 when the founder said account creation existed and the map said it did not.

| In the prototype | Where |
|---|---|
| `TPData.register({ name, phone, email, pass, waOpt })` | `tp-store.js:3008` |
| `registerBtn: 'Create an account'` / `'إنشاء حساب'` | `tour-strings.js:238` |
| `s.bpass.length < 8`, with `bpass` and `bpass2` | `tourpass.html:3047` |
| A WhatsApp opt-in checkbox, ticked by default | `tourpass.html:1351` |
| `resetCh: 'sms'` — reset by text, by default | `tourpass.html:2132` |

and against that, `UC-B09` **Sign in with an email link or OTP** — no password at all.

**Decision**

| | |
|---|---|
| **Where the account is made** | **At the end of booking, not before.** The visitor browses, picks a trip, adds it, confirms — and only then gives an email, a password and a WhatsApp number. Nothing blocks the funnel before the trip is chosen |
| **How they come back** | **Email and password.** Eight characters or more |
| **The magic link** | **Removed.** The prototype's link-or-OTP path is not ported |
| **WhatsApp number** | Taken at the same step, with its consent. `ContactConsent` already models the opt-in, when and from where |
| **Resetting it** | By email. **`D36` stands** — a six-digit code to the address on the account, no SMS |

**Why the account comes last**

A sign-up step before booking is the largest drop-off in a booking funnel. Asking after the trip
is chosen and confirmed means the visitor has already decided, and the details asked for — email,
a way to come back, a number to reach them on — are ones they expect to give at that point.

**Why a password and not the magic link**

The founder's call. A password is what the prototype actually implements, it is what customers
here expect, and it does not depend on reaching an inbox every single time. The cost is the
reset flow, which a magic link would not have needed, and a password store to protect.

**What the schema already has, and what it does not**

| | |
|---|---|
| `Customer.email` unique, `Customer.phone` unique | ✅ |
| `ContactConsent.whatsappOptIn`, `optInAt`, `optInSource` | ✅ — the WhatsApp half needs nothing |
| `CustomerSession` | ✅ |
| **`Customer.passwordHash`** | ❌ **to add, with a migration** |
| `LoginToken` and `LoginTokenChannel` | Keep, but they now mean a **reset** token rather than a sign-in one |

**Follow-ups — none of these are done yet**

| What | Change |
|---|---|
| `customers.prisma` | `passwordHash`; `sms_otp` goes from `LoginTokenChannel` (D36) |
| `model.mjs` | `UC-B09` becomes "Sign in with email and password"; `UC-B10` no longer signs anyone in from a link; a use case for creating the account at confirmation, included by `UC-B01`; a use case for resetting a forgotten password |
| `source.mjs` | The acceptance criteria for all of the above, then rebuild the backlog |
| Jira | The new use cases become stories. **Needs the founder's go-ahead before anything is created** |
| `modules/customers/domain/` | The password rule as a tested function before the screen |

**One thing to settle when it is built:** the WhatsApp checkbox is ticked by default in the
prototype. Egypt's Personal Data Protection Law expects consent to be given, not assumed, so it
should start unticked unless the business has advice saying otherwise.

---

## D39 — One session middleware and two shared guards, not a guard per portal

**Status:** Decided — 2026-12-10
**Raised by:** building `TP-95`
**Related:** D13 (sessions as rows), D37 (permissions), `structure.txt`

**What the plan said**

`structure.txt` placed a session guard inside each portal — `client-session.guard.ts`,
`agent-session.guard.ts`, `staff-session.guard.ts` — plus `permissions.guard.ts` and
`require-permission.decorator.ts` under the admin portal. Five files, three of them nearly
identical, and each one applied by the controllers that remember to apply it.

**What was built instead**

| | |
|---|---|
| `platform/auth/session.middleware.ts` | Runs on every route and puts the actor on the request. Never throws: no cookie, expired, revoked or a disabled staff member all read as anonymous |
| `platform/auth/portal-audience.ts` | Which cookie a path's portal uses, read from the route prefix |
| `platform/auth/require-permission.guard.ts` | Staff routes, by level (D37) |
| `platform/auth/require-actor.guard.ts` | `@RequireActor('customer')` for the portals with no permission grid |

Both guards are registered once as `APP_GUARD` in `app.module.ts`.

**Why**

The per-portal design fails in one specific way: a controller that forgets `@UseGuards` is an
endpoint with no session check, and nothing says so — it returns 200. Registering the guards
globally inverts that. A route now has to *declare* what it needs, and a route that declares
nothing is open on purpose, which a reviewer can see in the diff.

Deriving the audience from the path removes the matching mistake as well. A staff cookie sent to
`/api/v1/client` is not read at all, because `/client` reads `tp_customer` and nothing else —
and that is a property of the table, not of each controller getting it right.

**Three cookies, one of them scoped wider**

The customer's cookie is on `.tourpass.com`, because the website and the client dashboard are
different hosts and a customer crosses between them mid-journey. The agent's and staff's are
host-only. That asymmetry is the whole reason the portals sit on separate hostnames: a staff
cookie on the parent domain would be sent to the customer's origin too, and the split would buy
nothing.

**What is not built**

The agent portal has no session table — there are no agent tables at all in the 55-table schema,
because the agent module is `v1.2.0`. `SessionService.start` throws for the agent audience rather
than pretending, and reads anonymous. The cookie definition is in place for when the table is.

**Follow-ups (applied 2026-12-10):** `structure.txt` adds the four new files under
`platform/auth/` and drops the five per-portal guards; `pnpm db:seed` and the migrations are
unchanged. `csrf.middleware.ts` and `current-actor.decorator.ts` stay planned, not built — CSRF
belongs with the first state-changing portal route, and the parameter decorator with the first
controller that needs the actor as an argument.

## D40 — The backend resolves modules the way Node does, and `@tourpass/shared` is CommonJS

**Status:** Decided — 2026-12-11
**Raised by:** TypeScript reporting `moduleResolution=node10` and `baseUrl` as deprecated
**Related:** D29 (library choices)

**What TypeScript said**

```
Option 'moduleResolution=node10' is deprecated and will stop functioning in TypeScript 7.0.
Option 'baseUrl' is deprecated and will stop functioning in TypeScript 7.0.
```

`baseUrl` was inherited from the Nest CLI template and nothing used it — there are no `paths`
anywhere and no import resolves through it. It is deleted, not silenced.

**What the first option was hiding**

`packages/config/tsconfig/nest.json` set `module: CommonJS` with `moduleResolution: Node`,
overriding the `NodeNext` the base config already had. node10 resolution does not model the
CommonJS/ESM boundary at all, so it type-checked imports that Node would have to resolve at
runtime by a route nobody had chosen:

- `@tourpass/shared` was published as `"type": "module"`, so every one of the nine API files
  importing it was a CommonJS file `require`-ing an ES module;
- so is `@nestjs/swagger@12`, which `TP-96` brought in.

Both work today only because Node 22.12 added `require()` of ESM. The backend depended on a
very new Node feature, and nothing in the repository said so.

**Decided**

| | |
|---|---|
| `nest.json` | `module` and `moduleResolution` both `NodeNext` |
| `packages/shared` | `"type": "module"` removed; it emits and is consumed as CommonJS |
| `apps/api/tsconfig.json` | `baseUrl` removed |

The API stays CommonJS, which is what Nest and `emitDecoratorMetadata` want. `NodeNext` rather
than `Node16` is deliberate: TypeScript 5.8 allows `require()` of an ESM package under `nodenext`
and not under `node16`, which is exactly the `@nestjs/swagger` case. That dependency is now
declared by the compiler rather than discovered in production.

Making `shared` CommonJS removes the other side of it: the API now requires a real CommonJS
file, and the two ESM scripts that also import it — `src/seed/seed.mts` and
`scripts/generate-openapi.mts` — read it through Node's ESM-imports-CJS path, which is older
and better supported than the reverse. Verified: all 23 named exports are reachable from ESM.

**Rejected:** `"ignoreDeprecations": "6.0"`. It silences the message and changes nothing, so the
same work falls due at TypeScript 7.0 — on top of whatever has been built against node10 by then.

**Verified:** `lint`, `typecheck`, `build`, `test` and `format:check` pass in the backend
workspace; six test files; the contracts regenerate with no drift. Checked with `TP-96`'s tree on
top as well, since `@nestjs/swagger` only arrives with it.

## D41 — What writes the logs, what reports the errors, and what answers `/health`

**Status:** Decided — 2026-12-12
**Raised by:** building `TP-94`
**Related:** D29 (library choices), D19 (Cloudflare at the edge), D28 (build against a fake until the real account exists)

**Why an entry at all.** `INFRASTRUCTURE.md` §3.6 names Sentry, and `structure.txt` plans a file
called `pino.config.ts`. Neither is a library decision: a filename is not a choice anyone made,
and D29's rule is that a library not listed there is not added without a new entry.

| Need | Chosen | Why |
|---|---|---|
| Log writer | `pino` | JSON by default, fast enough not to think about, and `redact` is a first-class option rather than a wrapper we write |
| Readable logs while developing | `pino-pretty`, a dev dependency | Production writes JSON to stdout, which the host collects. A developer reads it as lines |
| Errors | `@sentry/node` | Already decided in `INFRASTRUCTURE.md` §3.6; this names the package |

**Not `nestjs-pino`.** It exists to do two things: put a logger on the request and carry an id
through async calls. `RequestIdMiddleware` already makes the id, so what is left is an
`AsyncLocalStorage` holding one string — about ten lines, in the middleware that already owns the
id. Taking the package would mean two things deciding what a request id is.

**Not `@nestjs/terminus`.** It earns its place when there are many checks of many kinds, with
timeouts and a schema to keep. `/health` has two: can the database answer, and what version is
this. That is a controller with a `try`, and a reader can see all of it at once.

**Sentry is built now and silent until it is paid for.** There is no Sentry account — the company
does not exist yet (D27). `SENTRY_DSN` is optional; unset, `initSentry` returns without doing
anything and says so once at startup, and every call site stays unchanged. This is D28's pattern:
the path is built and tested, and switching it on is one environment variable, not a change.

**What `/health` does not check yet.** `INFRASTRUCTURE.md` says it reports the database, storage
and the version. `platform/storage/` is not built, so storage is reported as `not configured`
rather than as passing. A health check that reports a component it never contacted is worse than
one that admits the gap: the first makes a deploy look safe.

**Follow-ups:** `/health` gains its storage check with `platform/storage/`; `TP-85` points Caddy at
it and sets `SENTRY_DSN` on the server if an account exists by then.
## D42 — Which commit messages are refused, and who cuts a release

**Status:** Decided — 2026-12-12
**Raised by:** building `TP-87`
**Related:** D29 (library choices), `docs/SDLC.md` §7

| Need | Chosen |
|---|---|
| Git hooks | `husky` |
| Commit message rules | `@commitlint/cli` + `@commitlint/config-conventional` |
| Formatting what is staged | `lint-staged` |
| Versions, changelog and tags | `release-please`, as a GitHub Action |

`structure.txt` already planned the files and named these four in a comment. A comment in a
planned tree is not a decision anyone made, and D29's rule is that a library not listed there is
not added without an entry — so here it is, with the three things that are actually decisions.

**The issue key is required for `feat` and `fix`, and for nothing else.**
`SDLC.md` §7 said a commit ends with its key. Taken literally that rejects thirteen of this
repository's first thirty commits, every one of them a `docs` or `chore` with no issue behind it.
A rule that refuses the project's own history is a rule people learn to pass with `--no-verify`,
and then it protects nothing. `feat` and `fix` are the types that come from a Jira issue and the
types release-please reads to choose the next version, so those are the ones that must name one.
`SDLC.md` §7 has been corrected to say so.

**`(D38)` is accepted as well as `(TP-123)`.** A decision can produce code before anyone writes
the issue for it, which is what happened with `feat(customers): a customer gets a password, at
the end of booking (D38)`. Both are traceable records; an issue key that does not exist yet is not.

**`lint-staged` formats only the two workspaces.** The first version of it matched `**/*.md` and
reformatted `docs/` on the first commit that touched a decision entry — 874 lines of line-ending
and wrapping churn around a fifty-line change. `docs/` is outside both workspaces and neither
`format:check` has ever covered it, so a hook that formats it is a hook that invents work and
buries the diff. It now matches what the workspaces already enforce and nothing else.

**The hook is not the enforcement.** It runs only where somebody ran `pnpm install` at the root,
and `--no-verify` skips it. `commit-lint.yml` checks every commit on a pull request, which is
where it matters: release-please decides the version number from these messages, and a message
that does not parse is a release numbered wrong — noticed after it is tagged.

**One version for the whole platform.** `release-type: simple` with a single entry in
`.release-please-manifest.json`, because the repository ships one product from two workspaces,
not a set of packages that version separately. The number is written into
`backend/packages/shared/src/index.ts`, which is what `/health` and `GET /api/v1` report — so a
deployed instance names the tag it was built from instead of `0.0.0` forever.

**A release is a second, deliberate merge.** Merging a feature branch releases nothing;
release-please keeps a pull request open and merging *that* writes the changelog and the tag.

## D43 — Four rulings before the first price is computed

**Status:** Decided — 2026-12-14
**Raised by:** starting `TP-36` (UC-W04), the first story of `TP-5`
**Related:** D7 (the browser never sends a total), D17 (the golden price file), D26 (USD only at
launch), D9 (the domestic rate we do not port), `TP-90`

Four things had to be settled before any pricing code existed, because each one changes a number
a traveller is charged. They are recorded together because they share one gate and one
verification: `backend/apps/api/test/golden/prototype-quotes.json`.

### 1. An add-on unit says how its price is multiplied, and there are six ways, not four

The prototype charges an add-on `person`, `booking`, `day`, `night`, `personday` or
`personnight`. `AddonUnit` held four, and the seed folded the two compound units onto the plain
time units — `personday → per_day`, `personnight → per_night` — on the reasoning that the
quantity on the booking line would carry the people.

**It cannot.** A quote is computed before any booking line exists; the unit is the only thing
that says whether to multiply by heads. 31 of the 116 seeded add-ons are affected: every hotel,
cruise cabin, desert camp and meal plan, plus travel insurance. Insurance for three travellers
over eleven days quotes $44 instead of $132, and a 4-star Cairo room for two over three nights
quotes $195 instead of $390 — half-price accommodation on every booking that has any.

`AddonUnit` gains `per_person_per_day` and `per_person_per_night`. The seed stops folding.

The golden file's row *add-on · per person per day* is what refuses to pass otherwise; this is
the second defect `TP-90`'s reference file has caught in work already called done.

### 2. The balance falls due 14 days before departure, not 2

`pxPricing` reads `settings.depositPct` for the deposit and then falls back to a literal `2` for
`balanceDays`, never reading `settings.balanceDays`, which says **14**. The schema copied the
literal as `Programme.balanceDueDays @default(2)`. Asking for the remaining 80 % of a trip's
price two days before it starts is not a tour operator's terms, and the business had already
written down its own answer; the prototype simply never read it. The column default becomes 14.

**The engine holds no default.** `quote()` takes `depositPct` and `balanceDueDays` as inputs and
echoes them; the database column decides, and the admin may override per programme. A default
inside the arithmetic is a number nobody can find later.

This is the only field on which our output deliberately differs from the prototype's, and it
costs no money: the deposit/balance split is driven by `depositPct`, which is unchanged. The
golden file is **not** regenerated — it records what the prototype does, and editing it to say 14
would be a lie about the reference. Its spec supplies the prototype's own fallbacks (`20` and
`2`) as explicit inputs, with a comment naming this entry.

### 3. A child on a programme with no child rule travels free — ported exactly, and fenced

When `child.on` is false the prototype zeroes `kids`. The children then pay nothing, occupy no
seat, and are not counted towards a group tier: a family of two adults and two children books two
seats, and two children travel on a coach that does not know they are aboard. Since **none of the
twelve seeded programmes configures a child rule**, that is every programme we have.

The arithmetic is ported exactly. D17 says the engine reproduces the golden file, and an engine
that improves on its reference cannot be verified against it.

The fix belongs where the data is wrong, not where it is read: **a programme may not be published
without a child rule.** That goes on the publish checklist in `TP-11`, and until that checklist
exists the risk is live on any programme a traveller could book with a child.

**The seat half of this was answered on 2026-12-21 as `D48`: an unpriced child takes a seat.** The
sentence above — "occupy no seat" — described what shipped and is no longer true of the booking;
it is still true of the *price*, which is what this ruling is about. Read `D48` before anything
that counts a party.

### 4. A quote states its currency and its rate; only USD is enabled

`TP-36`'s fourth acceptance criterion asks for non-USD amounts at a stored rate. D26 enables USD
alone at launch, and the artifact's undecided `geoPay` feature would add EUR and EGP with a
margin. So the quote carries `currency` and `rate` from the start — USD, rate 1 — and enabling a
second currency stays a settings change rather than a rewrite, which is what CLAUDE.md requires.
The switch a visitor sees is `TP-39` (UC-W07); EUR and EGP wait for the `geoPay` decision. The
resident rate in the planned tree (`resident.rule.ts`) is **not** built: D9 removed it.

**Follow-ups**
- `AddonUnit` gains two values; `backend/apps/api/src/seed/mapping.mts` stops folding; a migration
  and a re-seed. — *done in `TP-36`*
- `Programme.balanceDueDays` default 2 → 14, with a migration. — *done in `TP-36`*
- `docs/DATA-MODEL.md` is the artifact's copy and is not edited; the ERD in
  `docs/diagrams/tools/model.mjs` carries the two new enum values. — *done in `TP-36`*
- A publish checklist item "every programme has a child rule" on `TP-11`. — *open*
- `docs/ROADMAP.md`'s currency note and `TP-39` inherit ruling 4. — *no change needed*

## D44 — The sign-in screen, which the prototype does not have

**Status:** Decided — 2026-12-16
**Raised by:** `TP-272` (UC-B09's frontend sub-task), found to have nothing to port
**Related:** D34 (one app, built once per portal), D36 (email only), D38 (a customer gets a password), D26 (USD only), D15 (the email provider, open), `TP-426` (the design tokens), `TP-430`, `TP-425`

### Why this needed a decision at all

Every screen built so far was ported: the prototype had it, and the work was to rebuild it properly. **This one has no original.** `design/tp-shell.js` routes `#/app` straight to the dashboard with no gate, `docs/SCREENS.md` lists fourteen client views and no sign-in among them, and `app-strings.js` has password copy only for *changing* one inside the profile. The prototype never asks who you are.

Two things follow. The screen is **designed, not ported** — so its copy and layout are ours and have to be written. And it cannot be built alone: `frontend/apps/dashboards/src/portals/client/` holds an `app.tsx` with one paragraph of text, **no router, no components and no dependency on `api-client`**, while `@tourpass/ui` holds the tokens of `TP-426` and **not a single component**. The sign-in form is the first interface this repository has.

### Decision

| | |
|---|---|
| Method in `v1.0.0` | **Email and password only** |
| The magic link and the OTP | Deferred with `D15`. `structure.txt` keeps `verify-page.tsx` and `otp-input.tsx` as planned, unbuilt |
| Shell built now | **The minimum that proves the flow**: a router, the sign-in route, one protected page, and sign-out |
| Router | **`react-router`**, a new row in D29 |
| Form | `react-hook-form` + `zod`, both already in D29, against the schemas orval generates |
| First components | A field, a button and an error message, in `@tourpass/ui` |

**Why password only.** It is what the API answers today: `POST /auth/sign-in` shipped in PR #35 and `D38` gives every real customer a password at the end of booking. A magic link needs an email to arrive, and `D15` has not chosen a provider, so building that button now means building one that sends nothing — and a sign-in screen whose main path does not work is worse than one with a single path that does. `structure.txt`'s `verify-page.tsx` and `otp-input.tsx` are not deleted; they are simply not this sprint's.

**Why the minimum shell and not `app-shell.tsx`.** The planned shell has a bottom bar on phones and a side menu on desktop, with tabs for trips, documents, payments and messages. **None of those pages exist** — `TP-49` onward are To Do — so the full shell builds navigation to empty rooms, and every tab would be rewritten when its page arrives. The minimum instead closes `TP-48`'s **first** acceptance criterion, "I am returned to the page I wanted", which needs a router and a remembered destination and nothing more. The tab bar is built with the first page that has something to show.

**Why `react-router` needs a D29 row.** D29 names the forms, the server state, the validation, the charts, the maps and the internationalization for these apps, and **names no router at all**. Refine is named for the admin portal and brings its own; the client and agent portals have nothing. Without a row here the next portal picks a different one and both ship.

### Follow-ups

- A D29 row for `react-router`. — *done with this entry*
- `frontend/apps/dashboards` depends on `@tourpass/api-client`, which nothing has needed yet. — *done in `TP-272`*
- A field, a button and an error message in `@tourpass/ui`, on `TP-426`'s tokens. — *done in `TP-272`*
- `platform/auth/` and `platform/routing/require-session.tsx` as `structure.txt` plans them. — *done in `TP-272`, as `require-session.**ts**`: a route with children and no `Component` already renders its `<Outlet/>`, so the planned component was three lines doing what the router does by default, and a file without JSX also stops the fast-refresh rule firing on a module that exports both a component and a loader*
- The screen's English and Arabic copy, written rather than ported, at 390px with `dir="rtl"`. — *done in `TP-272`. `react-i18next` as this table names, with `platform/i18n/{en,ar}.json`; `lang` and `dir` are set on `<html>`, not on a wrapper, so the page mirrors above everything a portal could render into*
- A "forgotten password" link that is shown only once `TP-425` can send. — **closed 2026-12-24 by `TP-425`** (`D54`): the outbox, the template and the dispatcher exist, so the link is on the form.
- `TP-430` reuses these components for the register step on the booking page. — *`TP-430`*
- CORS, so the dashboards may call the API at all from their own hosts. — *done with `TP-85`: `ALLOWED_ORIGINS`*
- **Added 2026-12-19, found while building it.** `@tourpass/api-client` exported each portal's
  `endpoints.ts` and neither its models nor its zod schemas, which `endpoints.ts` imports and
  re-exports neither — so the form could not name the type it collects or the schema `D44` asks it
  to validate against. Eight entry points added, and `ensure-portal-entry.mjs` now keeps three
  files per portal rather than one. — *done in `TP-272`*
- **Added 2026-12-19.** orval's fetch client typed every call as `{ data, status, headers }` with
  each failure status unioned in, while `apiFetch` returns the parsed body and throws on anything
  but 2xx. `includeHttpResponseReturnType: false` and `forceSuccessResponse: true` make the
  generated type the truth. — *done in `TP-272`*

## D45 — `geoPay`: the artifact's payment-by-location feature is deferred

**Status:** Decided — 2026-12-17. **Deferred, not rejected.** Revisit when D26 open item 1 is answered.
**Decided by:** the founder
**Related:** D26 (USD only — open item 1), D9 (no `resident` flag on a customer), D31 §2 (the booking state machine), D18 (Paymob scope), D27 (the launch blocker), `TP-6`, `TP-8`

**What it is**

The design artifact moved on 2026-12-13 and nine files of `design/` have not been updated. They are
one coherent feature: **payment by the visitor's location**.

| The visitor is | What happens |
|---|---|
| **Outside Egypt** | Confirms the booking **without paying** and settles on arrival. No pending payment row, its own notification, the customer saved with `resident: false` |
| **In Egypt** | Pays in USD, EUR or EGP at the day's rate plus a margin of 0–10 % |

The admin gains a "Booked from" filter, "mark as contacted" and "record an amount received". The
changed files are `tp-store.js` (`TPData.geo`: `info/cfg/where/quote`), `tourpass-booking.html`,
`tourpass-app.html`, `tourpass-admin.html`, `admin-strings.js`, the three compiled `logic-*.js`, and
`handoff/DATA-MODEL.md` (new fields `geo`, `abroad`, `payOnArrival`, `contacted`/`contactedAt`,
`payCur` on a booking; `paidCur`, `paidAmt`, `rate` on a payment; `geoPay` in settings).

**It contradicts three decisions that are already closed**

| | What it says | What `geoPay` does |
|---|---|---|
| **D26** | USD is the only currency enabled at launch | Offers USD, EUR and EGP, each at the day's rate plus a margin |
| **D9**, as narrowed by D26 | "The `nid` field on `Customer` and the `resident` flag are **not built**" | Saves `resident: false` on the customer |
| **D31 §2** | A held booking becomes confirmed **only through a payment event** | Confirms a booking with no payment at all |

Any one of those is a decision to reopen. All three at once is a different product.

**And the commercial shape is the wrong way round**

`TP-6` is called *Booking and deposit payment*, and the deposit is what every cancellation rule in
`progx` is computed against. `geoPay` removes it from **the international visitor specifically** —
the one who is furthest away, hardest to reach, and whose trip has hotels, guides and vehicles
booked and paid for before they arrive. A no-show then costs the full cost of the trip with nothing
held against it. The visitor in Egypt, who is the easiest to reach and the cheapest to replace, is
the one who pays up front.

**Why it is deferred and not rejected: it is probably an answer to a question we have not asked yet**

Pay-on-arrival for foreigners is what a business does when it **cannot charge a foreign card**. That
is precisely D26's open item 1 — *can Paymob process in USD?* — which cannot even be asked until
D27 produces a company. So `geoPay` reads less like a product decision and more like the prototype's
workaround for a constraint we have not yet confirmed we have.

Adopting it now would mean rebuilding the booking and payment state machines around a constraint
that may not exist. Rejecting it outright would throw away the fallback we would need if it does.
So it waits for the fact.

**What is true in the meantime**

- **Nothing in `design/`, `docs/`, the schema or the backlog changes for it.** `tourpass.html`,
  `tour-data.js`, `tour-strings.js`, `index.html`, `seed/*.json` and `docs/SCREENS.md` were never
  part of the change, so every story built so far is unaffected.
- **`design/` stays one version behind on those nine files, and that is now a recorded state rather
  than an open question.** It is updated when the artifact is next reachable; the nine files are
  listed above and in `CLAUDE.md` so nobody ports a rule out of them by accident. **No payment
  screen is built from the prototype without reading this entry first** — the artifact now holds two
  payment flows where `design/` holds one.
- The two **admin** additions — "mark as contacted" and "record an amount received" — break none of
  the three decisions above and are useful whatever happens. They are not adopted here either,
  because a payment recorded by hand needs the state machine to have a legal transition for it, and
  that is the same `D31 §2` question. They are the cheapest part to revisit first.

**This entry was written without re-reading the artifact.** It is not reachable from the session that
decided it — a different claude.ai account context — so the description above is `CLAUDE.md`'s, which
was written on 2026-12-13 from a direct comparison. Confirm the file list before copying anything.

**Follow-ups**

1. `CLAUDE.md`'s "Design source" section stops asking for a decision and names this one. — *applied 2026-12-17*
2. `docs/ROADMAP.md` gains `geoPay` as a candidate, so the feature study holds it rather than only this register. — *open*
3. When D26 open item 1 is answered, this entry is revisited **before** `TP-45` (UC-B05) is built, not after. — *open, with D26*

## D46 — Where the queue lives, who creates it, and how a job behaves when it fails

**Status:** Decided — 2026-12-20, while building `TP-92`

`D2` chose pg-boss and said why. This entry answers the four questions building it actually raised, each of which had more than one defensible answer.

**1. pg-boss gets its own PostgreSQL schema, and the deploy step installs it.**

`JOBS_SCHEMA`, default `pgboss`, never `public`. pg-boss creates about a dozen tables and several functions, and mixing them with the 55 the product owns makes `\dt` useless and a careless `DROP SCHEMA` dangerous.

Installing it is DDL, and `D16` gives the application's database user no schema rights at all. So **the API and the worker both run with `migrate: false` and neither of them installs anything** — `scripts/deploy-queues.mts` does it, as the schema owner, in the same step as `prisma migrate deploy`. `pnpm db:deploy` is now both halves, so CI, the migrate container and `deploy.sh` all got it without being changed.

The consequence is deliberate and worth stating: **with no install, both processes refuse to start.** That is the intended way to discover that a deploy skipped the step — the alternative is a server that boots and quietly runs no jobs. It is also why `compose.dev.yml` gained a one-shot `migrate` service that the API and the worker wait for, instead of a line in the README that somebody has to read.

*One claim in the first draft of this was wrong and is corrected rather than quietly dropped: creating a **queue** is not DDL.* pg-boss's `create_queue` is an `INSERT … ON CONFLICT DO NOTHING` and only writes `CREATE TABLE … ATTACH PARTITION` for a queue asked for with `partition: true`, which none of ours is. Queue creation is in the deploy step anyway — the schema install has to be there regardless and the list belongs beside it, a queue created by whichever instance boots first hides a skipped deploy, and a queue given a partition later becomes DDL with nothing moving.

**2. A queue is declared in one list, and a handler for anything else refuses to start.**

`src/platform/jobs/queues.ts` holds every queue name. Two processes that never meet read it — the deploy step creates what it lists, and `JobRunner` throws on bootstrap if it finds a `@Job` for a queue the list does not hold. Without that check, a misspelled queue name is a subscription pg-boss answers with an error nobody reads and a sweep that is quietly undone for a month.

**3. Five attempts with exponential backoff, capped at an hour, then the dead-letter queue.**

`retryLimit: 5`, `retryDelay: 10`, `retryBackoff: true`, `retryDelayMax: 3600`. The usual reason a job fails is that something it needs is briefly away — a mail provider, Paymob, the database under load — and retrying a broken thing every five seconds is how a small outage becomes a large one. The cap is what keeps "five attempts" meaning roughly an hour instead of weeks.

A job that has failed all five goes to one `dead-letter` queue, which **has no dead letter of its own**: there is nowhere further to send a job that has already been given up on, and pg-boss refuses a queue that names itself. The worker subscribes to it and logs each arrival at `error` level, so `D41` sends it to Sentry — a dead-letter queue nobody reads is a lost job with extra steps.

**4. Only the worker consumes, and the split is one import.**

`JobsModule` provides the queue to anything that needs to enqueue; `JobConsumerModule` provides `JobRunner` and is imported by `WorkerModule` alone. The API therefore holds the same decorated methods — they arrive with the modules that own their tables — and subscribes to none of them. The alternative is a flag read somewhere in the middle of a service; this way the process that consumes is the process whose module list says so.

**What this covers, and what it does not**

Three scheduled sweeps exist, each owned by the module that owns the table it empties: `expire-sessions` (`D13`), `expire-idempotency-keys` (`TP-93`) and `expire-sign-in-attempts` (`D19`). **None of them is load-bearing.** Every window they tidy is already enforced by the query that reads it, which is why the product has been correct without them; what they buy is a table that does not grow for the life of the product.

`EventBus.publish` takes a transaction it cannot be called without, which is `D2`'s whole guarantee. **Nothing published an event when this was written** — `TP-41` and `TP-101` are where `BookingHeld`, `BookingConfirmed` and `PaymentSucceeded` will come from — so the four event queues exist and three of them are empty, and that was on the issue rather than counted as done. `BookingCancelled` is the first one anything sends, a day later (`TP-76`, `D47`).

`UC-J01`, the job that releases an expired hold, is **not** here. It is `TP-76`, it has its own job sub-task, and its own rulings are `D47`; this entry is the mechanism it was written against. It is also the first entry in `SCHEDULED_QUEUES`, the list this one's sweeps are deliberately kept out of: a sweep that never runs leaves a table growing, and `expire-holds` never running leaves seats blocked on bookings nobody paid for, with nothing to compensate.

**Follow-ups**

- Four lines of SQL on the `pgboss` schema for the app's database user, in `infra/README.md` §6. Without them the API and the worker will not start on a server. — *written; needs a server (`TP-85`)*
- `D19`'s `sign_in_attempts` sweep and `TP-93`'s idempotency-key sweep. — ***done** with `TP-92`*
- `D13`'s session sweep. — ***done** with `TP-92`*
- A cron expression is UTC. pg-boss defaults a schedule's timezone to UTC, which was checked in its own source rather than assumed (`D12`). — *done*

## D47 — What an unpaid hold costs, and what asking the provider is worth

**Status:** Decided — 2026-12-21, while building `TP-76`

`UC-J01` reads like a cleanup job and is not one. It cancels real bookings and takes real seats
back, and its acceptance criterion asks it to **check Paymob first** — which the product could not
do, because the port had no way of asking. Four rulings came out of building it.

**1. "Nobody paid" and "I could not find out" are different answers, and only the first cancels.**

The port gains `findPayment(reference)`, and it has three outcomes rather than two: a record, `null`
for a reference the provider has no payment against, or a **throw** meaning the question could not be
answered. `ReconcilePaymentCommand` reports those as `paid`, `unpaid` and `unknown`, and the job
leaves an `unknown` booking exactly as it found it.

The asymmetry is the ruling. A hold that outlives its time by five minutes costs a seat somebody
else might have bought; a cancelled booking that *was* paid for costs a customer, a refund and a
conversation — and it is the traveller who did everything right who pays for it. So a provider that
is unreachable, or that answers something this adapter cannot read, blocks the cancellation rather
than causing one, and the next run tries again. The visible cost is that **a long Paymob outage
freezes every hold**, which is logged at `warn` and is the correct way round.

**2. An inquiry and a callback are the same event, and the unique index is what says so.**

`GatewayPaymentRecord.event.providerEventId` must be *the provider's own id for the transaction* —
the same id its callback would carry. Both paths then write through one
`ApplyPaymentEventCommand`, and whichever arrives second collides on
`payment_events.provider_event_id` and is ignored. Without that, a webhook turning up after an
inquiry had already settled the payment would be a *second* event about it: `assertPaymentMove`
would refuse `succeeded → succeeded`, the webhook would answer 409, and **Paymob would retry it for
ever**. Watched happening, by giving the fake a different id for its inquiry.

The event row records `signature_valid = false` for an inquiry, which is honest rather than a
shortfall: we opened the connection and asked, so there was never a signature. It is also the only
thing in the database that answers "why is this booking confirmed when no webhook ever arrived".

**3. What is written from Paymob's own files, and what is still a reading.**

`POST /api/ecommerce/orders/transaction_inquiry` with `{"merchant_order_id": …}` is theirs:
`Transaction Inquiry API.postman_collection.json` in `PaymobAccept/API-Postman-Collections`, read
2026-12-21. It is also the only lookup we can use — `GET /api/acceptance/transactions/{id}` needs
Paymob's own transaction id, which in the missed-webhook case is precisely what we do not have.

Two things are **not** settled, and are written in the adapter rather than hidden:

- **The Authorization header is not on that request in their collection**, which carries only
  `Content-Type` beside a `Login` request and an `auth_token` variable. `Token <secret key>` is used
  because their *other* collection sends exactly that on the sibling `/api/acceptance/*` endpoints.
  If a real call answers 401, the other reading is `POST /api/auth/tokens` then
  `Authorization: Bearer <token>`, and it needs a fifth secret nothing configures today.
- **The response shape is published nowhere reachable.** Four wrappers are accepted and anything
  else is a refusal, never a verdict (ruling 1).

This also corrects `TP-100`'s note that refunds and voids were unreachable: they are in that same
repository, with the secret-key header. They are still not built, because nothing asks for one yet.

**4. The job lives in `payments`, although it reads like a booking job.**

`PaymentsModule` already imports `BookingModule`, and `.dependency-cruiser.cjs` refuses a cycle with
its reason written into the rule: *"one of them publishes an event instead of calling back."* An
event cannot serve here, because the job needs the **answer** before it decides anything. So the
orchestration sits in the only module allowed to see both halves, and each half stays with the
tables it owns: the seats and the cancellation in `booking`, the provider and the payment rows in
`payments`.

**What is met, and what is not**

The third criterion asks for the seats back, the booking cancelled **and the traveller emailed**.
The first two are done. **Nothing is emailed**, because nothing in this product can send an email
yet: `D15` chose Resend on 2026-12-17 and `TP-53` is unbuilt, and there is no notifications module
and no table for one. The job publishes `BookingCancelled` inside the transaction instead, which is
the event the sequence diagram has always had the mailer and the waitlist (`UC-J03`) reading. Said
on the issue rather than counted as met.

`BookingCancelled` carries `reason`, `departureId` and `seats`. The seat count is on it although a
handler could re-read the booking, and that exception is the point: by the time the waitlist runs,
**the seats have already gone back**, so the row no longer says how many came free.

**Follow-ups**

- `TP-53`'s hold-expired email, as a handler for `BookingCancelled` with `reason: 'hold_expired'`. — *open*
- `UC-J03`, the waitlist offer, as the second handler of the same event. — *open*
- The first real Paymob call settles the Authorization header and the response shape. Blocked by `D27`. — *open*
- `UC-J05`, daily reconciliation, is now a loop over `ReconcilePaymentCommand` rather than new code. — *open*
- A pending payment the provider has no record of stays `pending` for ever on a cancelled booking. Harmless — nothing reads it — and `expired` exists for it if `UC-S14` ever wants the tidier row. — *open*

## D48 — An unpriced child takes a seat

**Decided 2026-12-21 by the founder, while starting `TP-453`.** It answers the question `D43`
ruling 3 left open, and it answers only half of it: **the seat**, not the money.

### What was wrong

Two paths counted the same family differently, and each was internally consistent, so every test
in the repository passed:

| | Counted | A family of 2 adults + 2 children |
|---|---|---|
| `GET /programmes/:slug/departures` → `fitsGroup` | adults + children | **4** |
| `POST /bookings` → `takeSeats` | `quote.pax` = adults + *charged* children | **2** |

None of the twelve seeded programmes configures a child rule, so `payingChildren` returns 0 on all
of them and this was the behaviour on every programme we have. The site told a family that a date
had room for four, then reserved two seats; the coach was counted wrong **in the opposite
direction from overselling**, which is why nothing ever complained. Two more consequences followed
from the same mistake: the booking row stored the quote's counts, so it said nobody brought a
child while `booking_travellers` listed two of them, and `seatsHeldBy` read that row — so an
expired hold gave back two seats of four and left two sold to nobody for ever (`TP-76` flagged this
and could not fix it, because the seats that come back must equal the seats that went).

### The ruling

**A child takes a seat, whether or not a child is charged for.** An unpaid child still sits
somewhere, and a booking that reserved no seat puts a family on a coach with nowhere to put half
of it. Infants do not: a baby travels on a lap, which both ends already agreed on.

**The price is untouched.** `payingChildren` still returns 0 without a child rule, `quote.pax` is
still the charged heads, and all 242 golden rows pass unchanged — `D17` makes that file the
reference and an engine that improves on its reference cannot be checked against it. `D43` ruling
3's own fix, a publish checklist that refuses a programme with no child rule (`TP-11`), is still
the answer to the *money* and is still open.

So the price counts charged heads and the coach counts bodies. They are different questions asked
of the same party, and the defect was one function answering both.

### What follows from it

- **`seatsFor` is the one rule**, in `booking/domain/travellers.ts`, and `seatsHeldBy` is now that
  function over the booking's own row rather than a copy of the arithmetic.
  `frontend/apps/website/src/features/booking/group.ts` has had a `seatsFor` saying exactly this
  since `TP-42` — **the website was right all along and the API was the end that was wrong.**
  (`CLAUDE.md` said on 2026-12-21 that no `seatsFor` existed anywhere in the repository. It was
  looking at the backend only; the entry is corrected.)
- **The booking row records the party that travels**, not the party that was charged. What was
  charged is not lost: the whole quote is in `priceSnapshot`.
- **The booking endpoint enforces the group limits**, which nothing did before. `GET /departures`
  has reported `groupProblem` since `TP-42` while `POST /bookings` checked no minimum and no
  maximum at all, so a party of twenty was told it did not fit and could book anyway. The limits
  are read by one function, `groupLimitsOf`, because two callers that read them differently are
  two different products. No new error code: it is `VALIDATION_FAILED` with
  `details.group`, beside the existing `details.party` and `details.lead`.

**Follow-ups**

- `D43` ruling 3's publish checklist on `TP-11` — still the fix for the *price*. — *open*
- A booking made before 2026-12-21 holds the charged party in its row, so its hold releases the
  old number of seats. One booking in the seed has a hold and it lapsed in October 2026, and no
  real booking exists yet, so there is nothing to migrate. — *no change needed*
- The booking page cannot submit a party over the maximum — step one reads `limits` from the API
  — so the new 422 is a guard against a caller that is not the page, not a message the page has to
  render. — *no change needed*

---

## D49 — What a stored quote promises, and what happens when it cannot keep it

**Status:** Decided — 2026-12-21, while building `TP-369`

`D31 §1` says a booking is made against a stored quote and `D7` says the browser never sends a
total. The second was already true before this task — `TP-41` recomputed the price and ignored
whatever the body claimed — so the real gap was narrower and worse than "the browser decides the
money": **nothing recorded what the visitor was shown**, so a price that moved between the quote
and the Continue button was simply charged, and no row anywhere said a different figure had ever
been offered. A recomputation is not an agreement. Four rulings came out of building the agreement.

**1. A quote is honoured for 30 minutes, and the boundary belongs to the stale side.**

Long enough to finish a four-step form, read the extras and talk to whoever is travelling; short
enough that a seasonal rate or a deal ending at midnight is not held open all day. `hasExpired`
treats `now === expiresAt` as expired, because refusing a quote a millisecond early costs one extra
request and honouring one a millisecond late costs a price nobody agreed to.

The number is a constant in `domain/stored-quote.ts`, not a setting. Nothing has asked for it to
vary by programme, and this project's rule is no option before somebody needs it.

**2. Four checks in a fixed order, and the order is part of the ruling.**

Unknown id, or a quote for another programme → `NOT_FOUND`. Expired → `QUOTE_EXPIRED`. A different
request → `VALIDATION_FAILED`, naming the **first** field that differs. The total moved →
`QUOTE_CHANGED`.

Expiry is checked **before** the request, and that is the one order that matters. A visitor who
left the form open over lunch has a quote that is merely old; telling them instead that their party
has changed sends them to re-edit a form that was already right, and the second attempt earns the
same refusal. Only one field is named, for the same reason: a list of six differences is a diff,
and a diff is not an instruction.

**3. Every refusal mints a fresh quote and hands its id back.**

A dead end at the last step of a booking flow is a lost sale. `QUOTE_EXPIRED` and `QUOTE_CHANGED`
both carry a new `quoteId`, its `expiresAt` and the price it holds, so the page can say what the
trip costs now and the next attempt is a booking rather than a restart. `QUOTE_CHANGED` also
carries `quotedTotalMinor`, `totalMinor` and `differenceMinor` — the page is telling somebody their
holiday got more expensive, and it should be able to say by how much. Both codes are `409`: the
request was well formed and the state it refers to has moved.

**4. The sweep deletes by age, never by expiry.**

`expire-quotes` keeps seven days and runs at 03:20 UTC. Deleting a quote the moment it stops being
honoured would turn `QUOTE_EXPIRED` — which says what happened and offers a new price — into a
`404`, which says the quote never existed and offers nothing. An expired quote has to stay readable
to be refused usefully. Watched failing: sweeping by `expiresAt` turned both sweep tests red.

**What the row holds, and one thing it deliberately does not**

The request is stored **as it was asked**, not as it was priced. The quote zeroes a child on a
programme with no child rule (`D43`), so a stored "two adults" compared against a booking for two
adults and two children would refuse a request that never changed. The priced answer is stored
beside it, whole, which is also what `TP-41` snapshots onto the booking.

Nothing stores **who** asked. A quote is anonymous by design — `POST /quotes` is public, the
booking that consumes it carries the lead traveller, and a table pairing an email address with a
browsing history is personal data nobody has asked for (Law 151 of 2020).

---

## D50 — Browsing in a currency is not paying in it, and two languages are not twenty-nine

**Status:** Decided — 2026-12-22, while building `TP-39` (`UC-W07`).
**Decision owner:** engineering, inside `D26` and `D9`.
**Narrows:** D26. **Answers:** the 27-language question `CLAUDE.md` raised on 2026-12-15.

**Context**

`D26` says USD is the only currency enabled at launch and that enabling a second must be *"a
settings change, not a rewrite"*, and `UC-W07` says the switch appears **with no code change and
no deploy**. Neither says where the list of currencies lives, what a visitor sees when the
currency they browse in is not the currency the card is charged in, or how many languages
`v1.0.0` carries — and `design/tour-i18n.js` offers 27 with three of them switched on in the
seed.

**Decision**

1. **The enabled currencies are a `settings` row, not a constant.** `money.currencies` holds the
   list; `modules/settings` owns it and nothing else may read it. Deleting
   `modules/pricing/domain/currency.ts`, which held a hard-coded `ENABLED_CURRENCIES`, is part of
   this decision: a constant in a compiled bundle is the one thing `D26` asked not to build.
   Writing one row enables a currency on the next request, which was **watched happening** with
   no restart and no deploy.

2. **The rate and the rounding step never leave the server.** `GET /settings` answers each
   currency's code and its name in both languages, and **neither its rate nor its `roundTo`**. The
   frontend never decides money (`CLAUDE.md`), and a browser holding a rate is a browser that can
   be shown a price the server would not charge. Every figure a page prints is converted by the
   query that produced it.

3. **The browsing currency is not the charge currency, and the booking form says so.** A visitor
   may read the whole catalogue in Egyptian pounds; the payment is taken in USD, because `D26`'s
   own open item 1 — *can Paymob process in USD?* — is the question that decides what may be
   charged, and it cannot be asked until `D27`. So the four booking steps are shown in the
   **charge** currency with one sentence naming it, and no sentence at all when the two already
   agree. The alternative — carrying the browsing currency into the checkout — is `D26`'s
   documented failure case: the number agreed is not the number charged.

4. **A converted deposit is converted from its own figure, never taken as a percentage of a
   converted total.** 20 % of a rounded total and a rounded 20 % are different numbers, and the
   deposit is the one a card is actually charged.

5. **`v1.0.0` ships English and Arabic only.** The prototype's other 25 languages are an
   **overlay** — a flat map keyed by the text's path, falling back to English — and
   `cms.prisma`'s `@@id([textKey, locale])` already fits it, so nothing has to be unbuilt to add
   one later. What is decided is that none is enabled now: the seed switches on Spanish, German
   and French with **no translations behind them**, which is a half-built site in three languages
   rather than a finished one in two. `LANGUAGES` in `@tourpass/shared` is the single list, and
   `directionOf` is asked rather than `=== 'ar'` written at each site, because four of the
   catalogue's languages run right to left.

**Consequences**

- `modules/settings` is the ninth domain module, and `GET /api/v1/website/settings` is what a page
  asks before it draws a switch.
- Six read queries convert at the edge, so a currency is applied once per response and never
  twice.
- `frontend/packages/shared/src/i18n/language.ts` moved out of `apps/dashboards`: the website
  needed the same answers, and the choice was one file or two copies drifting apart.
- The 25 unbuilt languages stay in `docs/ROADMAP.md` as a feature, not in `v1.0.0` as a setting.

**Follow-ups**

- `UC-J09 Refresh exchange rates` writes `money.currencies`; until it exists the row is written by
  hand or by the seed, and the rate in it is as old as whoever last touched it.
- A second currency must not be enabled in production before `D26` open item 1 is answered, or a
  visitor will be quoted in a currency we cannot charge in.

## D51 — One shape for "which input was wrong"

**Status:** Decided — 2026-12-23, while building `TP-454`.
**Decision owner:** engineering, inside `TP-3`.
**Found by:** `TP-431` (2026-12-16), which asserted two of the shapes as they were rather than as
they ought to be, and wrote the disagreement on the issue because changing it changes the contract.

**Context**

`ProblemDetails.details` is `Record<string, unknown>` and has to be: it carries the seats left,
`retryAfterSeconds`, a fresh quote id and a slug as well as the name of a field. So nothing
type-checks what goes in it, and over three weeks **six shapes** grew for the one question a form
actually asks — *which input do I mark?*

| Where | What it answered |
|---|---|
| `zod-validation.pipe.ts` | `fields: [{ path, message }]` |
| `domain/password.ts` | the same, written out again |
| `create-booking.command.ts` | `{ lead }`, `{ party }`, each a reason code |
| `create-booking.command.ts` | `{ group, seats }` |
| `agreed-quote.query.ts` | `{ quote: 'single_rooms' }` — a field name, in a spelling no field has |
| `create-account.command.ts` | `{ field: 'email' }`, `{ field: 'phone' }` — a bare string |

Each was written by somebody looking at the error in front of them. A form that handled one was
silently broken on the other five; a form that handled all six was handling our inconsistency
rather than a contract. Nothing in the frontend read any of them yet, which is the only reason
this could still be changed at no cost.

**Decision**

1. **`details.fields` is always a list, and it is the only place an input is named.** A conflict
   about one field answers a list of one. Everything else a failure carries stays its own key,
   because the seats left and a retry delay are facts about the failure, not inputs a person can
   correct — `{ fields: [...], seats: 6 }`, never `seats` inside the list.
2. **An entry is `{ path, reason, message }`, all three required.**
   - `path` is a **dotted path into the request body** — `email`, `lead.email`, `travellers` — so a
     form finds its control without a map from one vocabulary to another. Never a label, never the
     name of the rule that refused it.
   - `reason` is a **stable name**, never renamed and never reused. The same argument that put
     `code` on `ProblemDetails`, one level down: a client branches on a name, not on a sentence,
     and `TP-39` settled that the server names the problem and the client writes the words.
   - `message` is **English for the developer**, like `title`. A client that shows it to a
     traveller is showing them untranslated text.
3. **The rule that refused it owns its path.** `travellerFieldProblem` and `groupFieldProblem` live
   beside the rules they translate, because a command that decided `lead_email_invalid` means
   `lead.email` would be a second opinion about a rule it does not own.
4. **A domain rule keeps its reason vocabulary.** `groupSizeProblem` still returns
   `'above_maximum'`, because `GET /departures` reports it as `groupProblem` on a **successful**
   read: it is a fact about a group, not only a refusal.
5. **The contract declares it.** `FieldProblem` is a named model in all four documents and
   `ProblemDetails.details.properties.fields` points at it, so a generated client gets
   `fields?: FieldProblem[]` instead of an untyped bag. It is kept wherever `ProblemDetails` is
   kept, including the two portals with no paths — a kept schema whose `$ref` was pruned is a
   dangling reference.

**Rejected**

- **Typing `details` itself.** It would have to be a union of every failure's extras, and every
  new fact would widen a type every client reads. The shape worth pinning is the one a form
  consumes.
- **Leaving the conflicts as `field`.** Two spellings for one question is the whole defect; the
  cost of a list of one is a pair of brackets.
- **Dropping `reason` and matching on `message`.** That is the thing `code` exists to prevent,
  and the Arabic interface `TP-39` shipped cannot match English text at all.

**Consequences**

- `quotedRequestMismatch` is now `keyof QuotedRequest`, so its answer is the body's own spelling.
  `'single_rooms'` matched no field on any request this API accepts and is corrected to
  `singleRooms`.
- `assertPasswordAllowed`'s `too_short` is **unreachable through `POST /auth/register`**: the DTO
  bounds the password with the same exported constants, so the pipe answers first with zod's
  `too_small`. Both name `password`, which is the point — one path, whichever layer refuses. The
  domain rule stays as the defence for a caller that does not come through that DTO.
- A guard reads the source as text and fails if any of the five removed spellings comes back
  (`field-problem-shape.spec.ts`). It does not catch a *new* word nobody has used yet, and says so.

**Follow-ups**

- A form that shows a field problem must read `path`, branch on `reason`, and write its own
  words. Nothing reads these yet; `TP-425` and the booking steps are the first that will.
- `reason` is a `string` and not a union, because its vocabulary is three layers' worth — zod's,
  the domain's and `taken`. If a client ever needs exhaustiveness, that is an enum in the contract
  and a decision of its own.

## D52 — What a voucher is in `v1.0.0`

**Status:** Decided — 2026-12-23, while building `TP-46` (`UC-B06`).
**Decision owner:** the founder, on two questions; engineering on the rest.
**Found by:** reading `design/tp-store.js` and `design/tourpass-booking.html` against the seed and
the schema before writing any code, which is what turned "port the voucher" into four questions.

**Context**

The prototype has **three kinds** of voucher — `pct`, `flat` and `addon` — and four scopes:
`all`, `cruise`, `groups` and `residents`. The schema has two kinds (`percent`, `fixed`) and three
scopes (`all`, `programme`, `customer`), and **no column saying which programme or which
customer**. So the prototype and the database did not describe the same instrument, and the seed
had been papering over the gap in four separate ways:

| The prototype has | What the seed wrote |
|---|---|
| `expires: '2026-12-31'` on all 8 vouchers | **NULL on all 8** — `ProtoVoucher.expires?: number` while the data is a string, so `toInstant` returned null |
| `limit: 0` meaning *no limit* | `usageLimit: 0`, which reads as **used up** — `TP-WELCOME10` has 214 uses |
| `kind: 'addon'`, a free add-on capped at its own line | folded onto `fixed`, so `TP-BALLOON` became **$120 off any booking** |
| `scope: 'cruise' / 'groups' / 'residents'` | `programme` or `customer`, with nothing saying which |

The third is the one with money attached. The others are the **fourth time** a type that does not
declare the data has stopped the compiler helping — after `TP-33`'s empty city names, `TP-440`'s
dropped place fields and `TP-43`'s four missing add-on extras.

And the prototype never applies a percentage or a fixed voucher **to a price at all**: its booking
page handles only `kind: 'addon'`, and `pct` and `flat` exist in the data and in the admin with no
code behind them. So for the two kinds `v1.0.0` actually sells there was **no rule to port**.

**Decision**

1. **Two kinds and two scopes.** `percent` and `fixed`, scoped either to everything or to **one
   programme**; `vouchers.programme_id` is added for the second, with an index and a cascade
   (`20261223060000_voucher_programme`). The founder's words: *"نسبة ومبلغ ثابت، على الكل أو برنامج
   واحد"*.
2. **A percentage is of the trip price only**, never of the extras, and a fixed amount is capped at
   the trip for the same reason. The founder's words: *"من سعر الرحلة بس"*. It matches the deal,
   which `TP-43` read out of `tp-store.js` as `total = unit * pax + addons - credit` — every
   discount lands on the per-head price and a traveller's hotel room is never discounted.
3. **`addon`, `residents` and `groups` are not ported.** A free add-on is a fourth kind with its
   own screen; `residents` is `D9`, which says in those words that the resident flag is not built;
   `groups` needs a head-count threshold no column holds. The seed **skips those three vouchers and
   says so by name** rather than storing something they are not — five of the prototype's eight are
   stored, and `pnpm db:seed` prints the three it left out with the reason.
4. **A scope nothing can evaluate is refused, never honoured.** `customer` has been in the enum
   since `TP-88` with no column saying which customer, and a `programme` scope with no programme is
   the same configuration reached the other way. Both answer `scope_not_supported`. A scope that
   cannot be checked must not become "applies to everybody", which is how a voucher meant for one
   person discounts the whole catalogue.
5. **The expiry is inclusive.** `asked.today > voucher.expiresOn` — the prototype's own
   `parseIso(v.expires) + DAY > t`. Telling somebody their code died at midnight on the morning of
   the date printed on it is a complaint nobody can argue with.
6. **`usageLimit: null` is no limit.** The prototype's `0`, read as the absence it means.

**Why**

- **The founder decided the scope, not the code.** Both rulings above are money and product, not
  engineering: whether a voucher can be issued for one trip changes what marketing can run, and
  whether a percentage includes the hotel changes what a discount costs.
- **Refusing is cheaper than honouring.** Every unported kind and unevaluable scope fails *closed*:
  the code does not work, the visitor is told why, and the trip is still bookable at its real price.
  A version that guessed would discount something nobody authorised.
- **The reasons are a published list.** `VOUCHER_REFUSALS` is derived from `VOUCHER_PROBLEMS`, so
  the contract's enum, the generated client and the website's message map all read one array. A
  hand-written enum beside it is the drift this file has recorded five times.

**Rejected**

- **Porting `addon` as `fixed` at the add-on's price.** It is what the seed was doing by accident,
  and it is wrong in both directions: it discounts a booking that never picked the add-on, and it
  is not capped at the line the prototype caps it at.
- **Honouring a `customer` scope as `all`.** The failure is silent and expensive.
- **Taking the percentage off the inclusive total.** It would make the same code worth a different
  amount to two travellers who booked the same trip with different extras, and it contradicts the
  deal, which is the discount already in the product.
- **A fourth check inside the booking only.** The quote has to answer the same question, or the page
  cannot show a discount before the booking exists.

**Consequences**

- `GET /programmes/:slug/quote` and `POST /quotes` take `voucher`, and both answer
  `voucher: { code, applied, refusal, discountMinor }` — **a refusal is reported, never thrown**, so
  a mistyped code still leaves the page a price to show. `QuotedVoucher` is a new model in
  `website.json` (29 schemas → 30).
- The code is part of `QuotedRequest`, so a booking that **drops** the code its quote was priced
  with is refused by name instead of being told the price changed.
- `AgreedQuoteQuery` gained a **fifth** ordered check, ahead of the total: a code that was applied
  when the price was agreed and cannot be used now answers `VALIDATION_FAILED` naming `voucher` and
  the reason, with a fresh quote. Decided by watching it the other way round — the total comparison
  fires first and says *"the price has changed"*, which is true and tells the visitor nothing they
  can act on.
- `RedeemVoucherCommand` takes the booking's transaction and locks the voucher row with
  `FOR UPDATE`, for `TakeSeatsCommand`'s reason: "the first 100 bookings" is a promise with money
  behind it.
- `ReleaseVoucherOnCancelJob` consumes `event.BookingCancelled` — the **first event anything in this
  repository reads**. `TP-92` built the bus and published nothing; `TP-76` made this the first event
  sent; this is the first thing on the other end.
- The website shows the prototype's own arrangement — a closed "Have a promo code?" that opens a box
  — and **six messages where the prototype has one**: `promoBad: 'That code is not valid.'` is not an
  answer to a code whose date somebody can read.

**Follow-ups**

- **`addon` vouchers are a feature, not a bug**, and belong on the board the day a free add-on is
  worth selling. Nothing is built towards them and the seed names the one it skipped.
- `scope: 'customer'` needs a `customer_id` column before it can mean anything. It is reachable only
  from an admin screen `TP-11` has not built, and it is refused until then.
- The admin's voucher screen (`TP-11`) must not offer a kind or a scope this list does not hold.

## D53 — A confirmation is a call inside the transaction, not an event

**Status:** Decided — 2026-12-23, while building `TP-53` (`UC-B14`).
**Decision owner:** engineering.
**Found by:** reading `TP-92`'s bus against `TP-103`'s outbox and asking which of the two writes the
confirmation. The sequence diagrams have always drawn an arrow from `PaymentSucceeded` to the
mailer, so the event looked like the settled answer.

**Context**

The pieces were all there and disagreed about who joins them. `TP-92` built an event bus on pg-boss
that `BookingConfirmed` and `PaymentSucceeded` were declared for and **nothing ever published**;
`TP-103` built an outbox whose row is written in the caller's transaction and whose own
documentation says it guards nothing against being written twice, because *"whether a confirmation
is owed is the caller's question"*. Both of those are deliberate. Neither says which one the
customer's confirmation comes out of.

The difference is not style. **pg-boss delivers at least once**, by design: a handler that writes an
outbox row can be delivered the same event twice and write two confirmations, and there is nothing
in the row to tell the second one apart from a genuinely separate email. The confirming transaction,
by contrast, is already guarded — `payment_events.provider_event_id` is unique and `TP-101` ignores
a repeated webhook by it — so a row written inside that transaction is written **exactly once, or
not at all**.

**Decision**

1. **`ApplyPaymentEventCommand` calls `SendPaymentEmailCommand` inside its own transaction.** No
   event, no listener. The outbox row and the booking's new status are one write: an email about a
   booking that was rolled back is impossible, and a confirmed booking with no email is impossible.
2. **One email per payment event, and which one depends on the booking, not on the amount.** The
   event that *confirms* a booking writes `booking_confirmed`; any later payment on an
   already-confirmed booking writes `payment_receipt`. A second confirmation of a trip somebody has
   already been told is confirmed is the one email that makes a product look broken.
3. **The reminder is a scheduled sweep, not an event**, because nothing happens at the moment a
   balance falls due: there is no request, no callback and no state change to hang a publish on. It
   is in `SCHEDULED_QUEUES` and runs daily.
4. **The reminder's "once" is a unique index**, not a query. `balance_reminders` has carried
   `@@unique([bookingId, kind])` since `TP-88` with nothing writing to it; the insert is the check,
   and `P2002` means somebody else sent it.
5. **Only `confirmed` bookings are reminded** — narrower than the prototype's `pxRemind`, which
   reminds anything with a balance. A `held` booking has not paid a deposit and a `pending_payment`
   one is mid-checkout; chasing either for a balance asks for money against a booking that may be
   cancelled within the hour.
6. **`reminderDays` is read live from the programme; `balanceDueOn` is read from the booking.** The
   date the balance falls due is a **term of the agreement** and was snapshotted when the booking was
   made (`D7`). How many days before it we choose to write is an operating preference, and changing
   it should change the next reminder without a migration.
7. **Every link inside an email comes from `PUBLIC_APP_URL`**, a new variable with no default in
   production. An email outlives the deploy that sent it, so a hard-coded host is a dead link in
   somebody's inbox for ever.

**Rejected**

- **Publishing `BookingConfirmed` and letting a handler mail it.** At-least-once delivery turns a
  retried job into a second confirmation, and the only cure would be a sent-already table — which is
  the transaction's guarantee rebuilt badly, one table later.
- **A guard in `notify` against writing the same message twice.** It would be a second opinion about
  a rule the caller owns, and the two callers already have one each:
  `payment_events.provider_event_id` and `balance_reminders`'s unique index.
- **Sending from inside the request.** `D36`'s whole argument: a send that succeeds and is then
  rolled back cannot be taken back, and one that fails would roll back a booking somebody has paid
  for.
- **Reminding on `held` and `pending_payment` too, as the prototype does.** It emails people who owe
  nothing yet about money, which is the most expensive kind of wrong email there is.

**Consequences**

- `BookingConfirmed` and `PaymentSucceeded` stay declared and unpublished, and their comments in
  `@tourpass/shared` now say why rather than implying a wiring job nobody has done. The bus's first
  real consumer is still `TP-46`'s `event.BookingCancelled`.
- A **defect** came out of the same reading and is fixed with it: a balance payment's webhook
  answered **409 and credited nothing**, because `assertBookingMove` refuses `confirmed → confirmed`.
  The provider had taken the money, `paid_minor` was never credited and Paymob would have retried
  for ever. Nothing had ever sent that second callback — `TP-45`'s suite starts a balance payment to
  check it is *called* a balance and stops there.
- `send-balance-reminders` is the fourth `SCHEDULED_QUEUES` member, so a deploy that skips
  `pnpm jobs:deploy` is found at boot (`D46`).
- A bounce is recorded through `/api/v1/webhooks/resend`, signed with Svix's scheme and matched by
  `provider_message_id`. `RESEND_WEBHOOK_SECRET` is optional and **with no secret the endpoint
  refuses everything**: a forged bounce would mark a real customer's address dead.
- `outbox_messages` gains `(to_email, status)`, because a bounce is a fact about an address and
  `customers.email` is unique.

**Follow-ups**

- **The confirmation does not carry an invoice**, which `UC-B14`'s first criterion asks for. That is
  `TP-371` (`D31 §3`) and is recorded as open on the issue rather than counted as met.
- **Nothing shows a bounce to staff**, because no admin screen exists. The row and its index are
  what `TP-11` will read.
- **A bounced address is not stopped from being written to again.** Every future message to it will
  bounce too. Suppression is a rule about an address rather than about a message, and it needs a
  decision about who may clear it.

## D54 — A forgotten password is a six-digit code, and what a refusal may say

**Status:** Decided — 2026-12-24, while building `TP-425` (`UC-B16`).
**Decision owner:** engineering.
**Found by:** `D44`'s own open follow-up — *"a 'forgotten password' link that is shown only once
`TP-425` can send"* — reaching the top of the backlog now that `TP-103` and `TP-53` have built
the outbox, the templates and the dispatcher.

**Context**

`D38` says a password is reset by email and `D36` says there is no SMS, and that is the whole of
what had been decided. Everything else was open, and two of the open parts pull against each other:
the screen has to be **useful** to somebody locked out of their account, and it must not become a
way of asking *which email addresses have booked a trip to Egypt* (Law 151 of 2020) — the same
question `SignInCommand` spends an argon2 verification to refuse.

The prototype is no help at all. It has no sign-in screen, so it has no forgotten password either;
`app-strings.js` has password copy only for *changing* one inside the profile, which is a
signed-in screen. The same gap `D44` recorded, one story later.

**Decision**

1. **A six-digit code in the body of the email, never a link that resets.** A link carrying a token
   resets the password of anybody who can read the mailbox with one click, and gets copied into
   chat messages and bug reports with the token inside it. Typing six digits is a deliberate second
   step. The email does carry a button, and it carries only the **address of the form**.
2. **The code is stored as an argon2 hash with an attempt counter beside it.** `login_tokens`
   existed with a `token_hash` whose comment claimed a leak of the table *"signs nobody in"* — false
   for a fast hash of six digits, which is a 10⁶ search anybody can finish in seconds. The counter
   (`attempts`, new) is what makes a short secret safe: the code lives fifteen minutes, survives
   five wrong guesses, and only the newest of an address's codes works.
3. **Asking answers 204 whatever happens, and the cap is silent.** An address with no account, a
   blocked account and a customer who has already been sent three codes inside the window all
   answer exactly the same, because any difference is an answer to the question above. The cap is
   three per fifteen minutes and exists against a different abuse — a form that takes an address
   and emails it is a way to fill a stranger's inbox — so refusing it *visibly* would undo the
   equal reply. The screen therefore says *"if that address has an account"* and never *"we have
   sent"*, and a test asserts those words, because that hedge is exactly what gets "improved" away.
4. **The code is verified before its state is read, and that order is the ruling.** Criterion 4
   asks for a clear error on an expired or used code, and giving it safely depends entirely on the
   order: a stranger typing `000000` at an address whose code had lapsed must be told nothing,
   while somebody who typed the right six digits has already proved they can read the email and may
   be told `expired`, `already_used` or `too_many_attempts`. One code — `RESET_CODE_INVALID` — for
   all of it, with the reason in `D51`'s `details.fields` only when the digits were right.
5. **`RESET_CODE_INVALID` is a 401, not the 400 it was registered as.** A well-formed request
   carrying a credential that does not check out is not a malformed request. Corrected in
   `@tourpass/shared` rather than worked around in the controller.
6. **The lookup window outlives the code, and the two are not one number.** A code is found by when
   it was made; a window as short as the code's own life drops the token at the instant it expires,
   so the `expired` answer ruling 4 exists for **can never be given**. `RESET_CODE_LOOKUP_MINUTES`
   is four times `RESET_CODE_MINUTES`: a code is *recognised* for an hour and *works* for a quarter
   of one. Found by running it, not by reading it — see below.
7. **A reset revokes every session on every device and starts none.** Somebody resetting a password
   is often somebody who thinks another person has it, so leaving that person's phone signed in
   would make the reset theatre. It does not sign the customer in either: a flow whose purpose is
   to end every session should not end by starting one, and the page sends them to the form.
8. **Two public routes, and the path is pinned on both sides.** `/forgot-password` asks,
   `/reset-password` spends — and the second is the address the emailed button opens, so it stands
   on its own and asks for the address as well as the code. The backend builds that button as
   `${PUBLIC_APP_URL}/reset-password` and the two workspaces share no code by design, so each side
   pins the string in its own spec and a rename fails there rather than arriving as a dead link.

**What this cost to get wrong once, and it is the entry's most useful part**

Ruling 6 is a defect that every test passed. Both the unit spec and the integration spec had
back-dated `expiresAt` **alone** and left `createdAt` at now — a state the real path never produces,
because the two move together — so an expired code reported its reason in the tests and reported
nothing at all in the product. It was found by typing a real code into the running API an hour after
asking for it. That is the test double that lies, for the fourth time in this repository
(`SessionMiddleware`'s request double, the Prisma error shape, `addon-quote`'s own unit test, this).
The integration test now back-dates both dates and was watched failing against the old window.

**Follow-ups**

- [x] `attempts` on `login_tokens`, and the column's comment corrected.
- [x] `password_reset_code` added to `OutboxTemplate`, with the template in both languages.
- [x] `D44`'s forgotten-password follow-up closed: the link is on the sign-in page.
- [ ] **The per-IP figure is still `D19` open item 1.** These two routes are rate-limited at the
  API's configured number, which is five in fifteen minutes shared by everyone behind one address.
- [ ] Nothing suppresses a bounced address, so a reset code sent to a dead mailbox bounces in
  silence (`D53`'s own open item).

## D55 — A trip is reached by reference **and** customer, and a refusal says nothing more

**Status:** Decided — 2026-12-24, while building `TP-49` (`UC-B10`).
**Decision owner:** engineering.
**Found by:** writing the first route in this product that answers with **somebody's own data**.
Everything before it was either public (the catalogue, a quote) or about the caller themselves (a
session, an account). A booking belongs to one customer and is named by a string that travels in
an email, so for the first time the question *whose is this?* has to be answered on every request.

**Context**

Every confirmation and every balance reminder this product has sent since `TP-53` carries a button
pointing at `${PUBLIC_APP_URL}/trips/<ref>`, and **no such page existed** — the link in each one
went nowhere. `TP-49` is that page, and `TP-50`, `TP-51` and `TP-52` are three more routes under
the same `/trips/:ref`: the invoice, the balance payment and the cancellation. Whatever this one
decides, those three copy.

**Decision**

1. **The customer is part of the lookup, not a check after it.** `findFirst({ where: { ref,
   customerId } })`, with the id taken from the session actor and never from the request. There is
   deliberately no code path that reads a booking and then decides whether to return it: a
   comparison can be forgotten, a `where` clause cannot be half-written. `@CustomerId()` throws on
   its own if the actor is not a customer, so a route that forgets `@RequireActor` fails closed —
   which was watched happening: removing the guard changed no test, because the decorator caught it.

2. **A reference that is not yours answers `404`, not `403`.** A 403 says *that reference exists
   and is not yours*, which is a reference checker — and `TP-41` makes the number random precisely
   so that nobody can enumerate bookings. The two refusals have to be **indistinguishable**, so the
   integration test asserts them against each other rather than each on its own.

3. **A malformed reference and somebody else's reference are one sentence to the reader.** The page
   folds `404` and `422` into *we have no trip with that reference*. Telling them apart on screen
   would undo ruling 2 from the other end: anyone could learn which strings are references.

4. **`cost_minor` is absent from the shape, not stripped by a serializer.** `booking_addons` keeps
   what an extra costs TourPass beside what it sold for, and the public quote published that field
   for a fortnight before the `#45` review caught it. A customer is no more entitled to it than a
   stranger, so `MyTripAddon` has no such field to fill in and a test asserts the word does not
   appear in the response at all.

5. **Money is three figures from the server, never two and a subtraction.** `outstandingMinor` comes
   from `modules/booking/domain/balance.ts`, the one rule that decides what is owed. A page that
   worked it out for itself would be the frontend deciding money, and a second copy of the rule.

6. **A single path or query parameter names itself in `details.fields`** — a correction *inside*
   `D51` rather than a new shape. `ZodValidationPipe` had `ArgumentMetadata` in its signature and
   ignored it, so for a bare-string schema zod's empty path went straight through: **seven
   operations answered a malformed `slug` or `ref` with `path: ''`**, which tells a client nothing.
   Nest knows the name and hands it over; the pipe uses it now. Nothing had ever asserted a
   parameter's path, which is why this survived `D51`'s own pass.

**Consequences**

- `TP-50`, `TP-51` and `TP-52` inherit rulings 1–3 without deciding them again. A new route under
  `/trips/:ref` that reads the reference without the customer is a bug, not a variation.
- The trip page publishes **no queue position and no other customer's anything**. It also carries no
  tab bar: this is the second page behind the guard, and `D44`'s line — a shell arrives with the
  pages it leads to — still holds.
- Ruling 6 changes the contract's *behaviour* and not its schema: `details.fields` was already
  declared on every portal (`D51`), and what changes is that the field is filled in.

**Follow-ups**

- The balance a trip shows is read-only until `TP-51` puts a "Pay the balance" button on it.
- The invoice `TP-45`'s criterion 2 asks for is still `TP-371`, so the trip page links to none.
- Arabic's **dual** is still unhandled: `singleRooms: 2` wants غرفتان and the catalogue has one
  singular and one plural, the same gap `TP-47` recorded for seats. It is ICU plural syntax and a
  change to the message guard, so it is written down rather than half-done.

## D56 — One invoice per booking, numbered from a counter row, and submitted outside its own transaction

**Status:** Decided — 2026-12-24, while building `TP-371`.
**Decision owner:** engineering, inside `D31 §3`.
**Found by:** `TP-51` (`UC-B12`, download an invoice) being at the top of the backlog with its
first acceptance criterion — *"given a succeeded payment, an invoice with a yearly sequence number
exists for it"* — naming a task ranked **after** it. The same inversion as `TP-46`/`TP-41` and
`TP-103`/`TP-53`: the story that needs the mechanism was ranked ahead of the mechanism.

**Context**

`D31 §3` settled the shape two years of this register ago and left everything inside it open: the
`invoices` and `invoice_lines` tables have existed since `TP-88`, nothing had ever written a row,
and `TP-45`'s second criterion (*"an invoice is issued"*) and `TP-53`'s first (*"the confirmation
with the invoice"*) have both been recorded as open ever since. `D11` — whether Egypt's
e-invoicing reaches a tour package — cannot be answered until `D27` produces a registered company,
so every ruling here has to be one that an answer to `D11` does not invalidate.

**Decision**

1. **One invoice per booking, not one per payment.** The prototype says so in `invoice-kit.js`'s own
   header — *"invoice: a booking's invoice (one per booking)"*, with payments as receipts — and it
   is also what an invoice *is*: a document for a sale, not for a transfer of money. The deposit
   therefore issues it and the balance issues nothing, which is the same condition `D53` uses to
   choose between the confirmation and the receipt. Enforced by
   `invoices_one_per_booking_idx`, a **partial** unique index: a credit note carries the same
   `booking_id` and a plain unique index would refuse the first refund.

2. **One series, `TPI-<year>-<sequence>`, from a counter row locked in the issuing transaction.**
   The scheme is the prototype's and its arithmetic deliberately is not — `Math.max(...used) + 1`
   over the invoices it can see, which is the same mistake as its `3200 + db.bookings.length`
   booking reference. Reinstating it and running six issues at once fails **every time** with
   `Unique constraint failed on invoices_number_key`: two documents, one number.
   It is **not a PostgreSQL `SEQUENCE`**, and that is the subtler half. A sequence deliberately
   keeps its value through a rollback, so every abandoned booking would burn a number and the
   series would be full of holes — and a gap is the first thing an auditor counts. A counter row
   un-increments with the transaction that failed, so the sequence has no holes **and** no
   duplicates.

3. **No VAT until `D11`.** `invoices.vat_minor` stays 0, `subtotal` equals `total`, and the planned
   `domain/vat.ts` is **not built**. A rate written now would be a tax ruling made in a domain file
   by whoever was nearest, and `D11` is the entry that owns it.

4. **The figures come from the booking's typed columns, and the trip line is the remainder.**
   Never from `priceSnapshot`, which is `jsonb` — the untyped blob that has cost this repository
   four defects (`TP-33`, `TP-440`, `TP-43`, `TP-46`), each one a type that did not declare the
   data. One line per add-on from `booking_addons`, and the trip is what is left of
   `booking.totalMinor` after them: a voucher and a deal both come off the trip price and never off
   the extras, so dividing the trip back out per head would print a unit price nobody was charged.
   Taken as the remainder, the lines add up to the booking's own total **by construction**.

5. **Issuing is a call inside the confirming transaction; submitting is a job outside it.** The row
   commits with the sale or not at all — an invoice for a booking that rolled back is a numbered
   legal document for something that never happened. Handing it to an authority is the opposite
   case: a government portal on the end of a network call must never be able to hold a traveller's
   booking confirmation open, which is `D36`'s argument one table over. So `submit-invoices` runs
   every five minutes, locks one invoice at a time with `FOR UPDATE`, and a failure simply leaves
   it for the next run — the behaviour a portal that may be down for a day actually needs.

6. **`invoices.submission_id` and `invoices.submitted_at` exist now, with nothing to put in them.**
   `D31 §3` promises that ETA submission is "an adapter plus the returned UUID stored on the
   invoice — not a rewrite", and a promise with no column behind it is a promise plus a migration.
   The no-op adapter answers `submissionId: null`, which is a complete answer and not a missing
   one: that column means *the authority acknowledged this document*, and at launch nobody did.

7. **No event, for `D53`'s reason.** The planned `listeners.ts` was to be `PaymentSucceeded →
   invoice`, and pg-boss delivers **at least once**: a handler that writes a numbered document can
   be handed the same event twice, and nothing in `invoices` would tell the second apart from a
   genuine re-issue. The confirming transaction is already guarded by
   `payment_events.provider_event_id`. A refund's credit note may yet be an event, because nothing
   guards *that* — which is `TP-51`'s question, not this one's.

**Consequences**

- `TP-45`'s second acceptance criterion and `TP-53`'s first are **met**, after six days and one day
  open respectively. Both were recorded on their issues rather than quietly counted.
- `modules/invoicing` is the tenth domain module, and the worker's fifth scheduled job.
- The partial unique index is written in SQL because Prisma's schema language cannot express one,
  so `prisma migrate dev` does not know about it and would offer to drop it. An integration test
  reads `pg_indexes` and fails if it is gone — a silently lost guarantee turned into a red test.
- A credit note draws on no series yet. `TP-51` decides whether it shares `TPI` or takes its own,
  which is why `invoice_counters` is keyed by series rather than being a single row.

**Follow-ups**

- `TP-51` (`UC-B12`): the invoice a customer can read and download, and the credit note. Its
  rendering is the planned `invoice-pdf.renderer.ts`, and `MediaAsset.pdfId` is already on the row.
- `D11`, when it closes: a VAT rule, `domain/vat.ts`, and an ETA adapter behind the port. Nothing
  else should have to change, and if something does, this decision was wrong.
- Nothing has ever been submitted to a real authority, exactly as nothing has ever been charged
  through real Paymob credentials (`TP-100`). The adapter that will be is not written.

## D57 — A credit note is its own series, and an invoice is read on screen as well as downloaded

**Status:** Decided — 2026-12-26, while building `TP-51`.
**Decision owner:** the founder for ruling 1, engineering for the rest, inside `D56`.
**Found by:** `TP-51`'s third acceptance criterion — *"given a refund, then a credit note appears
next to the original invoice"* — against a schema that has `invoice_kind: invoice | credit_note`
and `invoices.credit_for_id`, and a `D56` that had left what a credit note *is* entirely open.

**Context**

`D56` built the invoice and named `TP-51` in its own follow-ups: *"the invoice a customer can read
and download, and the credit note"*. Four things in it were undecided, and three of the four are
only visible once something has to be drawn.

**Decision**

1. **A credit note is drawn from its own series: `TPC-<year>-<nnnn>`, never the invoice series.**
   The founder's call. `invoice_counters` is keyed by series precisely so that this is a row and
   not a migration (`D56`), and `invoiceNumber()` already took the series as an argument. The
   reason is arithmetic rather than taste: `TPI-2026-0145` is the hundred and forty-fifth **sale**
   TourPass has made, and a shared series makes that number the hundred and forty-fifth *document*,
   so an auditor counting sales from the sequence counts refunds among them. `INVOICE_NUMBER` is
   `^TP[IC]-\d{4}-\d{4,}$` — one pattern for the route to validate, two series behind it.

2. **The issuing command is built now, although nothing refunds yet.** `UC-S15`, the refund, is
   unbuilt and in no sprint, so `IssueCreditNoteCommand` has no caller — the same position
   `TP-370`'s state machines, `TP-99`'s seat lock and `TP-100`'s gateway were all in, and said on
   the issue the same way. It is built because the *criterion* is this story's and the thing a
   criterion needs cannot be a later story's; the alternative is a page that shows credit notes
   against data nothing can create, verified by a row inserted by hand.

3. **The PDF is rendered when it is asked for and stored nowhere.** `invoices.pdf_id` stays null
   and no bucket is involved. Every figure is frozen in `invoice_lines`, so a render twenty years
   later reproduces exactly what was charged; storing one instead would add a file to back up, a
   key to keep, a regeneration command for the day the template changes, and a second answer to
   "what does this invoice say". `regenerate-pdf.command.ts` stays planned and unbuilt for that
   reason.

4. **The document is read on screen as well as downloaded, and the link is the API's own address.**
   *"View and download it as a PDF"* is two things: the page draws the document as HTML — a PDF on
   a phone is a pinch-and-scroll of something designed for A4, and a screen reader gets a table of
   figures out of HTML and a picture of one out of a PDF — and one `<a href>` opens
   `GET /invoices/:number/pdf`, which the session cookie already travels with. `inline`, not
   `attachment`: every browser's PDF viewer has a save button, so one link is both halves, while
   `attachment` is only the second and makes checking a figure a download and a file manager.
   The address is built from `apiUrlFor` (`TP-85`), never written down.

5. **Arabic needs an embedded font, and the library's own `direction` does not work.** Measured,
   not assumed. `@react-pdf/renderer` draws Arabic as boxes with no embedded font, so **Cairo**
   ships in the repository under its OFL licence; with it, the library shapes Arabic correctly —
   joined letters, right-to-left lines, Arabic-Indic digits. But `direction: 'rtl'` is **declared
   in its style types and changes no layout at all**, on the page or on a row, so the Arabic page
   is mirrored by hand: one stylesheet per direction, `flexDirection: 'row-reverse'`, and
   `start`/`end` in place of `left`/`right`. A declared property that is not implemented is worse
   than a missing one, because it reads as handled — `invoice-pdf.renderer.spec.ts` therefore
   asserts the mirroring, since no assertion about a *rendered* page would catch it coming back.
   And **no Latin inside an Arabic line**: a mixed run comes out in the wrong order, so every label
   and every figure is its own element, which a table wants anyway, and `credit-note.ts` keeps the
   one sentence it generates free of Latin.

6. **A document that is not yours answers 404**, inherited from `D55` and not decided again. It
   matters more here than on a trip: an invoice number is a **sequence**, so confirming one exists
   hands back a count of every sale TourPass has made. The refusals are asserted against each
   other, in both directions.

**Consequences**

- `vouchers`-style nesting on the list: a credit note is returned **under** the invoice it
  corrects, not beside it, because a refund only means anything next to the sale it takes back and
  a flat list sorted by date eventually separates the two.
- `invoice-counter.ts` is extracted from `IssueInvoiceCommand`, so both issuing commands number
  from one allocator. Two copies of a counter is one counter and one duplicate number — the fault
  this repository has recorded six times in other forms.
- `prisma-invoice.repository.ts` stays planned and unbuilt: every query here reads Prisma directly,
  as every other module does, and a repository class in front of one table is indirection with no
  second implementation behind it.
- `POST /codes/validate`'s shape of mistake is avoided again: there is no "does this invoice
  exist" endpoint. The list and the document are the only two questions, and both are answered
  only to the account they belong to.

**Follow-ups**

- `UC-S15`, the refund: the caller `IssueCreditNoteCommand` is waiting for. Until it exists, a
  credit note can only be created by a test or by hand, and that is on `TP-51`.
- `D11`, when it closes: a credit note is a tax document too, so whatever `vat.ts` decides applies
  to both, and the ETA adapter submits both.
- The font is the only binary this repository ships for rendering. If a second script is ever
  needed — `D50` keeps 25 more languages as an overlay the schema already fits — it is another
  file here and a line in `fonts.ts`, not a redesign.

## D58 — A balance is paid from the account that owes it, and all of it at once

**Status:** Decided — 2026-12-26, while building `TP-50`.
**Decision owner:** the founder for rulings 1, 2 and 3; engineering for the rest, inside `D55`.
**Related:** `D7` (the browser never sends a total), `D38` (a password at the end of booking),
`D45` (`geoPay`, deferred), `D55` (a trip is reached by reference **and** customer), `D56` (one
invoice per booking), `UC-B05`/`TP-45`, `UC-B11`/`TP-50`

**Found by:** `TP-50` being the last unbuilt half of a payment flow whose other half shipped on
2026-12-18. `TP-45` built *deposit or full*; `amountFor` has answered `kind: 'balance'` ever since,
and `TP-53` already credits one. What nothing had decided is **who may pay it, how much of it, and
what it earns**.

**Context**

The prototype's client app offers **three** amounts, not two: `payAmountOpts` in
`design/tourpass-app.html` is *Pay the deposit*, **"Pay part now — choose any amount from the
deposit up to the full price"** (a percentage slider, defaulting to 50), and *Pay in full*. We
built two, and nobody had recorded the third as a choice rather than an omission.

Two further things were unsettled and only visible once a second route had to exist.
`TP-50`'s own criterion 2 asks that *"a receipt and final invoice are sent"* — written 2026-11-27,
a month before `D56` ruled one invoice per booking. And the only checkout in the product is the
website's, which is **anonymous on purpose** and had no idea a balance was a different thing from
a first payment.

**Decision**

1. **The whole balance, never a part of it.** The criterion's own words are *"I pay exactly that
   amount"*. Three reasons behind the founder's call, and the second is the one that would have
   bitten: `booking_payment_status` has no member for *partly paid*, so a part-payment would sit
   at `deposit_paid` for ever and `send-balance-reminders` would go on chasing a customer who had
   just paid most of what they owed. The third is that the `part` option lives in
   `tourpass-app.html`, **one of the nine files `D45` records as a version behind the artifact** —
   so porting a rule out of it is the exact mistake that entry exists to prevent. The prototype's
   slider is not rejected on its merits; it is deferred with `D45`, and `PayableChoice` stays two
   words wide.

2. **The balance issues no document. The invoice the deposit issued *is* the final invoice.**
   `D56` ruling 1 settled that a booking is invoiced once, for the whole trip, when it becomes a
   sale — and that invoice already carries the full price, not the deposit, so a customer who has
   paid their balance can download the finished article from `TP-51`. A second `TPI` number
   against one sale is precisely what `D56` and `D57` were written to stop. The balance earns a
   **receipt**, which `ApplyPaymentEventCommand` has sent since `D53`. Criterion 2's wording is
   read that way rather than built literally, and that reading is on the issue.

3. **The anonymous checkout takes a first payment only; a balance goes through the client
   dashboard.** `POST /api/v1/website/bookings/:ref/payments` is anonymous because `D38` gives a
   visitor their password at the *end* of booking — there is nobody to sign in as when the deposit
   falls due, and that is the whole of what anonymity buys. By the time there is a balance there
   is an account. So `needsAccount(kind)` refuses a `balance` without one, and
   `POST /api/v1/client/trips/:ref/payments` is where it is paid, with the customer **part of the
   lookup** and a stranger's reference answering `404` (`D55`).
   It reveals nothing new: asking for a *deposit* on the same booking has answered
   `deposit_already_paid` in the same place since `TP-45`.

4. **The route carries no body at all** — not an amount, not a currency, not a choice. This is the
   strongest form of `D7` in the product: the website's checkout at least asks *deposit or full*,
   and here there is nothing to choose, so there is no figure for a browser to name and none for
   anybody to tamper with. It also means the request cannot drift from the rule: the amount is
   `outstandingMinor` or it is nothing.

5. **A cancelled or completed booking takes no money.** Found while building this story and fixed
   in it, not filed: nothing anywhere checked the status. `CreatePaymentIntentCommand` read it
   only to decide the `held → pending_payment` move, so a booking `UC-J01` had already cancelled —
   which it does every five minutes to any unpaid hold — would have been handed a working checkout
   page and charged for seats it no longer holds. `PAYABLE_STATUSES` is `held`,
   `pending_payment`, `confirmed`; `completed` is out for the same reason `balance.ts` stops
   reminding at the start date, because money owed on a trip somebody has already taken is a
   conversation with staff and not a self-service card payment.

6. **The page believes nothing the provider's redirect carries.** The return address is
   `${PUBLIC_APP_URL}/trips/<ref>?paying=1`, and `?paying=1` is a **hint to wait**, never a claim
   that anything was paid — Paymob's own documentation says not to use the browser callback to
   update an order, and anybody can open that URL with anything on it. The figures on the page are
   whatever `GET /trips/:ref` answered, so the notice is drawn only while something is still owed
   and says *confirming*, not *received*. The redirect usually beats the callback, which is why
   the notice exists at all.

7. **Hiding the button is a courtesy, never the control.** Criterion 3 — *"given nothing is owed,
   then the pay button is hidden"* — is enforced in the component rather than at each call site,
   because a condition written twice is a condition the second writer forgets. A settled trip
   renders **nothing**, not a disabled button, which would invite *why can I not pay?* on a trip
   that is already paid. The route refuses it with `409` whatever the page draws.

**Follow-ups**

- `D45`, when `D26`'s open item 1 is answered: the prototype's part-payment and its percentage
  slider are revisited with `geoPay`, not before. If it is adopted, `booking_payment_status` needs
  a member for *partly paid* and `send-balance-reminders` needs to know what to chase.
- `TP-52` (`UC-B13`, cancel a trip) is the last route under `/trips/:ref` and inherits rulings 3
  to 5 as `TP-50` inherited `D55`.
- `UC-S15`, the refund, is what makes `acceptsPayment` matter in the other direction: a refunded
  booking is `confirmed` with `booking_payment_status: refunded`, and whether that may be paid
  again is a question nothing asks yet.

## D59 — A refund is the window or a tier, taken out of the newest payment first

**Status:** Decided — 2026-12-27, while building `TP-52`.
**Decision owner:** the founder for rulings 1, 2 and 3; engineering for the rest, inside `D55`
and `D58`.
**Related:** `D7` (the browser never sends a total), `D45` (`geoPay`, deferred), `D47` (an
expired hold is cancelled only on a definite answer), `D55` (a trip is reached by reference
**and** customer), `D56` (one invoice per booking), `D57` (a credit note is its own `TPC`
series), `D58` (a balance is paid from the account that owes it), `UC-B13`/`TP-52`,
`UC-J01`/`TP-76`, `UC-S15`

**Found by:** `TP-52` being the last route under `/trips/:ref`, and the first thing in the
product that gives money **back**. `TP-76` has cancelled an unpaid hold since 2026-12-21, which
needs no refund and no policy; a traveller cancelling a confirmed trip needs both, and the
prototype publishes two rules for it that cannot both be true.

**Context**

The prototype says, on the site, in the policy block, in the FAQ and in the checkbox a visitor
ticks before booking: **"Free cancellation up to 24 hours before departure."** It also renders, on
the same programme, a table of **"{d}+ days before: {p}% back"**. If both applied, the table would
be dead copy: anything 14 or 30 days out is also more than 24 hours out, so the free window would
answer every row of it. Read against `design/tp-store.js:4051` — `policy: (p, db) => ({ freeH:
pxNum(po.freeH, 24), rules: (po.rules || []).sort(...) })` — and the admin's own validation at
`tourpass-admin.html:17010`, they are **two settings on one programme**, and `freeH: 0` is how a
programme that sells by tiers switches the window off. They are alternatives, not layers.

The prototype's client app then contradicts the published promise outright.
`design/tourpass-app.html:5069` gates cancelling on `hrsAgo < 24` — twenty-four hours **from the
moment of booking**, not from departure — and `:5072` refunds `min(netPrice × pax, paidUsd)` into
a wallet, ignoring the policy it displays. Both are demo shortcuts of the kind `CLAUDE.md` lists,
and neither is ported.

Nothing in the seed configures a policy at all: `seed-db.json` has no `programs` collection and
`meta` carries no `policy` block, so all twelve programmes take `freeH: 24` and no tiers. The
same thing `TP-90` found for pricing and `TP-97` for schedules — **the defaults are the behaviour
of the whole catalogue**, not a corner case.

**Decision**

1. **The window, then the tiers, then nothing.** Inside the free window — the trip leaves in more
   than `freeCancellationHours` — everything paid comes back. Outside it, the **highest tier whose
   day threshold is still met** decides the percentage: 34 days out with tiers at 30 % and 14 %
   takes the 30-day one. No tier met, or none configured, and nothing comes back. The terms are
   the ones **snapshotted on the booking** (`D7`), so a programme whose window was shortened last
   week does not shorten it on a trip booked under the old one.

2. **Newest payment first.** A refund is taken out of the most recent succeeded payment, then the
   one before it, each as its own `Payment` row of kind `refund` carrying `refundForId`, and the
   whole refund earns **one** credit note (`D57`). The provider refunds a transaction, not a
   booking, so the allocation has to exist somewhere; newest first is the one a customer can
   follow — the money goes back where it most recently came from — and it keeps the common case
   to a single row, because the newest payment is usually the largest.

3. **Cancelled at once; the refund follows.** One transaction cancels the booking, releases the
   seats, saves the decision and writes the credit note. Sending the money to the provider happens
   **after** it commits, and a provider that will not answer **never blocks the cancellation**:
   the row says what is owed, `refundSentMinor` says what actually went, and the difference is a
   job for a person. This is `D47` the other way round — there, an unanswerable provider blocks a
   *cancellation* because a paid booking must not lose its seats; here the seats are the
   traveller's own to give back, and holding them hostage to an API call would be the worse
   failure.

4. **The reason is always shown and always saved**, not only when the refund is nothing.
   `cancellation_refund_reason` is `free_window | tier | nothing_paid | window_closed`, stored on
   the booking beside `cancelled_at` and `refund_minor`. Criterion 3 asks for the reason when no
   refund is due; somebody getting **everything** back is owed the same sentence, because it is
   what tells them the window exists and that they were inside it. `refund_minor` is nullable
   because a booking that was never cancelled has no answer — **0 is a real answer, not an
   absence**.

5. **The refund is capped at what was actually paid.** 50 % of a trip whose deposit alone has been
   paid is more than the deposit, and a provider cannot give back money it never took. So the
   figure is `min(round(total × pct), paid)`, and the preview shows that figure rather than the
   percentage's arithmetic.

6. **Self-service cancelling is offered on `held`, `pending_payment` and `confirmed`, and on
   nothing else.** A trip whose start date has passed answers `trip_started`, one already
   cancelled answers `already_cancelled`, and anything else answers `not_cancellable`. **The
   server decides**: `GET /trips/:ref` carries `canCancel`, and the page never compares its own
   dates — the same rule as `TP-50`'s hidden button, enforced in the command whatever the page
   draws. A started trip is a `409`, not a hidden link.

7. **No cancellation email.** The person is looking at the figure and the reason on the screen
   that did it, and the **credit note is the durable record** — `TP-51` already lists it under the
   invoice it corrects, which is what `D57` designed it for. An eighth `outbox_template` member
   and a migration for it buy a second copy of what the customer has just read. `UC-J03`'s
   waitlist offer still reads `BookingCancelled`, which this publishes as `TP-76` does.

**Consequences**

- `booking.prisma` gains `cancelled_at`, `refund_reason` and `refund_minor`; `payments.prisma`
  gains `refund_for_id` with a self-relation, so an original payment can be marked
  `succeeded → refunded` through the state machine (`TP-370`) and two partial refunds against one
  payment mark it once.
- `PaymentGateway` gains `refund(request)`, which answers with its outcome rather than waiting for
  a callback: a refund callback from Paymob carries the **original** order's reference, so a
  webhook cannot tell this adapter which refund it is about.
- `CancelTripCommand` lives in `modules/payments`, not `booking`, for `TP-76`'s reason: it is the
  only module allowed to see both halves without a cycle.
- The free window is read in **Cairo days and hours** (`D12`), which is why
  `@tourpass/shared` gains `cairoDayStart` and `cairoDaysBetween`.

**Follow-ups**

- **`UC-S15`, a staff refund, is still unbuilt** and is in no sprint.
  `IssueCreditNoteCommand` has no caller outside this flow, and
  `payments/application/commands/refund-payment.command.ts` stays planned rather than written: a
  refund a staff member chooses the amount of is a different decision from one a policy computes.
- **Nothing has ever been refunded through real Paymob credentials.** The endpoint and its
  `transaction_id` / `amount_cents` body come from Paymob's own Postman collection, like the rest
  of that adapter (`TP-100`); `D27` has produced no merchant account, so it has been run against
  `FakeGateway` only. A **void** is still not built, because nothing knows whether a payment has
  settled yet.
- **A refund that the provider refused leaves money owed and nothing chasing it.** The row says
  so — `refundSentMinor` below `refundMinor`, with the failure logged — but no screen shows it and
  no job retries it. `TP-11`'s admin is where that belongs.
- `D45`, when `D26`'s open item 1 is answered: `geoPay`'s pay-on-arrival booking has nothing to
  refund and a *contacted* flag instead, so this policy is revisited with it.

## D60 — The website is server-rendered per request, so a client component may read the search

**Status:** Decided — 2026-12-28, while building `TP-460`.
**Decision owner:** engineering. Nothing about it is a business rule; it is how the site is
rendered, and the answer came from measuring the build rather than from a preference.
**Related:** `D34` (one app built once per portal), `D50` (two languages, and the currency is a
settings row), `UC-W07`/`TP-39`, `UC-B07`/`TP-47`, `UC-J03`/`TP-78`, `TP-460`

**Found by:** `TP-78`, reading a live page's own markup. The waitlist offer email sends a visitor
to `/book/<slug>?offer=<token>`; switching language there went to `/ar/book/<slug>` and the offer
was gone, so the page opened on the ordinary form with their own date reading **full** — the one
thing that email exists to prevent. Every filtered list had lost its filter the same way since
`TP-39`.

**Context**

`LanguageSwitcher` draws two links and points them with `usePathname()`, which answers with a
path and **no search**. The obvious repair is `useSearchParams()`, and the reason it was raised as
a decision rather than fixed in two lines is Next.js's own rule: calling that hook opts the client
component tree **up to the closest `Suspense` boundary** into client rendering, and this switch
sits in the site header, which every page renders. On a statically rendered site that would mean
one of three unpleasant answers — a `Suspense` boundary whose fallback is the only thing in the
static HTML, each page threading its own `searchParams` down into the header, or a switch that
reads `window.location` after mount and renders one thing on the server and another in the
browser.

**None of them applies here, and that is a measurement.** `next build` on `apps/website`
reports every route as `ƒ (Dynamic)`:

```
┌ ○ /_not-found
├ ƒ /[locale]
├ ƒ /[locale]/book/[slug]
├ ƒ /[locale]/book/payment-return
├ ƒ /[locale]/destinations
├ ƒ /[locale]/programs
└ ƒ /[locale]/programs/[slug]
```

Not one page of this site is prerendered, and it was never going to be: every route reads the
currency cookie before it can price anything (`D50`), the catalogue comes from the live API, and
`/programs` and `/book/[slug]` read their own `searchParams` already. The single static entry is
Next's **built-in** `/_not-found` — there is no `src/app/not-found.tsx`, so it does not render the
site shell and never draws this switch.

**Decision**

1. **A client component in `apps/website` may read `useSearchParams()` with no `Suspense`
   boundary around it**, because there is no statically rendered tree to opt out of. The day a
   route is deliberately made static, the boundary becomes this entry's follow-up rather than a
   surprise, and `next build`'s own route table is where that shows.

2. **The language switch carries the whole query string**, appended with `.toString()` rather than
   rebuilt from an object: that keeps the parameters in their order and keeps a repeated key
   (`?city=luxor&city=aswan`), which `Object.fromEntries` would collapse to one.

3. **The currency switch is left alone and is not the same problem.** It is buttons, not links —
   the currency is deliberately not in the address, or every page would have two URLs with the
   same content — and `router.refresh()` re-renders the address the visitor is already on, search
   and all.

4. **The search is not threaded down from pages.** It would put a prop on every page for the
   benefit of one component in the layout, and a page that forgot it would fail exactly the way
   this did: silently, with a valid link to the wrong page.

**Measured, not assumed**

`next-intl`'s `Link`, given an explicit `locale`, writes the prefix even for the default language,
so English comes out as `/en/programs?city=luxor` and not `/programs?city=luxor`. That is its own
behaviour and the right one — the middleware then takes the language from the address rather than
from the cookie it is about to replace — and `/en/...` settles on the canonical `/...` in one hop.
The spec asserts the values a browser is actually given rather than the ones the routing config
reads as if it should produce.

**Follow-ups**

- `language-switcher.spec.tsx` is the guard: five cases, including a repeated parameter and a page
  with no search at all. Watched failing — the search dropped turned **4 of 5** red, and the one
  that correctly stayed green is the page with nothing to carry.
- If a route is ever made static, wrap the switch in a `Suspense` boundary whose fallback is the
  path-only switch, so the static HTML still carries two working language links.

## D61 — A payment difference is an audit row, and the provider's figure is what was paid

**Status:** Decided — 2026-12-29, while building `TP-80`.
**Decision owner:** founder on where the flag goes and what Finance sees; engineering on the rest.
**Related:** `D28` (the gateway port and its fake), `D36` (the outbox, and why a side effect waits
for a commit), `D47` (an unanswerable provider blocks a cancellation), `D26` (one currency at
launch, and a rate is a settings decision), `UC-J05`/`TP-80`, `TP-461` (the audit log writer)

**Found by:** reading `TP-157` in full. `UC-J05`'s second criterion is *"given a difference that
cannot be resolved, then it is flagged for Finance"*, and **nothing in this product compared the
two figures at all**. `ApplyPaymentEventCommand` credited `payment.amountMinor` — our figure — and
never once looked at `event.amount`, in the webhook path and the inquiry path alike. A provider
that took a different amount was recorded as having taken ours, silently, since `TP-101` landed on
2026-12-18.

**Context**

Four things had to be chosen and the issue deliberately left all four open, with the note that
*"the smallest honest thing is better than a table nobody reads"*.

**The decision**

1. **The flag is a row in `audit_log`**, written by `RecordAuditCommand` inside the same
   transaction as the payment it is about, with `actor: { type: 'system', id: null }`, action
   `payment.reconcile-mismatch`, `before` our figure and `after` theirs. Four alternatives were
   considered and each is worse:
   - a new `payment_status` member — a mismatch is not a state of the payment, which really did
     succeed, and every exhaustive switch in the module would have to grow a case that means
     "succeeded, but";
   - a column on `payments` — a flag nothing reads, and `TP-75` already builds the screen that
     reads `audit_log`;
   - a row in `payment_events` — **a trap.** `provider_event_id` is unique, so a flag written
     there would make the provider's real callback a duplicate and suppress it;
   - a `BookingNote` — `staff_id` is not nullable, so a job cannot write one;
   - an email to Finance — there is no Finance address, `outbox_templates` has no member for it,
     and a notification is not a record.
2. **`paid_minor` is credited with the provider's figure**, not with ours. It means *money
   received*; a booking credited with what was invoiced is a booking whose balance is wrong in the
   one column an accountant reads, and the error compounds with every reminder
   `send-balance-reminders` then sends or fails to send.
3. **Nothing is credited when the currency differs.** Converting would be a command inventing a
   rate, which `D26` makes a settings decision. The payment is still marked `succeeded` —
   something happened at the provider — and the audit row is what says the total was left alone
   deliberately. It cannot happen while only USD is enabled; it is written now because the day a
   second currency is switched on is the day somebody would otherwise find it in a wrong total.
4. **A succeeded payment that reports no usable amount is credited with our own figure**, and this
   is the ruling that came from running the job rather than from reading the code. **Both**
   adapters fall back to nought when they cannot read an amount — `paymob.gateway.ts` parses
   `Number(transaction['amount_cents'] ?? 0)` — so nought against a success is a **parse failure,
   not a refund**. Believing it would leave somebody who has paid still owing the money: chased by
   `send-balance-reminders`, and eventually losing their seats to `expire-holds`. That is the one
   direction that costs the customer something, so the row's own figure is credited and the
   difference is flagged. A two-way comparison would have shipped the opposite.

**And an unanswerable provider is not a difference.** `Reconciliation` keeps its three members —
`paid`, `unpaid`, `unknown` — precisely so this job cannot confuse *"the provider says nobody
paid"* with *"the provider did not answer"*. A flag raised for the second would send Finance after
a payment that is perfectly fine, and the booking is left exactly as it was for the next run.

**Follow-ups**

- `sentenceFor` in `apply-payment-event.command.ts` carries **no `default`**, so a fourth kind of
  difference fails to compile instead of being logged as a blank — `D51`'s `travellerFieldProblem`
  device. `tsc` refused the ternary it replaced the moment `unreadable` was added, which is how
  ruling 4 came to be written at all.
- The **reverse direction is deliberately not found**: a transaction at the provider with no row
  of ours. `PaymentGateway` has no list-transactions operation and Paymob's published collections
  carry none, so it would be an invented endpoint — `TP-100`'s rule, that an adapter written
  against nothing is worse than none, because it looks finished.
- Nothing has ever been reconciled against **real** Paymob credentials, exactly as nothing has
  ever been charged through them (`D27`). The inquiry's response shape is still a reading rather
  than a fact (`D47`).
- `TP-75` is the screen that shows these rows; until it exists a mismatch is found in a log line
  or by querying `audit_log`.

---

---

## D62 — A staff sign-in is two steps, the TOTP secret is really encrypted, and five wrong passwords lock the account

**Status:** Decided — 2026-12-29, while building `TP-54`.
**Decision owner:** founder on the lock and who hears about it; engineering on the rest.

### Context

`UC-S01`'s first criterion is *"given a staff member with 2FA enabled, access is refused until the
code is right"*, and nothing in the repository had ever asked for a code. `staff.totp_secret_encrypted`
and `staff.failed_sign_ins` have been in `iam.prisma` since `TP-88`, the admin portal did not exist,
and the schema's own comment on `login_tokens.token_hash` claimed *"a leak of this table signs nobody
in"*, which is true of a long random token and false of six digits.

### Decision

1. **A staff member with no second factor signs in on the password alone.** The criterion is
   conditional, enrolment is `enable-2fa.command.ts` and nobody has built it, and every seeded staff
   row has `twoFactorOn: false` — so requiring a code would make the back office reachable by
   nobody. The row's own flag decides; `TP-72` is the screen that turns it on.
2. **The password step answers a challenge, not a session.** `StaffSignInChallenge` is a new table:
   a token stored as a SHA-256 hash, five minutes, five attempts, and the newest one only — asking
   for a new challenge deletes that person's earlier ones, so a token left on another device stops
   working and the table needs no sweep.
3. **The TOTP secret is really encrypted**, by `platform/crypto/secret-box.ts`: AES-256-GCM over
   `node:crypto`, no new library, `v1.<iv>.<tag>.<ciphertext>` in base64url. It is **not inert when
   `SECRET_ENCRYPTION_KEY` is missing**, unlike the bucket (`TP-452`) and the mail transport
   (`D15`): the two ways of degrading gracefully here are storing the secret in the clear and
   signing somebody in without checking their code, and neither is a mode.
4. **Two refusals for the code, because the form does two different things with them.**
   `TWO_FACTOR_INVALID` (401) is wrong digits — stay on the field. `TWO_FACTOR_EXPIRED` (409) is
   *there is nothing left to type against* — go back to the password. The second covers an expired
   challenge, a spent one, one that has had its five wrong codes and a token that names nothing,
   **without saying which**: whoever holds a stolen token learns only that it is finished.
   And the code is verified **before** the challenge's state is read, so a stranger typing `000000`
   is told nothing while somebody who typed the right digits is told why they were too late —
   `D54`'s ruling for the reset code, applied again.
5. **Five wrong passwords lock the account and email the owner.** Not a timed cool-off: the back
   office is where the money and the passport numbers are. A wrong *code* never counts against
   those five, or somebody holding the password could lock a colleague out. The alert is the eighth
   `outbox_template`, `staff_locked`, addressed to the **oldest active owner read from the table**
   rather than to an address in configuration.
6. **The menu comes from the section levels, and the role's name is data.** `GET /auth/me` answers
   the grid reduced from the role's grants (`D37`), and `roles.name` is a translated column — so a
   role an owner creates in `TP-72` arrives with its own name in both languages and needs no key
   written into the dashboard. `levelsOf` is lifted out of `session.service.ts` into
   `platform/auth/role-levels.ts`, because a guard and a menu that disagree about access is the
   fault this project has recorded seven times.
7. **The grid is published as an object with one optional property per section, not as a record.**
   OpenAPI 3.0 cannot describe a map's keys at all, and dropping `propertyNames` silently published
   a model of the wrong shape — orval turned the sixteen levels into
   `const StaffLevels = { NUMBER_1: 1, NUMBER_2: 2, NUMBER_3: 3 }` with no type, so `levels[section]`
   did not compile. `toOpenApi30` now **refuses** a record by name and says what to write instead.
   The frontend then takes the sixteen section names from the contract, which is the only honest
   source: the frontend's `@tourpass/shared` has no access module.
8. **The permission is `settings.audit`'s neighbour, not a new section.** `UC-S01` needs none of its
   own: every admin route guards itself with the section it belongs to, and signing in guards
   nothing.

### Consequences

- `PUBLIC_ADMIN_URL` joins the two public addresses, with no production default and the same refusal
  to start on a localhost value outside development — the lock alert's button outlives the deploy
  that sent it.
- `TP-72` must offer enrolment (`enable-2fa.command.ts`, the QR code and the key, which the prototype
  has copy for in `ax2faScan` and `ax2faKey`) and a way to clear a lock. Until it does, a locked
  account is cleared by hand in the database.
- `D44` is about the **client** portal and not this one. The admin's sign-in screen **is** in the
  prototype, with its copy in both languages (`liTitle`, `liBody`, `liEmail`, `liPass`, `liBtn`), so
  this screen is ported. Three of its controls are deliberately left out: the demo-account list
  (`liDemo`), "keep me signed in" (`liRemember`, because a session's life is the server's, `D13`)
  and the link back to the website (`liBack`, whose address is in no variable this bundle is given).
- The seed wrote `{ en: 'owner', ar: 'owner' }` for every role name, because `seed-db.json` carries
  no name for a role at all. Five of the nine labels are now the prototype's own from
  `admin-strings.js`; the other four are ours and are marked as such in `mapping.mts`.

### Follow-ups

- [x] `TP-72`: clearing a lock — `PATCH /staff/:id` with `unlock: true`, done 2026-12-29.
- [ ] `TP-72` enrolled a **new** staff member at the moment they accept their invitation, and an
      existing account with `twoFactorOn: false` still cannot turn it on: `enable-2fa.command.ts`
      is unbuilt. Every seeded row is in that state, so every seeded account signs in on its
      password alone. See `D63` ruling 4.
- [ ] `TP-75`: the audit screen reads the rows this writes (`staff.sign-in`, `staff.sign-in-failed`,
      `staff.lock`, `staff.two-factor-failed`).
- [ ] A staff member who loses their authenticator has no self-service way back in, by design. The
      owner clears it; what happens when the **owner** loses theirs is not decided.

---

## D63 — Nobody may grant a role that reaches further than their own, and an invitation is the only way in

**Status:** Decided — 2026-12-29, while building `TP-72`.
**Decision owner:** engineering, except ruling 4, which is the founder's (it is how a colleague gets in).

### Context

`UC-S20` is *"manage staff and roles"*, and `D37` had already settled the hard half: the business
thinks in sections and levels, the API thinks in named actions, and a role's grid is **rebuilt from
its grants** rather than stored. What `TP-72` had to decide is what an editor may do with that grid,
and how somebody who is not in the database yet becomes somebody who is. The prototype answers the
second with `emCreate`, which makes a temporary password out of the person's own name, email and
phone — a demo shortcut of exactly the kind `CLAUDE.md` lists.

### Decision

1. **The editor offers only the levels the catalogue can store.** `grantableLevels(section)` reads
   the permission catalogue, so `team` offers `[3, 2, 1]`, `settings` offers `[3, 1]` and fourteen
   of the sixteen sections offer **nothing at all** — each module fills its own in as it lands. Four
   buttons everywhere would let an owner grant a level the database cannot hold, which reads back as
   something else the next time the role is opened. `GET /roles` publishes the lists, so the screen
   never guesses.
2. **A grant carries the permission's own level, not the section's.** Granting `team: 3` stores
   `team.view` at *view* and `team.roles.edit` at *full*, because that is what each code is worth;
   stamping 3 on every row would make `levelsOf(grantsFor(grid))` disagree with the grid it came
   from. The round trip is asserted in `role-grid.spec.ts`, and asking for a level nothing in a
   section needs settles **down** — `settings: 2` stores and reads back as 1, because no settings
   permission is an edit.
3. **Nobody may grant a role that reaches further than their own.** `gridWithin` is the prototype's
   own `aclWithin`, and it closed a real privilege escalation found by an integration test:
   `team.edit` is level 2, so a manager could `PATCH` **their own id** onto the owner role and the
   domain allowed it, because editing your own row is otherwise legitimate — changing your own name
   is. The refusal is `role_above_your_own`, 403, and it is checked against the **effective** grid
   the actor's role reaches rather than against a role name, so a custom role that happens to hold
   everything is treated as what it is.
4. **An invitation is the only way a staff account is created, and the person chooses their own
   password.** The row exists as `invited` with `passwordHash: '!'` — the same value the seed writes
   for all 25 customers, which nothing argon2 produces can match — so an invited account cannot sign
   in before it is accepted, and a lock cannot be spent against it. Accepting takes the link, a
   password and the **first authenticator code** together, so 2FA is enrolled before the account is
   ever active. The prototype's generated temporary password is not ported: a password the system
   knows, derived from values on the same screen, is a password somebody else can work out.
5. **The last active owner may be neither disabled nor demoted**, counted inside the transaction
   that would do it. Disabling ends every session that person holds, in the same transaction, which
   is the point of the action — a disabled account still holding a cookie is a disabled account
   somebody is still using.
6. **A built-in role cannot be edited, and a per-person override is not ported.** The nine roles
   `seed-db.json` carries are the business's own vocabulary; `tourpass-admin.html` has per-person
   permission overrides and `staff` has **no column for them**, so building them would mean a
   migration and a second place a person's access is decided. One place is the role.
7. **`team.edit` is its own permission code.** Reusing `team.invite` for editing a row would mean
   anybody who can invite can also change what a colleague reaches, which is not the same decision.

### Consequences

- `staff_invites` is a new table and `invited` a new `staff_status`; `staff_invite` is the ninth
  `outbox_template`. The invitation link is built from `PUBLIC_ADMIN_URL` (`D62`), and the lock
  alert's address is corrected from `/staff` to **`/team`** — `menuFor` builds every menu entry as
  `/<section>`, so the guessed one would have linked to a route nothing answers.
- Enrolment for an account that already exists with `twoFactorOn: false` is still unbuilt
  (`enable-2fa.command.ts`), so **every seeded staff account signs in on its password alone**.
- The grid is published with one named `SectionLevel` and one named `GridLevel`: without the ids
  zod inlines each union and orval wrote a model per section per schema — ninety-one files in
  `generated/admin/models` for what is two concepts.
- `TP-75` reads the rows this writes: `staff.invite`, `staff.accept-invite`, `staff.update`,
  `staff.unlock`, `staff.disable` and `role.permissions`.

### Follow-ups

- [ ] `enable-2fa.command.ts`: an existing staff member turning their own second factor on, and an
      owner clearing somebody's lost authenticator. `D62`'s last follow-up — what happens when the
      **owner** loses theirs — is still undecided.
- [ ] A role an owner creates is `create-role.command.ts`, which is unbuilt: today the nine seeded
      roles are the only roles, and `PUT /roles/:id/permissions` refuses all of them as built in.
      So the grid editor can be opened and, until a custom role exists, saved for nothing.
- [ ] `UC-S21` is the screen that turns a staff member's own profile and password over to them.

---

---

## D64 — The activity log is paged by cursor and has no total, and its filters live in the address

**Status:** Decided — 2026-12-29, while building `TP-75`.
**Decision owner:** engineering.

### Context

`UC-S23` is *"view the audit log"*, and `TP-461` had already built the writer: `RecordAuditCommand`
takes the caller's transaction, masks on the way in, and `audit_log` has three indexes it has
carried since `TP-88`. What `TP-75` had to decide is how a table that is **written to while it is
being read** is read at all.

The prototype answers part of it and not the hard part. `tourpass-admin.html` has an activity-log
panel inside the Settings hub (`data-tp="st-audit"`): a reverse-chronological list of
`{who, what, target, at}` with an avatar initial and `TpPager` at ten a page. It has **no filters
and no before/after at all**, so both acceptance criteria are ours to design, and the copy —
*"Who changed what, and when."* — is the prototype's own.

### Decision

1. **Keyset paging, and no total.** A page carries an opaque cursor of `(createdAt, id)`, and the
   next page asks for rows older than it. Not `OFFSET`: rows arrive at the top while somebody is
   reading, so page 2 of an offset reader repeats and skips rows, and `OFFSET 20000` reads twenty
   thousand rows to throw them away. No total and no page count either, because `count(*)` is a
   scan of the largest table in the database, re-run for every page, to print a number that is
   stale before it renders. `id` breaks the tie, because `created_at` is millisecond precision and
   two rows written in one transaction share it.
2. **The filters live in the query string.** A `method="get"` form, so a reader can keep a view,
   send it to a colleague and use the browser's own back button — which is what somebody tracing a
   change actually does — and so the whole screen is a function of its address. A cursor is dropped
   whenever anything else changes: it is a position in **one** filtered list and means nothing in
   another.
3. **A Cairo day in, two instants out.** A `date` input holds a day and no time zone; the endpoint
   takes an instant. The offset is **read** (`Intl`, `Africa/Cairo`) rather than written down —
   Egypt is `+02:00` in winter and `+03:00` since summer time came back in 2023, so a hard-coded
   offset quietly misses an hour of rows at each end for half the year (`D12`). The window is
   **inclusive at both ends**, so "the 3rd to the 3rd" is a day and not an empty answer.
4. **Only staff names are resolved, in one second query.** `actorId` is deliberately not a foreign
   key (the log outlives the account), so Prisma has no relation and the endpoint looks the names
   up itself. A customer's or an agent's name is **not** resolved: it is their own personal data,
   and this screen is about what staff did (Law 151 of 2020). Their id is still in the row for
   anybody who needs to follow it. A staff actor with no name is an account that has since been
   deleted, and the screen says so rather than rendering a blank.
5. **The staff filter falls back rather than failing.** Its list of people comes from `GET /staff`,
   which needs `team.view` — a different permission from `settings.audit`. When that is refused the
   filter offers the actors already on the page instead, because a 403 there would turn criterion 1
   into a broken screen for a role that is entitled to read the log.
6. **`audit-log`, not `audit`**, in the route and in the folder on both sides: it is the name
   `structure.txt` has always given the feature, the name of the table, and the thing itself.
   `modules/audit` is the module that owns it — the same arrangement as `TP-72`'s `/staff` and
   `/roles` inside the `team` section.
7. **The log is a panel of the Settings hub, and the hub is a page.** The permission is
   `settings.audit` (`TP-461`), `menuFor` builds one address per section, so the menu's Settings row
   had to lead somewhere: `/settings` is the hub and `/settings/audit-log` is the panel. The list of
   panels lives beside the menu in `core/layout/settings-panels.ts`, not in either feature, because
   the hub links to each panel and each panel links back.
8. **The interceptor stays provided and unapplied.** `audit.interceptor.ts` has existed since
   `TP-461` and is still registered nowhere: applied globally it would record the website's and the
   client dashboard's request bodies — a booking, a password reset — which is not *"every admin
   write"* but *"every request body anybody ever sent"*. `TP-55` is the first admin write that wants
   a net.

### Consequences

- `GET /api/v1/admin/audit-log` is the admin portal's fifth route group; `admin.json` goes from 11
  paths and 21 schemas to **12 and 23**, with `AuditRow` and `AuditPage` in it.
- `audit-cursor.ts` refuses anything that is not one of ours with `D51`'s one field shape, so a
  hand-edited address is a 422 naming `cursor` and never a page of somebody else's rows.
- **Measured, not assumed** (`TP-152` asks for it): 20,000 rows, `ANALYZE`, every filter explained,
  then deleted. The three existing indexes are enough — an unfiltered read, a date window and a
  cursor are all an `Index Scan Backward using audit_log_created_at_idx` at 0.1–0.2 ms, and a
  selective actor uses `audit_log_actor_type_actor_id_idx`. Composite `(actor_id, created_at DESC)`
  and `(entity, created_at DESC)` indexes were created, measured and dropped: **the planner used
  neither**. No migration on that evidence.
- `entity-history.query.ts`, which the plan has, is **not** built: one record's history is this
  query with `entity` and `entityId`, which is the filter the criterion already asks for.

### Follow-ups

- [ ] `TP-55`: apply `AuditInterceptor` to the admin portal, which is ruling 8's condition.
- [ ] Take the plan measurement again when the log is millions of rows: walking the date index
      backward for a filter that matches nothing recent is linear in the table.


## D65 — A programme saves as a whole form against its own version, and records its own audit row

**Status:** Decided — 2026-12-29, while building `TP-55`.
**Decision owner:** engineering.

### Context

`UC-S02` is the first **write** in this product that several people reach for at once on purpose:
a planner on the itinerary, a content editor on the Arabic, a manager on the price. Its three
acceptance criteria are a draft the website does not show, a second save refused with nothing
overwritten, and every save in the audit log.

Two things had been decided elsewhere and both turned out to need re-reading.

`D64`'s one follow-up says `TP-55` is *"the first admin write, so it is where `AuditInterceptor` is
finally applied"* — the interceptor `TP-461` built, provided and applied nowhere.

And `programmes.version` has been in `catalog.prisma` since `TP-88` with **nothing reading it**, and
`structure.txt` has planned `update-programme.command.ts` as *"With version, so one staff member
cannot overwrite another's edit"* since the plan was written. What neither says is what happens to
the person who loses.

The prototype answers the easy halves and not these. `peErrors(f, full)` says in its own comment
what a draft needs *"by tab: a draft only needs its English title"*, and the fuller list — cities,
duration, seats, blurb, plan, price — is what **publishing** asks for, which is `TP-60`. It has
**no slug and no version at all**: a new programme's id is `'new' + Date.now().toString(36)` and a
save overwrites whatever is there.

### Decision

1. **The save is a whole form, not a patch.** `PATCH /programmes/:id` carries every field of the
   basics every time. A patch would mean deciding what "changed" means against a copy of the row
   read minutes ago — which is the same stale read the version exists to refuse — and a screen that
   edits the title would quietly delete whatever somebody had written in the blurb. The screens
   that edit the other fields (`TP-56`, `TP-58`) send the whole form too, so no two forms own one
   column.
2. **The version is not a field.** It arrives with the programme, goes back with the save and
   comes back as the new one. The browser never shows it, never validates it and holds no control
   for it — not even a hidden one: nobody types a version, and a form refused for a missing one
   would have **no control to put the message beside**, which is the worst failure a form has.
   `programmeEditsSchema` is the contract's own save schema with `version` omitted.
3. **A conflict is a screen, and it is refused rather than queued.** `updateMany({ where: { id,
   version } })` is one statement — the read and the write cannot be separated, so two saves of the
   same version cannot both win — and the loser gets `VERSION_CONFLICT` carrying `sentVersion` and
   `currentVersion` with **nothing written**. The browser answers it with a notice saying what
   happened, how far behind they are, and a reload they press **on purpose**: a sentence reading
   "conflict, try again" sends somebody to retype an afternoon, and a page that reloaded itself
   would throw that away without asking. Making the loser wait and then win is the one option that
   is actually wrong — their form describes a programme that no longer exists in that shape.
4. **Each write records its own audit row, so `AuditInterceptor` is deliberately not applied**, and
   `D64`'s follow-up is read rather than obeyed. An interceptor runs **outside** the handler and has
   only the request body, so it can record `after` and never `before` — and "nothing is
   overwritten" is a claim only before-and-after supports. Both commands call `RecordAuditCommand`
   **inside their own transaction** (`D53`, `D61`), so the row commits with the change or not at
   all. Applying the interceptor on top would write a second, worse row for every save; skipping
   the routes that already record would be a list of paths somebody has to keep in step. The
   interceptor stays for a write that has no before — a bulk action, an import — and `TP-56`
   onwards each record their own.
5. **A draft is created `draft` and the status is not a parameter.** `POST /programmes` asks for a
   slug, a kind and an English title, which is the prototype's own rule, and sets the status itself.
   Publishing is its own decision with a checklist in front of it (`TP-59`, `TP-60`), so a create
   that could ask for `published` would be a way round the checklist.
6. **The web address is ours and is never corrected silently.** `slug` is asked for, validated
   against one pattern on both sides, and refused as `SLUG_TAKEN` by the unique index rather than by
   a query in front of it. The wizard **proposes** one from the English title and stops proposing
   the moment somebody edits it: a slug ends up in every link anybody has shared, so forgiving a
   typo into an address nobody chose is the one thing this must not do. The prototype has no slug,
   so this is designed and not ported.
7. **The kinds come from the table.** `GET /programmes/types` answers `programme_types` by code
   with its translated name, because writing the three codes into the editor would be the same list
   twice — a fourth kind added to the database could not be offered, and its English and Arabic
   names would have to be written again beside the ones already in the row. It is declared
   **before** `GET /:id`, or the literal reaches the parameter route and is refused as a uuid.
8. **`programmes.view` and `programmes.edit`, and no `programmes.publish` yet.** The two codes go in
   `packages/shared/src/access/catalog.ts`, which `TP-461` made the one list; the levels are read
   out of the prototype's own grid, where owner and manager hold 3, planner and content hold 2 and
   viewer holds 1 — which is exactly `UC-S02`'s actors. `programmes.publish` arrives with `TP-59`,
   because a permission no route can ask for is a permission nobody can test.

### Consequences

- `catalog` is the second module with named actions, after `iam` and `audit`. The role editor
  offers `[3, 2, 1]`… and `programmes` now offers `[2, 1]`, which broke a `TP-72` test that had
  asserted the section offers nothing. That test asserts the **property** now — a section with an
  empty list has no permission in the catalogue — rather than naming a section the catalogue was
  about to grow into.
- `PROGRAMME_STATE_INVALID` and `SLUG_TAKEN` are two new error codes, both `409`.
- A named schema **cannot** be shared between a request body and a response. `z.toJSONSchema` drops
  `additionalProperties: false` on an input schema and keeps it on an output one, so `Translated`
  and `BilingualText` are two ids for one shape, and the contract builder refuses two shapes under
  one id. Recorded here because the next task to write a request DTO will hit it.
- `programme.ts` holds the status list, the starting status and "may this be edited at all", and
  **not** the table of allowed moves. `TP-59` and `TP-61` are the two issues that move a programme,
  and a transition table written before either would be a guess with a spec behind it.

### Follow-ups

- [ ] `TP-59` adds `programmes.publish` and the transition table, and is the first thing that may
      set a status.
- [x] `TP-56` sends the whole form and records its own audit row on each of its three saves
      (2026-12-29, `D66`). `TP-58` is still to come.
- [ ] `AuditInterceptor` is still provided and applied nowhere. The first write with no `before` to
      record is what applies it.

## D66 — A day is numbered by its position, a photograph is uploaded before it is listed, and the policy keeps the prototype's own field names

**Status:** Decided — 2026-12-29, while building `TP-56`.
**Decision owner:** engineering.

### Context

`UC-S03` is the rest of the programme editor: the day-by-day plan, the photographs and what the
programme promises. `TP-55` built the basics and `D65` settled how a save works; what this needed
was what each of the three things **is**, and for two of them the prototype and our schema disagree.

The prototype's editor has thirteen tabs (`peTabs`, `tourpass-admin.html:16758`). A day there is
`{ d, t, b, place, time, len, unit, note, acts }` and `peDayDetails` keeps *where, when and how
long* on the **English** day while the text is per language. Its photographs are **one** per
programme, at `db.photos['program:<id>']`, with no order and no description. Its policies tab
(`peInfoVals`, line 17067) holds `freeH`, `rules`, `meet`, `end`, `access`, `season`, `pickup` with
`pickups` per city, `start`, `style`, `groupMax`, `minAge`, `guide`, `level`, `langs`, `bring` and
`faq`.

And `programmes.policy` is read by two shipped, tested rules — `bookingTermsOf`, which snapshots the
terms onto every booking (`D7`), and the refund that reads that snapshot (`D59`) — with **no screen
ever having written to it**. `booking-terms.ts` has carried the comment *"the admin already enforces
these bounds on the way in"* since `TP-34`, describing something that did not exist.

### Decision

1. **A day's place is a `Place`, not a city.** The prototype picks from `cityList()` because its
   data has no per-day place; `programme_days.place_id` has referenced `places` since `TP-88`, the
   criterion says *"an optional place"*, and a place carries the opening hours, the visit length and
   the photograph a day actually wants.
2. **There is no length unit for days, and no migration to add one.** A plan entry in the prototype
   can span days — the route importer calls `peDayClean` with `{ len: st.days, unit: 'd' }`
   (`tourpass-admin.html:20317`) — but in this schema a `ProgrammeDay` **is** one day
   (`@@unique([programmeId, dayNo])`) and a stop spanning several is a `RouteStop`, which already
   has `days` and `nights`. `DayLengthUnit` stays `minutes | hours` and a fractional hour is stored
   as whole minutes.
3. **A day has no number: its position is its number.** The server renumbers from 1 on every save,
   so reordering is sending the same days in a different order and removing one is sending the list
   without it. A card with nothing written in it is **dropped rather than refused** — a planner who
   adds a row and changes their mind should not have to find a delete button — and the one thing
   refused is a paragraph with no heading, which is the prototype's own `peErrDayTitle`. The day
   count is deliberately **not** held to the programme's own `days`: the prototype does not hold it
   either, and a five-day trip is written three days at a time.
4. **The bytes come through the API, not a presigned URL.** `structure.txt` plans
   `create-upload-url.command.ts`; all three of criterion 2's verbs — resize it, read its
   dimensions, refuse what is not an image — are things only the server can do, and with a presigned
   URL the file is already in a **public** bucket before any of them is known. The image is the
   whole request body with its format in `Content-Type`; the declared type is a hint and the **magic
   bytes are the truth**. `@aws-sdk/s3-request-presigner` stays deliberately unadded (`TP-452`), and
   `D21` — how a *private* file is served — is still open and untouched.
5. **One stored size, and that is recorded rather than quietly done.** `D29`'s `sharp` row says
   "several sizes plus WebP"; `media_assets` has one `width` and one `height`, so a second size
   needs a migration and a `srcset` nobody has asked for. The stored image is re-encoded, rotated
   to its EXIF orientation, **stripped of every other piece of metadata** — a phone photograph
   carries where it was taken, and a public catalogue is no place for it (Law 151 of 2020) — and
   fitted inside 1000 pixels on its longest edge, **never enlarged**.
6. **Uploading fills the form; saving writes the row.** An upload answers an id and an address and
   touches the programme not at all. Appending by itself would bump the version under the three
   other tabs the editor has open, and the person who then saved the basics would be refused for
   something they did not do — `D65`'s "a whole form, not a patch", applied to a gallery. Removing a
   photograph from a programme **does not delete the file**: `media_assets` is shared, a city tile
   and a place card each point at one, and `cleanup-orphans.job.ts` is what sweeps an object nothing
   references.
7. **`modules/media` owns `media_assets`, and `catalog` owns the link.** The eleventh domain module,
   deliberately small: one upload command, one existence query, the upload policy and the image
   processor, against the eight files `structure.txt` plans. There is **no `permissions.ts`** —
   `media` is not one of the sixteen sections, so `sectionOf` would refuse `media.upload` at import
   (the guard that caught an invented `audit.view` in `TP-461`), and adding a photograph from the
   programme editor is `programmes.edit`, because it is editing a programme.
8. **The policy keeps the prototype's own field names.** `freeH` and `rules` are not ours to tidy:
   `bookingTermsOf` reads exactly those, and a policy stored under a nicer spelling would
   type-check, pass its own tests and **silently refund nobody**. The editor is what finally makes
   that comment true. Two steps at the same number of days are refused, because the refund would
   then depend on which was typed first, and a pickup for a city the programme does not visit is
   refused too.

### Consequences

- `STORAGE_UNAVAILABLE` (503) is a new error code. A **write** cannot report `skipped` the way a
  read does: `/health` says `skipped` and a card renders a tint (`TP-452`), but a save that stored
  nothing and said it had succeeded is a published programme with a missing picture and nobody with
  a reason to look. CI configures no bucket, so that refusal is the path its whole suite runs.
- The alt text travels in the **query string**, because the body is the file. The English half is
  required: a photograph with no description is unreadable to anybody using a screen reader, and it
  is the one thing nothing downstream can supply later. It is written on the **asset**, not the
  link (`TP-452`), while the caption — which is per programme — is in the save body.
- `sharp` is the one new library, and `D29` already named it. It needs no install script, so
  `pnpm-workspace.yaml` is untouched.
- The editor's four tabs share **one read and one version**, so a save on any tab makes the other
  three stale — which is why each save answers the new number and the page revalidates. The tabs are
  **buttons and not links**: a planner who had filled in three days and clicked "Photographs" must
  not lose them to a navigation.
- **One refusal shape for a value inside a body.** An unknown place slug and an unknown media id are
  both `VALIDATION_FAILED` naming the field, not `NOT_FOUND`: a 404 is about the thing the route
  addresses (`D55`), and the editor needs to know which card or which thumbnail to mark (`D51`).
  The first version of the photograph check had it as a 404 carrying a field path, which was
  neither; the integration suite caught it by disagreeing with the itinerary about the same mistake.

### Alternatives considered

- **A presigned upload URL.** Rejected by ruling 4: the file would be public before anything had
  looked at it.
- **Multipart form data with `FileInterceptor`.** It costs `multer` and `@types/multer`, a field
  name the client has to get right, and a size limit configured twice, to carry one file and no
  other field. `readRequestBytes` reads the stream instead, stopping one byte past the limit so a
  50 MB upload costs 12 MB of memory and the refusal is still `uploadProblem`'s.
- **Base64 in a JSON body.** It is a third larger, and the JSON parser's limit would have to be
  raised for **every** route in the API to let one route take a picture.
- **A `days` member on `DayLengthUnit`.** Ruling 2: it would describe a thing this schema already
  has a table for.

### Follow-ups

- [x] `TP-57` is built (2026-12-30, `D67`): the schedule sends a whole form against the programme's
      version and records its own audit row, and a **departure** turned out to need a version of its
      own. `TP-58` is still to come.
- [ ] `TP-59` is what may publish, and the publish checklist is where *"a programme with no days"*
      and *"a programme with no photograph"* become refusals rather than warnings.
- [ ] `cleanup-orphans.job.ts` sweeps an object in the bucket that no row references. Nothing
      creates one yet except an upload nobody saves, so it is not urgent and it is not nothing.
- [ ] `media.controller.ts`, the media **library**, needs a section decision of its own: `media` is
      not one of the sixteen, and a library is not "editing a programme".

## D67 — A departure carries its own version, a seat floor is read inside the transaction, and the waitlist is a queue nobody is given a number in

**Status:** Decided — 2026-12-30, while building `TP-57`.
**Decision owner:** engineering.

### Context

`UC-S04` is the editor's fifth tab, and the first one where two resources meet on one screen: a
**schedule**, which belongs to the programme and decides which dates come into being, and the
**departures** themselves, which are rows with bookings, seats and a waitlist against them.
`D65` settled how a programme saves and `D66` applied that to three more tabs; neither answers what
happens when the thing being edited is not the programme.

What the prototype has is a `dates` tab (`peTabs`, `tourpass-admin.html:16758`) with four mode
chips, weekday chips in the order `[6,0,1,2,3,4,5]`, seats, a cut-off, min and max pax, blackout
rows, and a `next` list of generated dates with a manifest panel and a waitlist panel per row
(`:17319`–`:17345`). Its validation is `peErrors` (`:17023`). What our schema has is `schedules`
(**no version column**), `departures` (**with** one, unread since `TP-88`), `blackout_periods`
(a table with an index and, until `TP-97`, no reader at all) and `waitlist_entries`.

Three things had to be decided before a line of it could be written, and a fourth came out of
running it.

### Decision

1. **A departure carries its own version; the schedule is checked against the programme's.**
   `schedules` has no version column and gets none. The schedule is the editor's fifth tab and
   `D66` already made every tab share one read and one number, so saving it bumps
   `programmes.version` exactly as the itinerary and the policy do, and somebody whose form is
   behind gets `D65`'s conflict screen here too. A **departure** is the opposite case: two planners
   editing two dates must not collide, and editing one date must not make the schedule form stale.
   So `PATCH /departures/:id` is checked against `departures.version`, which `TP-88` created and
   nothing had ever read.

2. **The seat floor is read inside the saving transaction, and nothing locks the row.**
   Criterion 3 — *"given seats are reduced below those sold, the change is refused"* — is a claim
   about a number that only ever moves inside the booking transaction with the row locked
   (`TP-99`). So the figure compared against is read **inside** this command's own transaction and
   never taken from the request: a booking taken while the form was open would otherwise slip under
   a check made against the figure the screen was rendered with. It does **not** take `FOR UPDATE`:
   `updateMany({ where: { id, version } })` is one statement, so two planners cannot both win, and
   a lock here would make a planner's save hold the row the checkout wants — the opposite trade
   from the one `TP-99` made. The window it leaves cannot oversell, because `TakeSeatsCommand`
   locks the row and reads `seats` itself, so a count lowered under it is seen by the booking
   rather than missed by it.

3. **Closing a departure that has bookings is allowed, and there is no table of status moves.**
   `booking.ts` and `payment.ts` each declare one (`TP-370`) because a booking and a payment move
   through their statuses in an order the business depends on. A departure does not: `open`,
   `guaranteed` and `closed` are three things a manager says about a date, and every move between
   them happens — it reaches its minimum and is guaranteed, a guide falls ill and it is closed, the
   guide recovers and it is open again. A table here would be inventing a rule nobody asked for and
   then having to break it. `closed` stops a date being **sold**; the travellers who already booked
   still travel, which is what somebody means when a coach is full to the driver's satisfaction
   rather than to its seat count.

4. **A date is only ever added, and a save generates at once.** `GenerateDeparturesCommand` runs
   **after** the save commits rather than inside it, and the save answers how many dates it created.
   `roll-departure-horizon` runs once a day (`TP-97`), so without this a planner saves a weekly
   schedule, looks at the list, sees nothing, and cannot tell that from a save that failed — the
   failure mode `TP-97` describes, where *"a programme with no dates looks exactly like one that is
   fully booked"*. Generation **only adds**: a date that exists may carry seats, a guide, a price or
   a status somebody chose, so a narrowed schedule leaves it standing and `isBookable` simply stops
   offering it. Blackouts are **replaced rather than diffed**, because a blackout has no identity a
   form can send back — two ranges over the same days are the same range.

5. **Nothing on the schedule form is hidden on the strength of the mode.** `weekly` is the only
   mode that reads `weekdays` and `request` generates nothing at all, but a form that disabled the
   rest would be a browser deciding what the server decides, and a planner who looked at `daily`
   would find their weekdays cleared. They are kept, so switching back restores the choice. The
   prototype's own dates-mode rule — *"add at least one date"* — is deliberately **not** ported:
   its dates live in the schedule object, ours are rows added one at a time on the same screen, so
   refusing the save would refuse the only save that can precede adding one.

6. **The waitlist publishes no position.** Entries are read oldest first, which is the order
   `planOffers` works down — and it **skips** a party larger than the seats left rather than
   stopping at it (`TP-78`, ported from `pxRemind`). So a party of six is not third in line behind
   two couples; they are not in that line at all, and a number would be a promise nothing keeps.
   The list carries the address and the telephone number, which no public read does: ringing the
   next party is the whole point of being able to see it.

7. **Removing an entry marks it `removed` and clears its offer.** `@@unique([departureId, email])`
   means one row per person per departure, ever, and `JoinWaitlistCommand` revives a `removed` or
   `expired` entry rather than inserting a second (`TP-47`). Deleting it would undo both halves:
   the same person could be added twice, and the fact that they had been taken off would be gone
   with the row. An entry **holding an offer** may be removed, and that is the urgent case — an
   offer holds seats, so this is what gives them back at once instead of waiting a day for
   `expire-waitlist-offers`. A `booked` entry is refused: those seats are a booking now, and
   cancelling one is `UC-B13` with a refund attached.

8. **These routes ask for `programmes.view` and `programmes.edit`.** `structure.txt` plans
   `availability/permissions.ts` with `departures.view`, `departures.edit` and `waitlist.manage`,
   and **none of the three can be declared**: `D37`'s catalogue has sixteen sections, `departures`
   is not one of them, and `sectionOf` refuses a code that does not begin with a section — at
   import, which is how `TP-461` found the same thing out about `audit.view`. Managing a
   programme's dates **is** editing the programme. Same reading as `D66` ruling 7 for
   `media.upload`.

### Why

- **A version per resource is what makes two planners on one screen safe.** The alternative — one
  number for the programme and everything hanging off it — means a content editor saving the Arabic
  bumps the version under a planner who is editing next Monday's seat count, and the planner is
  refused for something that has nothing to do with their row.
- **Criterion 3 is about a guide at an airport.** The failure is not a wrong number in a database;
  it is twelve heads counted for a coach of ten. That is why the count is read where it cannot be
  stale, and why the refusal names the figure rather than saying "too few" — a planner told "too
  few" has to guess.
- **Criterion 1 is the only criterion a planner cannot check for themselves.** Dates are generated
  by a job on a horizon counted from today; nothing on the screen says whether the save worked.
  Answering the count is the cheapest possible honesty.

### Alternatives rejected

- **A version column on `schedules`.** Two numbers on one screen, and a conflict a planner could
  resolve on one tab while another stayed stale.
- **`FOR UPDATE` on the departure while a planner edits it.** Ruling 2: it makes an admin form
  hold the row a paying customer's checkout is waiting for.
- **A `departures` permission section.** Ruling 8: it cannot be declared, and inventing a
  seventeenth section for one tab would put a code in the catalogue that no seeded role grants.
- **Deleting a waitlist entry.** Ruling 7: it breaks the one-row-per-address guarantee the unique
  index exists for.
- **A queue position on each row.** Ruling 6: the job does not work that way, so the number would
  be wrong for exactly the parties who most want to know.
- **A transition table for departure statuses.** Ruling 3.

### Follow-ups

- [ ] `TP-58` is the last editor tab planned before publishing. It sends a whole form against the
      programme's version and records its own audit row.
- [ ] `TP-59` is the publish checklist, and *"a programme with no departures"* belongs in it —
      `save-schedule` deliberately does not refuse a schedule that generates nothing, because
      `request` mode is a real answer.
- [ ] `UC-S06`, the departure manifest, is what reads a **past** departure. This list starts at
      today, so the history has no screen yet.
- [ ] The waitlist panel reads one departure at a time. If a planner ever needs the whole
      programme's queue at once, that is a second query and not a parameter on this one.

## D68 — The prototype does have a sign-in screen, and the auth pages wear it

**Status:** Decided — 2026-12-30, while building `TP-464`.
**Decision owner:** engineering, after the founder opened the page and said it does not look like
the design.

### Context

`D44` ruled on 2026-12-16 that the sign-in screen *"has to be designed rather than ported"*,
because the prototype has none. `D54` designed the forgotten-password flow from scratch on the
same grounds. Both looked in the right places and found nothing: `tp-shell.js` routes `#/app`
straight to the dashboard with no gate, `docs/SCREENS.md` lists fourteen client views and no
sign-in among them, and `app-strings.js` carries password copy only for *changing* one in the
profile.

The design is in `tourpass.html`. Inside the booking flow, `bstep` takes the value `login`
(`:1131`), and `reset`, `resetcode` and `resetnew` beside it — a three-step forgotten-password
flow. `docs/SCREENS.md` misses all four because they are **states of a flow rather than screens of
their own**, which is exactly how a screen inventory loses them, and it is why two decisions
reached the same wrong conclusion seven days apart.

The copy is in `tour-strings.js`, in both languages, and nothing we wrote was needed:
`signInTitle` *"Sign in to your trips."* and «ادخل إلى رحلاتك.», `signInBtn`, `passLabel`,
`forgotPass` *"Forgotten your password?"*, `resetPickTitle`, `resetCodeTitle`, `verifyBtn`,
`sendCode`, `resetNewTitle` and `resetNewBody` *"Eight characters or more. You will sign in again
with it."* — so `D54` decided a six-digit code and an eight-character password that the prototype
had already specified word for word.

The palette was checked before any of this was raised and **is not the gap**. The brand is the
default look and our tokens are its five values exactly — and the client app's own PDF invoice is
drawn in `#1C2436` / `#2A514C` / `#EBFA9E`. `TP-426`'s token set is right.

> **Corrected 2026-12-30, by measuring rather than reasoning (`TP-465`).** This paragraph said the
> purple in `tourpass-app.html` is `html[data-accent="classic"]` against a default of
> `(s.accent || 'brand')`. **`data-accent` does not appear in `tourpass-app.html` at all**: the
> accent system is `tourpass-admin.html`'s, where `:root` is the brand (`--brand: #2a514c`) and
> `html[data-accent="classic"]` is the purple. The client app has no accent switch — its own
> `:root` *is* the purple (`--brand: #696cff`, line 28). The conclusion is unchanged and if
> anything firmer: the brand is the admin's default and the client app's own printed document is
> drawn in it, so `#696cff` is the look of the template that app was built on rather than the
> product's colour. Corrected in place rather than in a new entry, because a reader of `D68` has
> to see it (the `D31 §2` precedent).

### Decision

1. **The auth pages wear the website prototype's frame, and the pages behind the password keep
   the dashboard's.** The card is square, under `0 14px 38px rgb(28 36 54 / 0.12)`, padded
   `clamp(26px, 3.2vw, 44px)`, with a 24px title at weight 800 and −0.025em, a 15px body at 1.6,
   and a full-width submit at `18px 30px`.
2. **`--tp-shadow-lg` is added** for that shadow, which the website prototype uses 15 times.
3. **A field reserves 17px for its error**, in `Field`, for every form in the app.
4. **The website's roomier field scale is applied inside the auth card only**, by element
   selector, not by changing `Field`.
5. **The copy comes from `tour-strings.js` where it is true of our product**, and stays ours where
   it is not. `signInBody` names the mobile number as the account and `resetPickBody` offers a
   choice of destination; our API takes an email alone and sends to one address.
6. **`D44` and `D54` are superseded on this point and not edited.** Their reasoning stands for
   everything else they decided.

### Why

**1.** The only sign-in the prototype draws is a website screen, so the website's frame is the one
that exists. A customer crosses from one look to the other at the moment they sign in, which is
the prototype's own arrangement — its website and its client app are deliberately different, and
`app.tourpass.com` is where the second one starts. Making the doorway match the room instead would
mean inventing a sign-in in the app's language, which is what `D44` did and what this corrects.

**2.** `--tp-shadow-sm` and `--tp-shadow-md` are `rgb(67 89 113 / …)`, which belongs to the purple
look and not to the brand. Everything the brand draws shadows with `#1C2436`. The new token is not
a third size so much as the first one from the right source, and its comment says so where somebody
will read it.

> **Narrowed 2026-12-30 by counting (`TP-465`).** This said the colour appears *only* under
> `data-accent="classic"`. It appears **three times in the whole prototype**: twice in
> `tourpass-app.html`'s `:root` (line 31) as `--shadow` and `--shadow-lg`, and once in
> `tourpass-admin.html`'s `classic` block, as the identical pair. Our two tokens are **character
> for character** that pair — `0 2px 8px rgba(67,89,113,.10)` and `0 8px 26px rgba(67,89,113,.18)`,
> geometry, colour and opacity — so they were copied from the client app's `:root`, which is the
> precise form of the finding and what `D69` acts on.

**3.** Every part of the prototype reserves it — the website 22 times, the admin 52, the client app
18, the booking flow 14. A form that grows as the first message appears moves the button out from
under the finger about to press it. It is also the better live region: a `role="alert"` already in
the page when its text arrives is announced reliably, where one that appears with its text may not
be.

**4.** The prototype has **two** field scales and they are far apart: the website's label is 14px
over an input padded `15px 16px` and set at 16px, the admin's is 12.5px over `10px 12px`. `Field`
is shared by both and sits between them, so there is no single value that is faithful to the
website without making every admin form taller. The auth card is a density zone, by element
selector because the pages cannot reach that stylesheet — the same reason `.footnote p` is already
styled that way.

**5.** A ported sentence that is false is worse than one we wrote. Telling somebody their mobile
number is their account, on a form that will only accept an email, is a sentence the product
cannot keep.

**6.** `CLAUDE.md` says to add an entry rather than edit a settled one. Both decisions were sound
given what their authors had read; what was wrong was the reading, and the correction is worth
more as a record of how it happened than as a silent edit.

### Alternatives rejected

- **Leave it, because `D44` settled it.** A decision made against an incomplete reading is not
  settled, it is unexamined — and the founder could see the difference without reading either.
- **Restyle the auth card in the app's language instead.** There is no such design: the prototype's
  client app has no sign-in at all, which is the whole finding.
- **Change `--tp-radius-lg` and the two shadows at their source.** They are wrong for the website
  (its cards are square: `border-radius:20px` appears in `tourpass.html` **zero** times) and right
  enough for the dashboards (the admin's own `--r` is 12px). Fixing them restyles every card in
  both apps and belongs to its own task, not to four pages.
- **Add `size` props to `Button` and `Field`.** Two shared components would gain an option every
  future caller has to choose from, to serve one zone that ten lines of CSS already serve.
- **Port the three blocks under the prototype's card** — *No account yet? · Create an account*, the
  staff and agent row, and the demo accounts. The first needs a registration page this portal does
  not have and `D38` says it should not; the second links to `#/admin` and `#/agent`, which are
  separate hosts here (`D34`); the third is demo furniture.
- **Assert the shape in a rendering test.** A test that says the card is 27rem wide proves somebody
  typed 27rem twice. `auth-card.spec.ts` reads `design/` instead, the device `photos.spec.mts` and
  `schedule-defaults.spec.ts` already use.

### Follow-ups

- [ ] **`docs/SCREENS.md` is the right home for these four steps and `TP-464` did not put them
      there.** It is one of the files that come from the artifact (`CLAUDE.md`: *"never overwrite
      the docs we wrote ourselves"* names the other direction, and this file is on the artifact's
      side of that line), and it is byte-identical to it today. Writing the steps in by hand would
      make the next comparison report a difference that is ours, which is the one thing that
      arrangement exists to prevent. They are recorded in `CLAUDE.md`'s *How to read the
      prototype*, which is ours, and in this entry. Fixing it properly means editing the
      **artifact's** own `SCREENS.md` so the two stay in step — an outward action on a page the
      founder owns, so it waits for them to ask.
- [ ] The prototype signs in with **"Mobile number or email"** and `POST /auth/sign-in` takes an
      email alone. That is a backend change — `SignInCommand`, a lookup by normalised phone
      (`modules/customers/domain/phone.ts` already exists), and a decision about what a duplicate
      means — and it is **not** in `TP-464`.
- [x] The website's own cards were `--tp-radius-lg` (20px) where the prototype's are square, and
      the two shadow tokens came from the purple look. **Done: `TP-465`, `D69`** (2026-12-30),
      which also narrowed where that colour actually lives — see the two corrections above.

---

## D69 — The website's own corners and shadows, measured from its half of the prototype

**Status:** Decided — 2026-12-30, while building `TP-465`.

### Context

`TP-464` restyled four auth pages and, on the way, measured two things about the design system
that reach every page of the website. Both were raised and not acted on there, because the 20px
corner is **correct** for the two dashboards and changing a shared token would restyle the admin
and the client app. This is that issue.

**The corner.** `border-radius: 20px` appears **nought** times in `design/tourpass.html` and nought
in `tourpass-booking.html`, while it is **51** times in `tourpass-app.html` and **383** in
`tourpass-admin.html`. `TP-426`'s own comment says *"8px is used 740 times, 20px 438, 10px 307"* —
counts over the whole of `design/`, and the whole of `design/` is mostly the back office. The
website's own radii are 3px, 6px, 10px, 11px, 12px and 50%, and **61 of its 63 shadowed surfaces
carry no radius at all** (the other two are circles). Nine of our website stylesheets wore the
dashboards' corner, on exactly the surfaces the prototype draws square: the programme card, the
filter bar, a deal, the price panel, the programme page's card and price strip, and the empty and
failed states of both programme pages.

**The shadow.** `--tp-shadow-sm` and `--tp-shadow-md` were `0 2px 8px rgb(67 89 113 / 0.1)` and
`0 8px 26px rgb(67 89 113 / 0.18)` — **character for character** `tourpass-app.html:31`'s own
`--shadow` and `--shadow-lg`, and the identical pair in `tourpass-admin.html`'s `classic` block.
They are the purple look's two shadows, geometry, colour and opacity. The website prototype shadows
with the brand's own ink in every one of its 63 surfaces, and the booking flow in 15 of its 16:
`rgba(28,36,54,…)`, which is `#1C2436`. So the website's cards were lit from the wrong part of the
prototype, at nearly twice the darkness and a third of the spread.

**The depth.** The website prototype draws a `box-shadow` **63** times. Our website drew one in
**two** places, so the pages rendered flatter than the design as well as rounder.

What was checked first and is **not** wrong: the font is literally the prototype's
(`'Figtree','Cairo',system-ui,sans-serif`), the brand colours are its own (`#1C2436` 428 times,
`#EBFA9E` 83, `#2A514C` 74), the home page's eleven sections are in the prototype's order, the two
`inset 0 0 0 1px` hairlines we already draw are its own device (it uses that 11 times), and every
route answers 200 in both languages.

### Decision

1. **The three shadow levels are the website's, measured by counting.** `--tp-shadow-sm` is
   `0 10px 30px rgb(28 36 54 / 0.09)` (17 surfaces in the prototype), `--tp-shadow-md` is
   `0 14px 38px rgb(28 36 54 / 0.12)` (15) and `--tp-shadow-lg` is
   `0 18px 44px rgb(28 36 54 / 0.13)` (5).
2. **No website/dashboard split, because no dashboard reads a shadow token.** Each of the three is
   read in exactly one stylesheet and all three are the website's or the auth card's, which wears
   the website's frame by `D68`. A second family of tokens would be a split with nothing on one
   side of it.
3. **`--tp-shadow-lg` becomes the third level and the auth card reads `--tp-shadow-md`.**
   `TP-464` added `0 14px 38px rgb(28 36 54 / 0.12)` as `lg`, being the largest we had; counting
   the scale makes the same value the middle one. **The value the card renders has not changed.**
4. **A card on the dark band gets `--tp-shadow-on-dark`,** `0 14px 36px rgb(11 26 22 / 0.28)`. It
   is a different hue at three times the opacity, and the prototype draws exactly one surface with
   it: the pillar card on the `#1C2436` band, where the ink shadow would not show at all.
5. **A website card is square, and `--tp-radius-lg` stays the dashboards'.** All nine usages lose
   the declaration; the token keeps its value, is read by seven dashboard stylesheets, and carries
   a comment saying whose corner it is.
6. **An elevation is added only where the prototype draws one.** The four surfaces written as its
   card — a `--tp-surface` background with a `1px solid` hairline — take the resting level; the
   price strip and price panel are dark surfaces and take none; `.empty` and `.failed` are states
   and the prototype elevates none.
7. **The booking flow's small radii stay.** Its controls use `--tp-radius-sm` and `--tp-radius-md`,
   8px and 10px, and `tourpass-booking.html`'s own are 8px, 9px ×2, 10px and 14px — on
   `inset 0 0 0 1px` bordered controls, not on shadowed cards. Measured, so it is a boundary rather
   than an omission.
8. **The guard reads `design/`, not our own output.** `elevation.spec.ts` asserts each level
   against `design/tourpass.html`, that the 20px corner is absent there and present in both
   dashboards, that every elevated surface in it is square, and that no website stylesheet reads
   `--tp-radius-lg`.

### Why

**1 and 2.** The shared tokens exist to stop two places deciding one thing, and these two were
deciding it from the wrong file. With nothing but the website reading them, recolouring is the
whole fix and a parallel `--tp-site-*` family would be ceremony: five tokens where three do, and a
reader asking which to use every time. If a dashboard ever needs its own elevation the split can be
made then, against a real second caller — `CLAUDE.md`'s *no abstraction before its second use*.

**3.** Renaming inside the same stack is cheaper than carrying a name that stops being true. `lg`
meant "the biggest we have" for one day; it now means the third of three, which is what a reader
expects a size name to mean.

**5.** The 20px corner is not a mistake in the dashboards — it is the admin's own corner 383 times
over, and ours in seven stylesheets. The mistake was a token measured across the whole prototype
and applied to the half that does not use it. Deleting nine declarations is the fix; a
`--tp-radius-none` to write in their place would be a token meaning *no token*.

**6.** The prototype's card is a recipe — white surface, hairline, wide soft shadow, square — and
the four surfaces that already had three of those four were missing only the shadow. Elevating a
refusal or an empty state as well would be this task deciding something the prototype does not,
which is how a design system drifts from the design it was measured from.

### Alternatives rejected

- **Change `--tp-radius-lg` to 0.** It would restyle seven dashboard stylesheets to match a page
  none of them is on.
- **A `--tp-site-*` family.** No second caller (ruling 2).
- **Keep `--tp-shadow-lg`'s name and add `--tp-shadow-xl`.** Four sizes for three levels, with the
  odd one out being the one a reader would reach for first.
- **Elevate every surface written as a card.** Twenty of them are, and nine are inputs and
  controls; the prototype shadows none of those.
- **Leave the colour and fix only the geometry.** `#435971` is a blue-grey against a brand whose
  ink is `#1C2436`; the colour is the visible half.
- **Raise it as a follow-up on `D68` instead of its own entry.** It touches every card in the
  product, which is the size of thing the register exists for.

### Follow-ups

- [ ] The website's **pages** are a separate matter and four of ten exist (`TP-38`, `TP-40`).
- [ ] `--tp-shadow-sm` and `--tp-shadow-md` are each read once. If a third reader appears, check it
      wants the website's scale and not a dashboard's before adding one.
- [ ] A Python rewrite of a file under `design/` turns CRLF into LF even when the content is put
      back, so `git checkout -- design/` after watching a guard fail against the prototype.

---

---


## D70 — The written pages are rows, not strings, and six routes draw them with one component

**`TP-38` (`UC-W06`), decided 2026-12-30.** The website had four pages of the prototype's ten.
About, Guides, Careers, the Journal, the FAQ and Contact were in no sprint, linked from nowhere,
and their words were sitting in `design/tour-strings.js` with nothing reading them. Eight rulings.

1. **Every word is a row in `cms_texts`, and that is the acceptance criterion rather than a
   preference.** Criterion 2 is *"given staff publish a text change in the admin, then the website
   shows it without a deploy"*, and copy in `messages/en.json` is compiled into the bundle — it
   cannot meet that at any price. So `GET /pages/:slug` answers the words, and what the catalogue
   keeps is the page's own furniture: the `aria-label` on each block and the title in the tab,
   which is interface and not content.
2. **Keyed as the row is keyed, `<slug>.<what>`, and not with the prefix stripped.** The short key
   reads better in a caller and would give one text two names: the admin editor (`UC-S22`) shows
   `about.storyP1`, the row is `about.storyP1`, and the page would have been answering `storyP1`.
   **The first version did strip it**, and the frontend's own spec passed against a fixture that
   used the full key — a test double that lies, for the fifth time in this repository. The
   integration test is what found it, which is what an integration test named with the key is for.
3. **Six routes, one component.** The pages differ only in which blocks they hold, and the API is
   what says so, so `structure.txt`'s seven page components would have been seven places to add
   the eighth page to. Six route files remain, rather than one `[page]` catch-all, so the route
   table stays legible and reads the way `/destinations` and `/programs` already do.
4. **A page that is not published is a 404, never a 403 and never an error.** Whether a page
   exists here is not something to tell a visitor before it is published, and "something went
   wrong" would send somebody to report a working product. Only 404 is folded in: a 422, a 500 or
   a refused connection still throws, because a page that quietly 404s on them hides an outage
   behind a missing-page screen.
5. **A slug this product does not have is a 422 naming `slug`, not a 404.** The ten pages are a
   closed list in the domain, so an eleventh is a malformed request — and the contract then lists
   the ten, which a free string could not. `styleguide` and `notfound` are in the prototype's
   `PAGES` and are deliberately not among them: a style guide is a design tool, and a 404 page is
   the router's.
6. **Arabic falls back to the English, and an Arabic-only text answers in Arabic twice.** Half a
   page in Arabic is still a readable page; a blank where a paragraph should be is not.
   `tour-i18n.js` states the same rule in its own header for the prototype's other 25 languages,
   and `cms.prisma` is keyed `[textKey, locale]`, which is exactly that overlay. A key somebody
   wrote in Arabic alone has nothing to fall back to, so it answers in Arabic for both rather
   than disappearing.
7. **Three of the prototype's blocks are not built, and each is a fact rather than a shortcut.**
   `photo`, on About and Careers: `MediaAsset` reaches a programme, a city, a place, a document,
   an invoice and a post — **and no page**, so there is no column to hang one on. `roles`, on
   Careers: `tour-strings.js` carries **no copy for them at all**. `form`, on Contact: that is
   `UC-W08` (`TP-40`), and a form that sends nothing reads to a visitor as a product that ignores
   them. A block the API sends and nothing draws is a gap with nothing saying why, so
   `sectionsOf` filters a stored list down to what can be drawn.
8. **The four legal pages are seeded as drafts with no words in them.** Criterion 3 asks that
   privacy, terms, a cancellation policy and a cookie page exist at launch. A privacy policy is
   not something to write from a design file: the rows are there, the page is a draft, the
   website treats a draft as a page that is not there, and **nothing links them** — the footer's
   rule since `TP-440` is that it lists only pages that exist. They appear the day somebody
   publishes them, with no deploy, which is ruling 1 doing its job.

**Why.** The alternative to all of this is six React pages with the words typed into them, which
is what the prototype is and what a fortnight of this product's own findings argue against: the
copy would then live in two places the day `TP-74` ships an editor, and criterion 2 would be
unmeetable rather than merely unbuilt.

**Alternatives weighed**

| | Why not |
|---|---|
| The words in `messages/en.json` | Criterion 2 is a deploy-free publish. This is the one thing a bundle cannot do. |
| One `[page]` catch-all route | The route table stops naming the site's pages, and `next build` stops listing them — which is how a missing page becomes invisible. |
| A page component each | They differ only in their blocks, which the API answers. Seven files to add the eighth page to. |
| Stripping the slug from each key | One text, two names, with both on screen at once the day the editor ships. |
| A 404 for an unknown slug | It says a page *might* exist, and publishes nothing about which ten do. |
| Writing the legal copy | A privacy policy written from a design file is a legal document nobody signed off. |
| `GET /texts` for the whole site | A page needs its own words; a site-wide read is a bigger answer and a cache nobody invalidates. |

**Follow-ups**

- [x] `TP-40` adds `form` to Contact's block list and the component behind it. *(Done 2026-12-30: the block is on the list, and `ContentPage` still draws nothing for it — Contact has a page of its own, because the form sits beside the words rather than under them. `D71`.)*
- [ ] `TP-74` (`UC-S22`) is the editor these rows are published from; until then `pnpm db:seed`
      is the only writer, and a text changed by hand is overwritten by the next reseed.
- [ ] The four legal pages need their own words before launch. They are `D11`'s neighbour, not
      its dependant: nothing in the schema or the code waits on them.
- [ ] The journal lists headlines and links none of them. `Post` has a table, a body, a cover and
      a published date, and **no row has ever been written to it**; `post-page.tsx` arrives with
      the first article.

## D71 — An enquiry is a row the team is emailed about, and the website is a browser origin

**`TP-40` (`UC-W08`), decided 2026-12-30.** `D70` left Contact as an intro with nothing under it,
and the plan had held `POST /contact` since the repository was laid out. The prototype's own
`TPData.contact` pushes a **thread** with one message onto a customer — a table this product has
no version of, and an inbox (`UC-G05`) that is Post-MVP — so what a contact form stores here had
to be decided before it could be built. Eight rulings.

1. **One `enquiries` table in `modules/messaging`, which is both the record and what the limit
   counts.** The founder chose it over a thread, which would have meant building half the inbox,
   and over an outbox row alone, which would have made the record a copy of an email nobody can
   query. The rows *are* the rate limit's memory: a second table beside them would be two places
   recording one fact, and a counter in this process is right with one instance and silently
   wrong with two (`D19`). `messaging` is the **twelfth domain module**.
2. **Where enquiries are delivered is a settings row, falling back to the published address.**
   `contact.enquiryTo`, with `contact.email` behind it, so the address a visitor is shown and the
   address the form delivers to can differ — a business whose reservations desk is not its public
   inbox — and neither is a deploy. **With nothing configured the endpoint refuses** with
   `UPSTREAM_FAILED` rather than accepting the message: storing a question nobody will ever read
   is the one failure a contact page must not have, and it is the failure that looks like success
   from every side — the visitor sees the confirmation, the row is there, and the team never
   hears.
3. **The recipient is read from settings and never from the request.** A public form whose
   `to` came from its own body is a way of sending our mail to anybody, under our domain.
4. **The programme is a select, prefilled from `?programme=<slug>`, and an unknown slug is
   refused rather than dropped.** The founder chose the select: a visitor arriving from a
   programme page should not have to retype which trip they were reading about, and free text
   would have the team guessing. An address that names no programme a visitor can see is either
   a page left open while it was unpublished or a hand-made request; dropping the link silently
   would send the team a question about a trip with no trip on it, while a refusal naming
   `programme` lets the visitor clear one field and keep their words.
5. **No acknowledgement email to the visitor.** The founder's call, and the screen is the
   confirmation: an auto-reply is a second thing to translate, a second thing to not look like
   spam, and a way of mailing an address somebody typed by mistake. The **team's** email carries
   the question, the language it was written in, and a `mailto:` back to the sender, which is the
   only action there is.
6. **The row and its email commit together.** `D36`'s outbox, applied: an enquiry stored with
   nobody told is a question that will never be answered, and an email sent for a row that rolled
   back is the team replying to something nobody asked. Neither is recoverable; a row and its
   message committing together is. Nothing is sent inside the transaction — `dispatch-outbox` does
   that a minute later — so an unreachable mail provider cannot make the form look broken.
7. **Three messages per address per quarter of an hour, and the wait is measured from the oldest
   message still inside the window.** Not the newest, which would tell somebody to wait fifteen
   minutes when they have sixty seconds left. The address is normalised first, so three spellings
   of one mailbox are one sender. The per-IP guard is on as well, because this is a public route
   whose whole purpose is to store an address somebody will later be emailed at.
8. **The website is a browser origin, and `ALLOWED_ORIGINS` had never said so.** Found by sending
   the preflight the form itself sends: the answer was `204` with **no**
   `Access-Control-Allow-Origin`, so a browser refuses it while every test and every `curl`
   passes. It was true for a month that nothing on this site called the API from a browser — its
   pages render on the server — and `compose.prod.yml` said as much in a comment that this task
   makes false. The form posts **directly** rather than through a route handler of the website's
   own, because a hop would make every enquiry arrive from the website server: the per-IP limit
   and the `ip` column would both become one address for the whole world (`TP-85`).

**Rejected**

| | Why not |
|---|---|
| A `Thread` and a `Message`, as the prototype has | Half of `UC-G05`'s inbox, with no screen to read it and no owner assigned |
| An outbox row as the only record | The record would be a rendered email: no query by sender, no count for the limit |
| Posting through the website's own server | Every enquiry would arrive from one IP, and `IpRateLimitGuard` and `enquiries.ip` would both mean nothing |
| An auto-reply to the visitor | A second translated message, a spam-filter liability, and mail sent to a mistyped address |
| A free-text "which trip" box | The team guesses; `programme_id` stays null; the prefill from a programme page buys nothing |
| `POST /codes/validate`-style "is this ok" route | A form would then work out what to show, which is the frontend deciding what the server decides |
| Counting the limit in memory | Right with one instance, silently wrong with two — `D19`'s own argument |

**Follow-ups**

- [ ] `UC-G05`, the inbox that answers these, is Post-MVP. Until it exists an enquiry is answered
      from whatever mailbox `contact.enquiryTo` names, and nothing records that it was answered.
- [ ] `enquiries.ip` is written and nothing reads it. It is there for the day a flood has to be
      traced; a sweep that deletes old rows is not built, and the table grows for ever.
- [ ] The four contact settings have no editor. `UC-S22` and the Settings hub are where a
      business changes its own telephone number; until then `pnpm db:seed` is the only writer.
- [ ] A deployed `ALLOWED_ORIGINS` now names four hosts built from `SITE_DOMAIN`. The day a fifth
      app calls the API from a browser, `allowed-origins.spec.ts` is what has to be told.

## D72 — A payment term left empty is the company's, and a preview prices rules nobody has saved

**`TP-58` (`UC-S05`), decided 2026-12-31.** The sixth and last tab of the programme editor: what a
child pays, a room to yourself, seasons, group discounts, a private vehicle, the deal, and the
three figures that decide how a trip is paid for. `pricing_rules` and `deals` have existed since
`TP-88` and only the seed had ever written to them. Four rulings.

### 1. The rules are replaced, not diffed

A save sends the whole sheet and the command deletes every `pricing_rules` row for the programme
and writes what the form holds — inside the same transaction, after the version has been checked.

A diff would need an identity for each rule, and a season has none: the prototype's own season is
`{ from, to, pct }` and nothing else (`design/tourpass-admin.html:17355`, `tp-store.js:2927`), so
two seasons over the same dates **are** the same season. Giving each row a client-side id to diff
against would invent an identity the business does not have, and the first thing it would buy is a
bug where reordering two seasons silently swaps their percentages. `D65` already made the tab a
whole form rather than a patch; this is the same reading one table down.

What that costs is written down: the row ids change on every save, so nothing may reference a
pricing rule by id. Nothing does — `pricingRulesOf` reads them by `programmeId` and `kind` — and
`asRuleRows` is the single reader, extracted from a private helper in `get-quote.query.ts` because
this task made it the third.

### 2. The preview prices rules nobody has saved, and the server does it

`POST /programmes/:id/pricing/preview` takes the form as it stands, builds the rules in memory,
and runs them through **the same chain a real quote runs through** — `rulesFrom` →
`pricingRulesOf` → `quote` → `amountsDue`. Nothing is written and the version is not touched.

The alternative is the browser working out what a 25 % season does to a $690 trip, which is the
one thing the frontend may never do: *"the frontend never decides money"*. The engine rounds at
every step (`wholeUnits`), the child rule changes the head count as well as the price, the tier is
skipped for a vehicle on purpose, and the single room is added after every discount — a second
implementation in TypeScript-for-browsers would be wrong on its first afternoon and would look
right. Measured in the walk-through: 3 adults and a child inside a 25 % season with a 10 % tier
and a single room came to **$2,914** with a **$583** deposit, and the tab was still at version 1
with no rules in the database afterwards.

It is a `POST` because the form is a body and not a query string, and `@HttpCode(200)` because
nothing is created.

### 3. The deal is upserted, never replaced

`deals` carries `seats_sold`, which counts **real bookings** — `seatsLeft` on the public quote is
`seat_limit - seats_sold`. Deleting the row and writing a new one resets that to 0, so "8 seats at
15 % off" would hand out eight more every time somebody opened the tab and pressed Save.

So the deal is written in place, and switching it off sets `active = false` rather than deleting
anything: a deal that ran is part of what the business did. A programme that has never had a deal
and is sent an empty form gets **no row at all**, because a row saying "no deal" is a row somebody
has to explain. Watched in the walk-through: five seats sold, the percentage changed from 20 to
22 and a limit of 12 added — **the same row id, the same five sold**, and the quote then offering
seven.

### 4. A payment term left empty is the company's

`programmes.deposit_pct`, `balance_due_days` and `reminder_days` were `NOT NULL` with column
defaults of 20, 14 and 3, so every programme carried its own copy of a figure the business sets
once and there was nothing to override. The prototype does not work that way:
`pxPricing` resolves the deposit as `pxNum(r.depositPct, st.depositPct > 0 ? st.depositPct : 20)`
— **the programme's figure, then the company's setting, then 20** (`design/tp-store.js:2921`) —
and the admin form shows the site's figure as a *placeholder*, not a value (`pxDepositPh`,
`tourpass-admin.html:17371`). `seed-db.json` carries `depositPct: 20` and `balanceDays: 14`, which
also confirms `D43` ruling 2 from a second direction: the prototype's own `pxPricing` default of
`balanceDays: 2` disagrees with its own settings, and the settings are right.

So the three columns are **nullable, and null means "whatever the company asks"**
(`20261231010000_payment_terms_from_company`, which changes the defaults and **no row**).
`deposit.pct`, `deposit.balanceDays` and `deposit.reminderDays` are settings rows, read by
`CompanyTermsQuery` with **no cache** — the reason `EnabledCurrenciesQuery` gives, that a figure
changed in the Admin has to reach the next quote anybody asks for. `paymentTermsOf` resolves with
`??`, so **0 is a figure and null is an absence**: a programme really can ask for no deposit.

The screen is what makes the distinction visible, and it is the only thing that can: each field is
**empty with the company's figure as its placeholder**. A form that printed 20 as a *value* would
turn the default into an override the next person cannot undo — they would have to know to clear
it, and nothing on the screen would tell them. Shown in the walk-through: the company's 20 % moved
to 35 % and `abusimbel` and `alexday` followed on the next request with no deploy, while
`luxaswan5`, which had set its own 50 %, did not.

The fields stay on the **basics** tab where `TP-55` put them as well as appearing in the pricing
tab's own group, because `bookingTermsOf` snapshots them into a booking and a planner setting a
price is the person who thinks about a deposit.

### Rejected

| | |
|---|---|
| **The prototype's `cost` field and its margin line** | `pricing.cost` and the profitability panel it feeds (`tourpass-admin.html`) are not ported: `Programme` has **no `cost_minor` column**, and what a trip costs TourPass is `UC-S19`, a report with its own story. Adding a column for a number nothing reads would be a margin published by accident, which is what the `#45` review found the public quote doing with `AddonLine.costMinor`. |
| **A client-side id on each pricing rule, to diff against** | See ruling 1: it invents an identity the business does not have. |
| **A season name** | Neither the prototype nor the schema has one. `pricing_rules` holds `kind, from_date, to_date, min_pax, child_age_from, child_age_to, pct, amount_minor, vehicle_capacity` and nothing else, and the prototype's editor renders from, to and pct. A name was sent in the first walk-through request and zod stripped it, which is correct. |

**Follow-ups**

- [ ] The three `deposit.*` settings have **no editor**. `UC-S22` and the Settings hub are where a
      business changes them; until then `pnpm db:seed` is the only writer and the walk-through
      changed one with SQL.
- [x] `programmes.publish` is still not a permission, so these routes ask for `programmes.edit`.
      `TP-59` is where publishing gets its own. **Done 2026-12-31 (`D73`):** it is
      `programmes.publish` at `full`, the owner and the manager alone. These routes still ask for
      `programmes.edit`, which is right — saving a price is not publishing it.
- [ ] A rule's rows are rewritten on every save, so `pricing_rules.id` is not stable. If anything
      ever has to point at one — an audit row that names a single rule, say — it needs a stable
      key first, and this ruling is what has to be revisited.
- [ ] The preview does not price add-ons, vouchers or a second currency. It answers what the
      *rules on this tab* do, and the add-on tab and `GET /quote` answer the rest.

## D73 — Publishing is a checklist, a revision and one command; nothing has to be revalidated

**Status:** Decided (2026-12-31, `TP-59`, `UC-S06`)

`UC-S06` asks for four things: an incomplete programme refused with its missing items listed,
publishing now, scheduling for a time, and a full revision every time. Four rulings came out of
building it, and two of them changed what gets built rather than how.

### 1. Publishing is its own permission, narrower than editing

`programmes.publish` at `full`, which in the prototype's own role grid is the **owner and the
manager alone** — `seed/seed-db.json` gives `programmes: 3` to those two and `2` to the planner
and the content editor. `UC-S06` is written *"As a manager"* where `UC-S02` is *"As a planner,
content editor or manager"*, so the people who write a programme are deliberately not the people
who decide it goes live. That is the whole point of a draft, and it was **read out of the grid
rather than chosen**: `packages/shared/src/access/catalog.ts` had been carrying the note *"there
is deliberately no `programmes.publish` yet … `TP-59` is the story with a route to ask for it"*
since `TP-54`, which is this.

Scheduling takes the same code. Choosing *when* something goes live is not a smaller decision than
choosing *that* it does, and a code for each would let somebody schedule what they may not publish.

*Corrected:* `TP-59`'s own portal sub-task said the permission was deliberately not added. That
was written before the grid was read, and the catalogue's own comment said the opposite.

### 2. One command, not the two the plan had

`docs/structure/structure.txt` planned `publish-programme.command.ts` **and**
`schedule-publish.command.ts`. They differ by one field — `publishAt` — and share everything that
is hard: the checklist refusal, the version check, the revision, the audit row. Two of them is two
copies of all four, which is the fault this repository has recorded twelve times, and the second
copy is the one that forgets to write a revision. `schedule-publish.command.ts` stays planned and
unbuilt with the reason on its line.

### 3. The person writes the revision, scheduling included — and the schema is what says so

`ProgrammeRevision.staffId` is **not nullable** and references `Staff`, so `UC-J04`'s job
**cannot write a revision at all**. That settles a question that looked open: the revision is
written by whoever asked, at the moment they ask, scheduling included. It is also the better
record — `UC-S08` wants *"who published it and when"*, and the person who decided is the manager
who pressed Schedule, not the cron that carried it out at three in the morning.

What the snapshot holds is the content **the catalogue owns**: the basics with the base price and
the payment terms, the cities in order, the days, the policy and the gallery. The pricing rules
and the deal are **not** in it and cannot be — `modules/pricing` owns `pricing_rules`,
`modules/promotions` owns `deals`, and `PricingModule` already imports `CatalogModule`, so a read
the other way is a cycle dependency-cruiser refuses. It is the better answer anyway: a season is a
**date window that is still running** and a deal counts `seats_sold` against **real bookings**, so
restoring last month's copy of either would reopen a promotion that has ended and reset a counter
against money people have paid. The departures and the schedule are out for that second reason
alone, and the slug, the status and the version are out because a restore must not move a shared
link, must not go live unasked, and must not carry a second version number.

### 4. Nothing has to be revalidated, and that was measured

Criterion 2 says the website shows the new version *"within a minute (page revalidation)"*. Every
fetch in `frontend/apps/website` is `cache: 'no-store'` and `next build` reports **every route as
dynamic** — each one reads the currency cookie before it can price anything (`D50`) — so the next
request already reads the new row. The integration test makes that claim the only way it can be
made: the website's own public route 404s on the draft and answers 200 on the same slug a moment
later, with nothing restarted.

So `web-revalidator.ts` and the website's `api/revalidate/route.ts` stay **planned and unbuilt**,
with the measurement on their lines. A shared key and an endpoint that invalidate nothing are two
things to keep working for no gain, and the day a page is cached is the day they earn their place.

### What the refusal carries

`PROGRAMME_NOT_READY` (409, new) with the whole list under **`details.checklist`**, each item
carrying the tab that fixes it. It is deliberately **not** `details.fields`, which is `D51` read
rather than followed: `fields` is *"the only place an input is named"*, and none of these is an
input of the request that was refused — the body holds one field, `when`, and nothing is wrong
with it. A form handed them as `fields` would look for controls that are on other tabs and find
none. A fact about the failure keeps its own key, as `retryAfterSeconds`, `seatsLeft` and
`quoteId` already do.

It is a new code rather than `VALIDATION_FAILED` (nothing about the request is wrong) or
`PROGRAMME_STATE_INVALID` (which means an archived programme cannot be edited): a client answers
this one by drawing the checklist and sending the person to a tab, and a code a page branches on
is worth more than a message it has to read.

### Rejected

| | Why |
|---|---|
| A `status` field in the body | A caller that could name the status could ask for `archived`, which is `UC-S09` with a customer to answer for, or for `draft`, which withdraws a live page with no record. Both would skip the checklist. The route says *publish*; the body says *when*. |
| Treating a time in the past as "now" | The prototype refuses it (`schErrPast`) and so do we. A manager who typed last Tuesday has made a mistake, and publishing immediately would hide it. |
| A checklist item for a paused or by-request schedule | `paused` and `mode: 'request'` are states somebody chose on the dates tab, so requiring a bookable date would mean a live programme could never be paused or re-published. The item asks only that a `schedules` row exists — the programme with nothing at all behind that tab, which offers no date and no explanation (`TP-97`). |
| `published → draft` in the move table | Withdrawing a live programme is `UC-S09`'s `archived`, which has a customer to answer for. There is no quiet route back. |
| `archived → published` | An archived programme becomes a draft first, so that it passes the checklist again before it is on a public page. |
| A named `ChecklistItem` model in all four contracts | `FieldProblem` is in every document because any endpoint can answer a validation failure; this comes from one admin route. It is described inline in `ProblemDetails`, and `UC-S07` is where the same shape becomes a response model a route actually returns. |

### Follow-ups

1. `UC-S07` (`TP-60`) reads the checklist **before** the button is pressed, from the same domain
   function, and is where `ChecklistItem` becomes a named model.
2. `UC-J04` (`TP-79`) runs the same `missingForPublish` before it flips a scheduled programme to
   `published`, writes **no** revision (ruling 3), and tells the planner when a programme that was
   finished when it was scheduled no longer is.
3. `UC-S08` (`TP-61`) restores a snapshot as the **draft**, reading the shape
   `programme-snapshot.ts` defines; what it cannot restore is listed there.
4. The move table has no entry for a status moving to itself. Re-publishing is allowed by the
   command by name, and `archived → archived` — somebody pressing a button twice — stays refused.

---

---

## Changelog

| Date | Change |
|---|---|
| 2026-12-29 | D64 decided while building `TP-75`: **the activity log is paged by cursor and has no total, and its filters live in the address**. `audit_log` is written to while it is read, so an offset reader repeats and skips rows as new ones arrive, and `count(*)` would scan the largest table in the database for every page to print a number that is stale before it renders. The filters are a `method="get"` form, which makes a view shareable, the back button work and the whole screen a function of its address; a cursor is dropped whenever a filter changes, because it is a position in one filtered list. A `date` input gives a Cairo **day** and the endpoint takes an instant, so the offset is read from `Intl` rather than written down — Egypt is `+02:00` in winter and `+03:00` in summer — and the window is inclusive at both ends. **Only staff names are resolved**: a customer's or an agent's is their own personal data (Law 151 of 2020), and the staff filter falls back to the actors on the page when `GET /staff` is refused, because `team.view` is a different permission from `settings.audit`. The feature is **`audit-log`** in the route and the folder on both sides, the name `structure.txt` has always given it; `/settings` became a real page because `menuFor` points the menu there, and the panel list lives beside the menu so the hub and the panel do not import each other. The three indexes were **measured on 20,000 rows and are enough** — composite ones were created, measured and dropped, because the planner used neither. |
| 2026-12-29 | D63 decided while building `TP-72`: **nobody may grant a role that reaches further than their own, and an invitation is the only way in**. The editor offers only the levels the permission catalogue can store — `team` `[3,2,1]`, `settings` `[3,1]`, and nothing at all for fourteen of the sixteen sections — because a grid holding a level the database cannot hold reads back as something else. A grant carries each permission's **own** level rather than the section's, so `levelsOf(grantsFor(grid))` is the grid it came from and `settings: 2` honestly settles to 1. `gridWithin` — the prototype's own `aclWithin` — closed a **real privilege escalation an integration test found**: `team.edit` is level 2, so a manager could `PATCH` their own id onto the owner role, because editing your own row is otherwise legitimate. A staff account is created **only** by invitation, as `invited` with `passwordHash '!'`, and accepting takes the link, a password and the first authenticator code together; the prototype's temporary password made out of the person's own name, email and phone is not ported. The last active owner may be neither disabled nor demoted, and disabling ends every session that person holds in the same transaction. Built-in roles cannot be edited and per-person overrides are not ported — `staff` has no column for them, and one place a person's access is decided is the point. |
| 2026-12-26 | D58 decided while building `TP-50`: a balance is paid **from the account that owes it** and **all of it at once**. The prototype's third amount — *"Pay part now, choose any amount from the deposit up to the full price"* — is not built: `booking_payment_status` has no member for *partly paid*, so a part-payment would sit at `deposit_paid` for ever with `send-balance-reminders` still chasing it, and the option lives in one of the nine files `D45` records as a version behind the artifact. The balance issues **no second document** — `D56`'s one invoice already carries the whole trip, so it is the final invoice and the balance earns a receipt. The anonymous website checkout now takes a **first payment only** (`D38` buys anonymity for the deposit and nothing else) and the new `POST /api/v1/client/trips/:ref/payments` carries **no body at all**. Two things were found and fixed inside the story: nothing anywhere checked the booking's status, so a **cancelled booking would have been handed a working checkout page**; and the return notice believes nothing the provider's redirect says. |
|---|---|
| 2026-12-26 | D57 decided while building `TP-51`, inside `D56`: **a credit note is its own `TPC` series**, because `TPI-2026-0145` is the hundred and forty-fifth *sale* and a shared series makes it the hundred and forty-fifth *document* — an auditor counting sales from the sequence would count refunds among them. `invoice_counters` is keyed by series precisely so this is a row and not a migration. The issuing command is **built with no caller**, like `TP-370`, `TP-99` and `TP-100` before it, because the criterion is this story's and `UC-S15` is unbuilt. The PDF is **rendered on demand and stored nowhere** — every figure is frozen in `invoice_lines`, so `invoices.pdf_id` stays null and `regenerate-pdf.command.ts` stays unbuilt. The document is drawn as HTML **as well as** offered as a PDF, with one `inline` link the browser's own viewer both shows and saves. And two things that were measured rather than assumed: `@react-pdf/renderer` draws Arabic as boxes with no embedded font, so **Cairo ships here under its OFL licence**; and `direction: 'rtl'`, which the library declares in its own style types, **changes no layout at all** — the Arabic page is mirrored with `row-reverse` and `start`/`end`, asserted in a spec because nothing about a rendered page would catch it coming back. |
| 2026-12-24 | D56 decided while building `TP-371`, inside `D31 §3`: **one invoice per booking, numbered from a counter row, and submitted outside its own transaction**. The `invoices` tables have existed since `TP-88` with nothing ever writing a row, which is why `TP-45`'s second criterion and `TP-53`'s first were both open. A booking is invoiced once, when it becomes a sale — the deposit issues it and the balance gets a receipt — enforced by a **partial** unique index, partial because a credit note carries the same `booking_id`. The number is the prototype's `TPI-<year>-<seq>` scheme and deliberately **not** its `Math.max(...used) + 1`: reinstating that and issuing six at once fails every run with two documents on one number. It is not a PostgreSQL `SEQUENCE` either, because a sequence keeps its value through a rollback and every abandoned booking would burn a number — a counter row un-increments, so the series has neither gaps nor duplicates. VAT stays **0** and `vat.ts` is not built, because `D11` owns that ruling. The figures come from typed columns and never from `priceSnapshot`, with the trip line taken as the remainder so the lines add up by construction. Issuing is a call inside the confirming transaction (`D53`'s reading, not an event — pg-boss delivers at least once); **submitting is a five-minute job outside it**, so a government portal can never hold a booking confirmation open. `submission_id` and `submitted_at` exist now with nothing to put in them, which is what makes `D31 §3`'s "an adapter, not a rewrite" true. |
| 2026-12-24 | D55 decided while building `TP-49`: **a trip is reached by reference and customer, and a refusal says nothing more**. The signed-in customer is part of the `findFirst`, not a comparison after it, and a reference that belongs to somebody else answers **404, never 403** — a 403 would say *that reference exists and is not yours*, which is the guessing game `TP-41`'s random reference exists to close, so the two refusals are asserted against each other. The page folds 404 and 422 into one sentence for the same reason. `cost_minor` is **absent from the shape** rather than stripped, after the `#45` review found the public quote publishing it; the money is three server-side figures, with `outstandingMinor` from the one rule that decides it. And a correction **inside `D51`**: `ZodValidationPipe` ignored the `ArgumentMetadata` in its own signature, so seven operations answered a malformed `slug` or `ref` with `path: ''` — nothing had ever asserted a parameter's path. `TP-50`, `TP-51` and `TP-52` inherit all of it. |
| 2026-12-24 | D54 decided while building `TP-425`: **a forgotten password is a six-digit code**, hashed with argon2 and counted down by an `attempts` column, never a link that resets. Asking answers **204 whatever happens** and the three-per-quarter-hour cap is silent, so the form cannot be asked which addresses have booked a trip to Egypt; the screen says *if* that address has an account, and a test asserts the hedge. The code is **verified before its state is read**, which is what makes `expired`, `already_used` and `too_many_attempts` safe to say at all — only somebody who typed the right digits hears them. `RESET_CODE_INVALID` is corrected from 400 to **401**. A reset revokes every session and starts none. And a **defect every test passed**: the lookup window was as short as the code's own life, so an expired code fell out of the search at the instant it expired and could never be *told* it had expired — both specs had back-dated `expiresAt` alone, a state the real path never produces. Found by typing a real code into the running API an hour late. |
| 2026-12-23 | D53 decided while building `TP-53`: **a confirmation is a call inside the transaction, not an event**. `TP-92`'s bus delivers at least once, so an event handler that writes an outbox row can write two confirmations and nothing in the row tells them apart; the confirming transaction is already guarded by `payment_events.provider_event_id`, so a row written inside it is written exactly once or not at all. `BookingConfirmed` and `PaymentSucceeded` therefore stay declared and unpublished, with their comments saying why. One email per payment event, chosen by the booking and not the amount: the event that confirms writes the confirmation, any later payment writes a receipt. The balance reminder is a daily sweep, because nothing happens at the moment a balance falls due, and its "once" is `balance_reminders`'s unique index rather than a query. Only `confirmed` bookings are reminded — narrower than the prototype, which would chase a half-made booking for money. `reminderDays` is read live and `balanceDueOn` from the snapshot, because one is an operating preference and the other is a term of the agreement (`D7`). A **defect** came out of the same reading: a balance payment's webhook answered 409 and credited nothing, because `assertBookingMove` refuses `confirmed → confirmed`. |
| 2026-12-23 | D52 decided while building `TP-46`: **what a voucher is in `v1.0.0`**. Two kinds and two scopes — a percentage or a fixed amount, on everything or on one programme, which the founder chose and which `vouchers.programme_id` is added for; a percentage is **of the trip price only**, matching the deal `TP-43` read out of the prototype. The prototype's `addon` kind and its `residents` and `groups` scopes are **not ported** and the seed skips those three vouchers by name rather than storing something they are not — it had been folding `addon` onto `fixed`, which made `TP-BALLOON` $120 off any booking, and it had dropped every expiry date and stored `limit: 0` as used-up. A scope nothing can evaluate is **refused, never honoured**. The expiry is inclusive, as the prototype's own filter is. A refusal is reported on the quote with its reason and never thrown, because a mistyped code must still leave a price on the page; the six reasons are one published list the contract, the client and the website's messages all read. `AgreedQuoteQuery` gained a fifth ordered check ahead of the total, so a code that died between the quote and the booking says *that* rather than "the price has changed". |
| 2026-12-23 | D51 decided while building `TP-454`: **one shape for "which input was wrong"**. Six had grown in four modules, because `ProblemDetails.details` is an untyped bag and each was written by somebody looking at the error in front of them. `details.fields` is now always a list of `{ path, reason, message }` and the only place an input is named; a conflict about one field is a list of one, and a fact about the failure keeps its own key. The path is a **dotted path into the request body**, owned by the rule that refused it, so a form finds its control; the reason is a stable name, because `TP-39`'s Arabic interface cannot match English text. `FieldProblem` is a named model in all four contracts, so a generated client gets a type where it had an untyped bag. Two corrections came with it: `quotedRequestMismatch` becomes `keyof QuotedRequest` — `'single_rooms'` matched no field on any request this API accepts — and `assertPasswordAllowed`'s `too_short` is recorded as unreachable through the register route, which the test that claimed to cover it had never noticed. |
| 2026-12-21 | D48 decided by the founder, starting `TP-453`: **an unpriced child takes a seat.** `GET /departures` counted adults + children for `fitsGroup` while `POST /bookings` took `quote.pax` — the charged heads, which is zero children on every programme we have — so a family of four was told a date had room and given two seats, the booking row said nobody brought a child while `booking_travellers` listed two, and an expired hold gave back two seats of four. The **price is untouched**: `payingChildren` still returns 0 and all 242 golden rows pass, because `D17` makes that file the reference. `seatsFor` becomes the one rule and `seatsHeldBy` is that function over the booking's own row; the row now records the party that travels; and the booking endpoint enforces the group limits, which nothing checked at all. `D43` ruling 3's publish checklist stays open as the fix for the money. |
| 2026-11-26 | File created. D1–D8 recorded as already settled; D9–D25 opened from a review of the prototype, the docs and the planned structure. |
| 2026-11-26 | D26 decided: USD only. Supersedes D10, narrows D9 to agent KYC. Two open items: USD support on the Paymob account (blocking), and whether agent payouts stay multi-currency. |
| 2026-11-26 | D27 opened: there is no registered company yet, and a tourism licence is the project's longest-lead item. It blocks D11, D18 and D26 open item 1, which are marked accordingly. D28 decided so that none of this blocks development: every booking and payment story is built against `FakeGateway` and the Paymob sandbox. |
| 2026-11-27 | D26 reframed after the founder's correction: the multi-currency **capability is kept**, only USD is enabled at launch, because EGP for Egyptian customers is an intended next step. D10 is therefore deferred, not superseded. Open item 2 answered: agent payouts in USD. D29 decided, naming every library the planned files need. |
| 2026-11-27 | D30 decided: the layer-first build sequence is replaced by the vertical slices already in `PLAN.md`; its first three steps are kept as Phase 0. The full Jira import finished (368 issues), Sprint 1 was created with the Phase 0 tasks, and the backlog was ranked in phase order. |
| 2026-12-02 | D31 decided after a full-product review (`docs/ROADMAP.md`): the server-side quote store, the booking and payment state machines, and the invoice submission port. Three tasks added to the backlog and to Jira (`TP-369`–`TP-371`). |
| 2026-12-03 | D32 decided: every use case becomes a story in its version now, with sub-tasks still deferred to refinement. 52 stories added to the backlog and to Jira (`TP-372`-`TP-423`); `build.mjs` now takes each story's version from its epic. |
| 2026-12-03 | D12, D13, D16 and D17 decided as recommended, so Sprint 1 can start: UTC everywhere with a daylight-saving test, sessions as rows in PostgreSQL, migrations as a CI step before the new containers start, and the golden price file generated before any pricing code. |
| 2026-12-05 | D33 decided: the whole product runs on Docker from one command, and CI builds and pushes the five images. `TP-84` widened from the three services to the whole stack. |
| 2026-12-06 | D33 amended: Compose profiles let the backend tier, the frontend tier or everything start on its own. `cp .env.example .env` is now the first step of setup, because the bare `docker compose up` reads `COMPOSE_PROFILES=all` from it. |
| 2026-12-06 | D34 decided: the three dashboards become one app built once per portal, mirroring the backend's `portals/ modules/ platform/`. Three images, three hostnames and three origins are unchanged. |
| 2026-12-08 | D35 opened after an outside architecture review: can one person be a customer and an agent at once? The same review confirmed that `v1`–`v1.5` are product releases, not subscription plans. Its two other findings were applied: `platform/auth/` and `platform/routing/` were missing from the frontend plan. |
| 2026-12-09 | D36 decided: customer sign-in is email only. The SMS gateway is gone from the model, the diagrams, the backlog source and `TP-48`; WhatsApp in `v1.4.0` stays the second channel. One line waits on `TP-88`. |
| 2026-12-09 | D37 opened: the prototype grants access by section and level, the schema by permission code. Three tasks are blocked until the two are reconciled, and `TP-89` leaves the permission tables empty because of it. Recommendation written: codes ordered by level. |
| 2026-12-09 | D37 decided the same day: a permission is a code and a level ranks it. The admin keeps its grid, the API checks a named action. `TP-104` moves to Sprint 1 ahead of `TP-95` and `TP-96`, which were scheduled before the task they depend on. |
| 2026-12-09 | D38 decided: a customer gets an email, a password and a WhatsApp number at the end of booking, not before. The magic link is removed. The use-case map had recorded only the passwordless half of a prototype that carries both, so `UC-B09` changes and two use cases are added. D36 stands: reset by email, no SMS. |
| 2026-12-10 | D39 decided while building `TP-95`: the session check is one middleware plus two guards registered globally, instead of a session guard inside each portal — a controller can no longer be unprotected by forgetting a decorator. D29 gained two rows: the `Cookie` header is parsed in `session-cookie.ts` rather than with `cookie-parser`, and `vitest` is in, as the first testable code arrived. |
| 2026-12-11 | `TP-96` built: one OpenAPI file per portal, generated from the running application and split on the route prefix, with each portal's schemas pruned to what it reaches. D29 gained `@nestjs/swagger` and the frontend's `zod`, and records that `@scarf/scarf`'s install script is blocked rather than approved. |
| 2026-12-11 | D40 decided: the backend compiles with `NodeNext` resolution and `@tourpass/shared` becomes CommonJS. Two TypeScript 7.0 deprecations removed, and with them an unspoken reliance on Node 22.12's `require()` of ESM. |
| 2026-12-12 | D41 decided while building `TP-94`: `pino` writes the logs, `@sentry/node` reports the errors, and `/health` is a hand-written controller. `nestjs-pino` and `@nestjs/terminus` were both declined, each because the thing it wraps is already here or is ten lines. Sentry is built and inert until a DSN exists (D28's pattern), and `/health` reports storage as not configured rather than pretending to check it. |
| 2026-12-12 | D42 decided while building `TP-87`: husky, commitlint, lint-staged and release-please, with the issue key required for `feat` and `fix` only — `SDLC.md` §7 asked for it on every commit, which would have rejected thirteen of the repository's own first thirty. One version for the whole platform, written into the constant `/health` reports. |
| 2026-12-14 | D43 decided before the first line of `TP-36`: add-on units gain the two compound forms the seed had been folding away (31 of 116 add-ons, every hotel and meal plan, quoted without their per-person factor); the balance falls due 14 days before departure, as the settings had always said and the prototype never read; a child on a programme with no child rule still travels free, ported exactly and fenced by a publish-checklist item on `TP-11`; and a quote states its currency and rate with USD alone enabled. |
| 2026-12-16 | D19 decided, and corrected: its Context described `rate-limit.module.ts` counting in memory, a file that has never existed, and it answered *where* to count while `TP-48` had already fixed *how many* — five per address and per IP, which **Cloudflare cannot do**, since it sees the IP and the address is in the body. Per address is a PostgreSQL table, per IP is Cloudflare, five in fifteen minutes, locked fifteen, cleared on success, `429` with `Retry-After`. D44 decided the same day: the sign-in screen is designed rather than ported because the prototype has none, password only until `D15`, and the minimum shell — a router, one route, one protected page. D29 gained `react-router`, which it had never named for the three Vite apps. |
| 2026-12-17 | D15 decided: **Resend** in production and **Mailpit in staging**, which `CLAUDE.md`'s "staging never holds real personal data" already required and Resend's one-domain free tier independently makes cheapest — staging cannot email a real person at all. The `resend` package is declined for one `fetch` POST, D41's ruling applied again, while `nodemailer` is taken because SMTP is a protocol and not a POST. Noted: a Resend domain cannot be verified behind Cloudflare's proxy, the same trap as `TP-85`'s certificate. D45 decided the same day: `geoPay`, the artifact's payment-by-location feature, is **deferred and not rejected** — it contradicts D26, D9 and D31 §2 at once, it removes the deposit from the international visitor specifically, and it is most likely a workaround for D26's own open item 1, which cannot be asked until D27. It is revisited before `TP-45`, not after. |
| 2026-12-17 | `TP-370` built the two state machines and found D31 section 2's own lists stale: it named a booking `draft` and a payment `initiated`, neither of which has ever existed, and omitted `pending_payment` and `expired`, which the schema has carried since `TP-88`. Corrected in place rather than in a new entry, because a reader of D31 has to see it. Two rulings came with the real lists — no way back from `pending_payment` to `held` (a retry is a new payment row, which is what the seeded data shows), and `expired` is not `failed` — plus the error code `PAYMENT_STATE_INVALID`. |
| 2026-12-19 | `TP-272` built `D44`'s sign-in screen and its follow-ups are closed. Three rulings came out of building it rather than deciding it: `@tourpass/api-client` now exports each portal's **models and zod schemas** as well as its endpoints — a generated client whose types an app cannot import is half a client, and `D44` asks the form to validate against the generated schema by name; orval's fetch client is configured to return the **success payload alone**, because it had been typing every call as `{ data, status, headers }` while `apiFetch` returns the parsed body and throws, which nothing had noticed in a year because no generated function had ever been called; and `@hookform/resolvers` is declined for fifteen lines of glue, D41's ruling applied again. `i18next` is named in the table beside `react-i18next`, which it had always implied and never said. |
| 2026-12-19 | `TP-93` built `D19` and closed four of its six follow-ups; the fifth, the sweep that deletes spent rows, waits on `TP-92` for a worker. One **open item 1** is added to `D19` rather than decided quietly: five failures per *IP* is the same number as per *address*, and per IP it locks out everyone behind one hotel or office address after one person's typo — built at five as the entry says, made configurable, and the production figure left to the founder. `@nestjs/throttler` is installed at last, six weeks after `D29` named it. A guard written for the new variables then found a defect nobody had looked for: **a variable set to nothing was a value, not an absence** — `compose.prod.yml` renders `SENTRY_DSN: ""`, so a deploy with no Sentry account would have refused to start, and `backend/.env.example` could not be copied as the docs instruct. `readEnv` now treats a blank as unset. |
| 2026-12-21 | D47 decided while building `TP-76`: an expired hold is cancelled only on a definite "nobody paid" — a provider that cannot be reached, or whose answer this adapter cannot read, **blocks the cancellation** rather than causing one, because a cancelled booking that was paid for costs a customer and a late hold costs a seat. The port gains `findPayment`, written from Paymob's own Transaction Inquiry collection with the Authorization header and the response shape marked as readings rather than facts; an inquiry and a callback now carry **the same `providerEventId`**, so the unique index on `payment_events` makes whichever arrives second a repeat instead of a contradiction that Paymob would retry for ever. The job sits in `payments` because that is the only module allowed to see both halves without a cycle. Criterion 3's email is **not** built — nothing can send one yet — so `BookingCancelled` is published for `TP-53` and `UC-J03` to read, and that is said on the issue. |
| 2026-12-21 | D49 decided while building `TP-369`: a stored quote is honoured for 30 minutes, four checks in a fixed order decide whether a booking may use it, every refusal hands back a fresh quote, and the sweep deletes by age so an expired quote can still be refused usefully rather than answering 404. |
| 2026-12-20 | D46 decided while building `TP-92`: pg-boss gets its own PostgreSQL schema, the deploy step installs it as the schema owner (`D16`), and the API and the worker **refuse to start without it** rather than installing it themselves — so `compose.dev.yml` gained a one-shot `migrate` service and `pnpm db:deploy` became both halves of bringing the database up to date. Every queue is declared in one list and a handler for anything else refuses to start; five attempts with capped exponential backoff then one dead-letter queue, watched and logged at `error` level so `D41` reports it. Only the worker consumes, by one module import. A claim in the entry's own first draft is corrected inside it: creating a queue is an `INSERT`, not DDL, unless the queue is partitioned. `D13`'s session sweep and `D19`'s and `TP-93`'s sweeps are closed. |
| 2026-12-22 | D50 decided while building `TP-39`: the enabled currencies are a **`settings` row**, so adding one is a row and not a deploy — `modules/pricing/domain/currency.ts` and the hard-coded `ENABLED_CURRENCIES` in it are deleted as part of the decision. The **rate and the rounding step never leave the server**: `GET /settings` carries a code and a name and nothing a browser could multiply by. **Browsing in a currency is not paying in it** — the four booking steps are shown in the charge currency with one sentence naming it, because `D26`'s open item 1 cannot be asked until `D27`, and carrying the browsing currency into the checkout is `D26`'s own documented failure case. A converted deposit is converted from its own figure, never taken as a percentage of a converted total. And `v1.0.0` **ships English and Arabic only**: the prototype's other 25 languages are an overlay the schema already fits, and the seed switches three of them on with no translations behind them. |
| 2026-12-28 | D60 decided while building `TP-460`: **the website is server-rendered per request, so a client component may read the search**. The switch was raised as a decision because `useSearchParams()` opts a statically rendered tree into client rendering and `LanguageSwitcher` sits in the header every page draws — and the answer came from `next build`, which reports **every route as `ƒ (Dynamic)`**: each one reads the currency cookie, the live API or its own `searchParams`, and the only static route is Next's built-in `/_not-found`, which does not render the shell. So no `Suspense` boundary and no page threading its `searchParams` into the layout — a prop on every page for one component, which a page that forgot it would fail silently. The query string is appended with `.toString()`, which keeps a repeated key an object would collapse. The currency switch is **not** the same problem: it is buttons, because the currency is deliberately not in the address, and `router.refresh()` keeps the address it is on. Measured rather than assumed: `next-intl`'s `Link` with an explicit `locale` writes the prefix even for English, so the asserted hrefs are `/en/...`, which is its own correct behaviour. |
| 2026-12-27 | D59 decided while building `TP-52`: a refund is **the free window or a tier, never both**, because the prototype publishes two cancellation rules that cannot both apply — *"free cancellation up to 24 hours before departure"* would answer every row of its own *"{d}+ days before: {p}% back"* table — and `tp-store.js` and the admin's validation both show them as two settings on one programme, with `freeH: 0` switching the window off. It is taken out of the **newest succeeded payment first**, one `Payment` row of kind `refund` per slice and one credit note for the whole of it (`D57`); the booking is **cancelled at once and the refund follows**, so a provider that will not answer leaves money owed rather than seats held — `D47` the other way round, because the seats are the traveller's own to give back. The reason is shown and saved **always**, not only when nothing comes back, and the refund is capped at what was actually paid. Two things in the prototype are recorded as demo shortcuts rather than ported: its client app gates cancelling on twenty-four hours **from booking** and refunds to a wallet, ignoring the policy it displays. **No cancellation email** — the credit note under the invoice it corrects is the durable record. |
| 2026-12-29 | D62 decided while building `TP-54`: a staff sign-in is **two steps**, the password answering a short-lived challenge rather than a session, and a staff member with **no** second factor signs in on the password alone — the criterion is conditional, enrolment is unbuilt, and every seeded account has it off. The TOTP secret is **really encrypted** by a new `platform/crypto/secret-box.ts` (AES-256-GCM over `node:crypto`), which is deliberately **not inert** when the key is missing: storing the secret in the clear and signing somebody in without checking their code are the two ways of degrading here, and neither is a mode. Two refusals for the code, `TWO_FACTOR_INVALID` to stay on the field and `TWO_FACTOR_EXPIRED` to go back to the password, with the code verified **before** the challenge's state is read (`D54`'s ruling again). Five wrong **passwords** lock the account and email the oldest active owner, read from the table; a wrong code never counts against them. The menu comes from the section levels and the role's **name is data**, out of `roles.name`. And the grid is published as an object with a property per section, because 3.0 cannot describe a map's keys — `toOpenApi30` now refuses a record rather than publishing a model of the wrong shape. |
| 2026-12-29 | D61 decided while building `TP-80`: a payment difference is **a row in `audit_log`**, written by `RecordAuditCommand` in the payment's own transaction — not a `payment_status` member, not a column, and **not a `payment_events` row**, which would have made the provider's real callback a duplicate and suppressed it. `paid_minor` is credited with **the provider's** figure, because it means money received; **nothing** is credited when the currency differs, since converting would be a command inventing a rate (`D26`); and a success reporting **no usable amount** is credited with our own figure, because both adapters fall back to nought when they cannot read one, so nought against a success is a parse failure and believing it would leave somebody who has paid still owing the money. That last ruling came from running the job, not from reading the code — a two-way comparison would have shipped the opposite. An unanswerable provider stays **not a difference** (`D47`), and the reverse direction is deliberately not found, because `PaymentGateway` has no list-transactions operation. |
| 2026-12-29 | D65 decided while building `TP-55`: a programme **saves as a whole form against its own version**, and **records its own audit row** — so `D64`'s follow-up that `TP-55` is where `AuditInterceptor` lands is read rather than obeyed, because an interceptor runs outside the handler and can record `after` and never `before`, and *nothing is overwritten* is a claim only before-and-after supports. The version is deliberately **not a field**: nobody types one, and a form refused for a missing version would have no control to put the message beside. A conflict is **refused rather than queued** — `updateMany({ where: { id, version } })` is one statement, the loser gets both versions with nothing written, and the browser answers with a notice and a reload they press on purpose. A draft is created `draft` and the status is not a parameter, because publishing has a checklist in front of it; the slug is asked for, refused by the unique index, and **proposed but never corrected silently**, since it ends up in every link anybody has shared. The kinds come from `programme_types` rather than from the browser, declared before `GET /:id` so the literal wins. `programmes.view` and `programmes.edit` join the one permission list at the levels the prototype's own grid gives them; `programmes.publish` waits for `TP-59`. Found on the way: a named schema **cannot** be shared between a request and a response, because `z.toJSONSchema` drops `additionalProperties` on an input and keeps it on an output. |
| 2026-12-29 | D66 decided while building `TP-56`: **a day is numbered by its position**, so reordering is sending the same days in a different order and an empty card is dropped rather than refused — and a day's place is a **`Place`**, not the city the prototype offers, because `programme_days.place_id` has referenced `places` since `TP-88`. There is **no length unit for days** and no migration to add one: a `ProgrammeDay` *is* one day and a stop spanning several is a `RouteStop`, which already has `days` and `nights`. A photograph's **bytes come through the API**, not a presigned URL — all three of the criterion's verbs are things only the server can do, and with a presigned URL the file is public before any of them is known — and the declared content type is a hint while the **magic bytes are the truth**. **Uploading fills the form and saving writes the row**: an upload touches the programme not at all, because appending by itself would bump the version under the three other tabs the editor has open (`D65` applied to a gallery). Metadata is stripped on the way in (Law 151 of 2020) and **one** size is stored, which is recorded rather than quietly done against `D29`'s *"several sizes plus WebP"*. `modules/media` is the eleventh domain module and owns `media_assets`, with **no `permissions.ts`** — `media` is not one of the sixteen sections, so a photograph on a programme is `programmes.edit`. And the policy **keeps the prototype's own `freeH` and `rules`**, which `bookingTermsOf` has read since `TP-34` with no screen ever writing them: a nicer spelling would type-check, pass its tests and silently refund nobody. `STORAGE_UNAVAILABLE` (503) is new, because a write cannot report `skipped` the way a read does. |
| 2026-12-30 | D67 decided while building `TP-57`: **a departure carries its own version** and the schedule is checked against the programme's — `schedules` has no version column and needs none, because the schedule is the editor's fifth tab and `D66` already made every tab share one number, while two planners editing two dates must not collide. **The seat floor is read inside the saving transaction** and never taken from the request: `seatsSold` only moves inside the booking transaction with the row locked (`TP-99`), so a booking taken while the form was open would slip under a check made against the figure the screen was rendered with — and the refusal names the number, because a planner told "too few" has to guess. It takes **no `FOR UPDATE`**: one `updateMany` cannot be split, and a lock here would make an admin form hold the row a checkout is waiting for. **There is no table of status moves** and closing a departure with bookings is allowed: `open`, `guaranteed` and `closed` are three things a manager says about a date and every move between them happens; `closed` stops it being *sold*. A save **generates at once** and answers how many dates it created, because the nightly job is a day away and an empty list looks exactly like a failed save (`TP-97`); generation **only adds**, and blackouts are replaced rather than diffed. Nothing on the form is hidden on the strength of the mode, and the prototype's dates-mode rule is deliberately not ported. **The waitlist publishes no position** — `planOffers` skips a party too large rather than stopping at it, so a number would be wrong for exactly the parties who most want one — and removing an entry marks it `removed` and **clears its offer**, which is what gives the held seats back at once. The routes ask for `programmes.view` and `programmes.edit`, because `departures` is not one of `D37`'s sixteen sections, the same reading as `D66` ruling 7. |
| 2026-12-30 | D68 decided while building `TP-464`, after the founder opened the sign-in page: **the prototype does have a sign-in screen, and `D44` and `D54` each concluded it has none.** It is in `tourpass.html` inside the booking flow, as `bstep` `login` with `reset`, `resetcode` and `resetnew` beside it, and `docs/SCREENS.md` misses all four because they are **states of a flow rather than screens of their own** — which is how two decisions reached the same wrong reading seven days apart. The copy was there too, in both languages, so `D54` decided a six-digit code and an eight-character password that `tour-strings.js` had already specified word for word. The palette was **not** the gap and was checked first: the purple in `tourpass-app.html` is the named `classic` look and the default is `brand`, whose values are `TP-426`'s tokens exactly. What differs is shape and words, so the auth pages now wear the website's frame — square, `0 14px 38px`, `clamp(26px, 3.2vw, 44px)`, a 24px/800 title and a full-width `18px 30px` submit — while the pages behind the password keep the dashboard's, which is the prototype's own arrangement. `--tp-shadow-lg` is added because the two we had were measured off the purple look; a field now reserves 17px for its error, as all four parts of the prototype do; and the website's roomier field scale is applied **inside the auth card only**, because the prototype's two scales are far apart and `Field` is shared. Two prototype sentences are deliberately **not** ported, since they describe a flow we do not have. Both superseded entries are left unedited (`CLAUDE.md`). |
| 2026-12-30 | D70 decided while building `TP-38`: **the website's six written pages, whose every word is a row in `cms_texts` rather than a string in the bundle** — which is criterion 2, *"staff publish a text change and the website shows it without a deploy"*, and the one thing a compiled catalogue cannot do. `GET /pages/:slug` answers the blocks and the texts, **keyed as the row is keyed** (`<slug>.<what>`): the first version stripped the prefix and the frontend's spec passed against a fixture that did not, which only the integration test caught — a test double that lies, for the fifth time here. Six routes draw them with **one** component, because the pages differ only in which blocks they hold; a draft is a **404** and an unknown slug a **422 naming `slug`**; Arabic falls back to the English (`tour-i18n.js`'s own rule) and an Arabic-only text answers in Arabic twice. Three of the prototype's blocks are deliberately not built — `photo` (no column: `MediaAsset` reaches no page), `roles` (no copy at all) and `form` (`TP-40`) — and `sectionsOf` filters a stored list to what can be drawn. The four legal pages are seeded as **drafts with no words**, and nothing links them: a privacy policy is not something to write from a design file. |
| 2026-12-30 | D71 decided while building `TP-40`: **an enquiry is a row in `enquiries`, which is both the record and what the rate limit counts** — the prototype's own `TPData.contact` pushes a *thread* onto a customer, which is half of `UC-G05`'s Post-MVP inbox, so there was nothing to port. `messaging` is the twelfth domain module. Where enquiries are **delivered** is a settings row falling back to the published address, and with nothing configured the endpoint **refuses** (`UPSTREAM_FAILED`) rather than storing a question nobody will read — the one failure that looks like success from every side. The recipient never comes from the request; the programme is a **select prefilled from `?programme=`** and an unknown slug is refused by name rather than dropped; **no acknowledgement email** goes to the visitor, because the screen is the confirmation and the team's email carries a `mailto:` back; the row and its message **commit together** (`D36`); and three per address per quarter-hour is measured **from the oldest message still inside the window**, never the newest. Ruling 8 was found by sending the form's own preflight: **the website was not in `ALLOWED_ORIGINS`** and never had been, so the first thing on it that posts from a browser would have failed in a browser alone while every test and `curl` passed — `compose.prod.yml` said in a comment that the website *is not a browser origin*, which was true until this task. It posts directly and not through a route handler of its own, because a hop would make every enquiry arrive from the website server and leave `IpRateLimitGuard` and `enquiries.ip` meaning nothing. |
| 2026-12-30 | D69 decided while building `TP-465`, out of what `TP-464` measured and did not act on: **the website's corners and shadows were taken from the back office's half of the prototype.** `border-radius: 20px` appears **nought** times in `design/tourpass.html` and nought in `tourpass-booking.html`, against 51 in `tourpass-app.html` and 383 in `tourpass-admin.html` — `TP-426` counted the whole of `design/`, and the whole of `design/` is mostly the admin — while `--tp-shadow-sm` and `--tp-shadow-md` were **character for character** `tourpass-app.html:31`'s own `--shadow` and `--shadow-lg`, the purple look's pair. The website prototype shadows with the brand's ink in all 63 of its surfaces and leaves **61 of them square**. So: three levels measured by counting (17, 15 and 5 surfaces), **no website/dashboard split** because no dashboard reads a shadow token at all, `--tp-shadow-lg` becomes the third level with the auth card reading `--tp-shadow-md` **at the same value it already rendered**, a separate `--tp-shadow-on-dark` for the one card on the dark band, and all nine website corners dropped while `--tp-radius-lg` stays the dashboards' (seven stylesheets read it). An elevation is added **only where the prototype draws one** — four cards, not the dark panels and not the empty or failed states — and the booking flow's 8 to 10px controls stay, because its own are 8, 9, 10 and 14px on bordered controls rather than on cards. The guard reads `design/tourpass.html` as text. It also corrects two misattributions inside `D68`. |
| 2026-12-31 | D72 decided while building `TP-58`: **a payment term left empty is the company's, and a preview prices rules nobody has saved.** The three columns were `NOT NULL` with defaults of 20, 14 and 3, so every programme carried its own copy of a figure the business sets once and nothing could be overridden — while the prototype resolves the deposit as *the programme's, then the company's setting, then 20* (`tp-store.js:2921`) and shows the site's figure as a **placeholder** (`tourpass-admin.html:17371`). So they are nullable, null means *whatever the company asks*, `deposit.pct`/`balanceDays`/`reminderDays` are settings rows read with no cache, and `paymentTermsOf` uses `??` so **0 is a figure and null is an absence**. The screen is what makes that visible: each field is empty with the company's number as its placeholder, because printing it as a *value* turns the default into an override nobody knows to clear. Proved by moving the company's 20 % to 35 % and watching two programmes follow on the next request while one with its own 50 % did not. The **rules are replaced, not diffed** — a season is `{from, to, pct}` with no identity, in the prototype and in the schema alike — the **preview prices unsaved rules through the same chain a real quote runs** ($2,914 and a $583 deposit, with the tab still at version 1 afterwards), and the **deal is upserted** because `seats_sold` counts real bookings: five sold survived a save that changed the percentage and the limit. The prototype's `cost` field and margin line are **not** ported, because there is no column and profitability is `UC-S19`. |
| 2026-12-31 | D73 decided while building `TP-59`: **publishing is a checklist, a revision and one command, and nothing has to be revalidated.** `programmes.publish` is a permission of its own at `full` — the owner and the manager alone in the prototype's own grid, **read out of it rather than chosen**, because `UC-S06` is *"As a manager"* where `UC-S02` is *"As a planner, content editor or manager"*: the people who write a programme are deliberately not the people who decide it goes live, and scheduling takes the same code because choosing *when* is no smaller a decision than choosing *that*. The plan's two commands became **one** — `publish-programme.command.ts` and `schedule-publish.command.ts` differ by one field and share the checklist refusal, the version check, the revision and the audit row, so the second would have been a copy of all four. The **person writes the revision, scheduling included, and the schema is what said so**: `ProgrammeRevision.staffId` is not nullable, so `UC-J04`'s job cannot write one at all, and `UC-S08` wants who *decided* rather than who carried it out. The snapshot holds the content the catalogue owns and leaves out the pricing rules, the deal, the departures, the slug, the status and the version, each for a reason written in `programme-snapshot.ts` — `pricing` and `promotions` own two of those tables and `PricingModule` already imports `CatalogModule`, so the read cannot go the other way at all. And **criterion 2 was already met**: every fetch in the website is `cache: 'no-store'` and `next build` reports every route as dynamic, so the public route goes from 404 to 200 with nothing restarted, and `web-revalidator.ts` and the website's `api/revalidate/route.ts` stay planned and unbuilt with the measurement on their lines. The refusal is the new `PROGRAMME_NOT_READY` carrying the whole list under `details.checklist`, each item with the tab that fixes it — `D51` read rather than followed, because none of them is an input of the request that was refused. |

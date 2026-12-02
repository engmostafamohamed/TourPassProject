# Roadmap: every feature, by version

What TourPass contains, version by version, what each feature actually does, how long each
version takes, the business flow it adds, and the system-design rulings the hard parts need.

Written 2026-12-02 from `design/` (the prototype), `docs/backlog/BACKLOG.md`, `docs/diagrams/USE-CASES.md`
and `docs/DECISIONS.md`. The same study is also published as a document:
<https://claude.ai/artifact/AJvLPhXQg1cNoHwVnUrjic>.

**How this file relates to the others**

| File | Answers |
|---|---|
| `docs/PLAN.md` | *When* things are built: phases, sprints, the launch gate |
| `docs/ROADMAP.md` (this file) | *What* exists in each version, in detail, with durations and flows |
| `docs/backlog/BACKLOG.md` | The same scope as Jira issues with acceptance criteria |
| `docs/DECISIONS.md` | Why a thing is built the way it is |

TourPass is 101 use cases in six versions. The MVP is 49 of them across 14 epics — 13 two-week
sprints, about 6 months for one full-time developer — and its launch date is set by the Ministry
of Tourism licence (D27), not by the code.

---

## 1. Versions, scope and duration

| Version | Scope | Use cases | Epics | Sprints | Calendar | What gates it |
|---|---|---|---|---|---|---|
| `v1.0.0` | Website, booking, Paymob deposit, client sign-in, admin operations | 49 | 14 (`TP-1` … `TP-14`) | 13 | ~26 weeks | Launch only: tourism licence and Paymob live account (D27) |
| `v1.1.0` | Client dashboard: trips, documents, trip builder, inbox, profile, reviews | 15 | 5 (`TP-15` … `TP-19`) | 4–5 | 8–10 weeks | MVP bookings and customer sign-in |
| `v1.2.0` | Agent dashboard: applications, links, commissions, payouts, fraud | 19 | 4 (`TP-20` … `TP-23`) | 6–7 | 12–14 weeks | A new portal plus a money engine; needs payout rails |
| `v1.3.0` | AI: trip planner, city guide, AI programme drafting | 4 | 3 (`TP-24` … `TP-26`) | 3 | ~6 weeks | A hard daily spend cap in settings (D25) |
| `v1.4.0` | WhatsApp and marketing: campaigns, broadcasts, newsletter | 4 | 2 (`TP-27`, `TP-28`) | 3 | ~6 weeks | Meta business verification and per-template approval (D24) |
| `v1.5.0` | Loyalty and wallet, reports, analytics, site search | 10 | 4 (`TP-29` … `TP-32`) | 5 | ~10 weeks | Needs real sales data to be worth building |

All six together are **31–36 sprints: roughly 15–17 months for one developer working full time.**

**Assumptions.** One developer full time, two-week sprints (`SDLC.md` §1), the Phase 0 foundations
landing once. Velocity is measured after sprint 3 and the plan corrected then (`SDLC.md` §9). A
second developer does not halve the MVP — pricing, booking and payments are one dependency chain —
but it does roughly halve everything after it, because the later versions split cleanly by portal.

The legal track (D27) runs beside all of this and is measured in months, not sprints. It is the
real launch date.

---

## 2. Build order

1. `TP-1`, `TP-2`, `TP-3` Foundations, database and platform — sprint 1.
2. `TP-5` Pricing and quotes — sprint 2. **Before the catalogue and before any screen that shows a
   price:** every screen downstream displays its output, and it is the rule set most likely to be
   ported subtly wrong. The golden price file (D17) comes first inside this epic.
3. `TP-4` Programme catalogue — sprint 3.
4. `TP-6` Booking and deposit payment — sprints 4–5.
5. `TP-9` Email and `TP-7` Client sign-in and trips — sprint 6.
6. `TP-8` Balance, cancellation and holds — sprint 7.
7. `TP-10` Admin sign-in, staff and roles — sprint 8. **Before the admin screens:** permissions
   retrofitted onto finished screens is the usual way an admin panel leaks data.
8. `TP-11` Admin programme management — sprints 9–10. Real content entry starts here, not after launch.
9. `TP-12` Admin bookings, customers and money — sprints 11–12.
10. `TP-13` Website content and settings, then `TP-14` Launch readiness — sprint 13+.

Only the launch gate waits on the licence. Every epic above it is built, tested and demonstrated
against `FakeGateway` (D28).

---

## 3. `v1.0.0` — the MVP: 14 epics, 49 use cases

Everything needed to sell a trip, take money for it, look after the customer afterwards, and let
staff run the business without a developer. Nothing else.

### Phase 0 — foundations (sprint 1, 15 tasks)

| Feature | What it does | The rule it carries |
|---|---|---|
| Two workspaces | `backend/` and `frontend/`, each with its own lockfile and `packages/shared` | The only link is one OpenAPI contract per portal |
| CI and contract check | `backend-ci`, `frontend-ci`, `contract-check` on every pull request | A failing contract check blocks the merge |
| Local environment | Docker Compose: Postgres, MinIO, Mailpit | `pnpm dev` starts everything; Mailpit catches outgoing email |
| Staging | Deploys on every merge to `main` | QA happens on staging, never on a laptop |
| Module boundaries | `dependency-cruiser` and ESLint | Portals hold HTTP only; a module is reached through its `index.ts` |
| Prisma schema and seed | One schema file per module (23), seed from `seed/*.json` | `pnpm db:seed` reproduces the prototype's counts exactly |
| Golden price file | `test/golden/prototype-quotes.json` generated from the prototype | Written before any pricing code (D17) |
| Platform layer | Config validation, error shape, request ids, events and jobs on pg-boss, idempotency, rate limiting, logging, Sentry, health, sessions | Events publish in the same transaction as the work that caused them |

### Phase 1 — the product can sell (sprints 2–5)

| Feature | What it does | The rule it carries |
|---|---|---|
| Pricing and quotes | The API returns list price, discounts, total, deposit and balance due date for a date and a traveller mix | Season % by date window, then group tier (min 2 pax) %, then the deal %; child price is a percentage of the adult unit (prototype default: ages 2–11 at 70%); infants are counted, not priced; single-room supplement is a fixed amount per single room, never on a day trip, capped at the number of adults; when vehicle pricing is on the price is per vehicle (`ceil(pax / capacity)`, capacity 4 by default) instead of per person; a departure's own price overrides the programme's |
| Vouchers | A code reduces the quote: percent or fixed, with scope, expiry and a usage limit | An expired, used-up or out-of-scope code explains why; a cancelled booking releases the use |
| Deposit and balance | The quote states what is payable now and what is owed later | Deposit percentage comes from the programme, falling back to the company setting (prototype default 20%); the balance is due a set number of days before the start date |
| Programme catalogue | Browse and filter by type, city, price, rating, length, level, style, kids, language, pickup and dates | Filters stay in the URL; draft, scheduled and archived programmes never appear |
| Programme page | Price, deal, deposit, highlights, included and excluded, the day-by-day timeline, the guide, before-you-book facts, gallery and rating | Arabic is RTL with no horizontal scroll at 390px; an unknown slug is a 404; share cards come from the SEO fields |
| Departures and seats | Shows the next open departures with seats left | Four schedule modes: set dates, weekdays, daily, on request (prototype defaults: weekly on Saturday, daily for a day trip, 16 seats). Booking closes at the cut-off (48 hours before a package, 12 before a day trip); blackout ranges and the season window remove dates; a paused programme offers none; a full departure offers the waitlist instead of Book |
| Reviews on the catalogue | Average rating and review count on the list and the page | No reviews shows a "New" badge; hidden reviews never show; featured reviews come first |
| Language and currency | Arabic under `/ar`, currency from settings | One enabled currency hides the switch; enabling a second shows it with no code change and no deploy (D26) |
| Booking, four steps | Date and travellers, add-ons, traveller details, payment | The group size stays within the programme's minimum and maximum (prototype default 1–12); children's ages are asked because they change the price |
| Add-ons | Tickets, activities, hotels, transfers, meals and guides priced per person, group, night or day | Default add-ons are preselected and locked ones cannot be removed; an event night is offered only while it has seats; any change re-quotes from the API |
| Traveller details | Lead traveller name, email and phone; name and age group per traveller | Egyptian mobile formats are accepted and normalised; a matching email or phone attaches the booking to the existing customer instead of creating a duplicate |
| Seat locking | Holds seats for the booking being paid for | The departure row is locked (`SELECT … FOR UPDATE`) and the database refuses `seats_sold > seats`; two people buying the last seat at once is an integration test, not a hope |
| Deposit payment | Pays the deposit or the full amount through Paymob | The browser never sends a total; pressing Pay twice creates one booking (`Idempotency-Key`); the webhook's HMAC signature is verified before the payload is trusted; a repeated webhook is ignored by its provider event id |
| Price and policy snapshot | The booking stores the price and the cancellation policy as they were | Changing the programme tomorrow never changes an existing booking |
| Waitlist | Joins a full departure with name, email, phone and traveller count | First in, first offered; the same person is not added twice for the same date |

### Phase 2 — the customer is looked after (sprints 6–7)

| Feature | What it does | The rule it carries |
|---|---|---|
| Customer sign-in | An email link or a 6-digit code | Valid 15 minutes, single use; an unknown address gets the same answer as a known one; rate limited; no auto-generated passwords (the prototype's shortcut is rejected) |
| My trip | Dates, travellers, add-ons, amount paid, amount owed, due date | Another customer's reference is refused, not hidden |
| Invoices | A PDF invoice per succeeded payment, in the customer's language | A yearly sequence number, never edited; a refund produces a credit note beside the original |
| Pay the balance | Pays exactly what is owed | The button disappears when nothing is owed; the webhook triggers the receipt and the final invoice |
| Cancellation | Shows the refund before confirming, then cancels and refunds | The refund comes from the policy saved on the booking: a free window (prototype default 24 hours before the start) and then rules of days-before to percentage; seats are released and the waitlist offered; self-service stops once the trip has started |
| Expire unpaid holds | Every 5 minutes, releases seats held by unpaid bookings | The gateway is checked first, so a missed webhook confirms the booking instead of cancelling it |
| Balance reminders | A "soon" reminder before the due date and a "due" one on it | Each kind is sent once per booking, enforced by a unique constraint; nothing is sent for a cancelled or fully paid booking |
| Waitlist offers | Emails freed seats to the oldest entries that fit | An unused offer expires in 24 hours and passes to the next person |
| Payment reconciliation | Compares yesterday's payments with Paymob | A difference is corrected or flagged for Finance; no payment is lost silently |
| Email notifications | Confirmation, receipts, reminders, cancellations | Every message exists in English and Arabic; sending retries with growing gaps; a bounce is recorded on the customer |

### Phase 3 — the business can be run (sprints 8–12)

| Feature | What it does | The rule it carries |
|---|---|---|
| Staff sign-in with 2FA | Password plus a 6-digit authenticator code | Five wrong passwords lock the account and alert the owner; every sign-in is audited; static staff logins from the prototype are rejected |
| Roles and permissions | Nine roles over sixteen sections at four levels: hidden, view, edit, full | The API enforces the level on every request; the menu only hides what the role cannot use. Two separate flags control seeing contact details and exporting data |
| Audit log | Who changed what, when and from which IP | Before and after values with sensitive fields masked; append-only |
| Programme editor | Basics, content, day by day, photos, departures, price and deal, add-ons, route, policies, SEO, translations, history | Two staff editing the same programme: the second save returns a version conflict and nothing is overwritten |
| Day-by-day content | Per day: label, title, text, optional place, start time, length, why it is worth it, things to do | Every traveller-facing field exists in English and Arabic |
| Photos | Upload, resize, alt text, reorder | Several sizes plus WebP, stored off the app server |
| Departures management | Seats, price, status (open, guaranteed, closed), guide, cut-off, season window, blackout dates, and the waitlist in order | Reducing seats below the number already sold is refused |
| Prices, seasons and deals | Child, single-room, season, group-tier and vehicle rules with a quote preview before saving | Deals carry a percentage, an end time, a rolling countdown and a seat limit; programme deposit and balance days override company defaults |
| Publish and schedule | Publishes now or at a set time | The ready-to-publish checklist (price, days, photos, English, Arabic) blocks an incomplete publish; the website shows the change within a minute; a job publishes scheduled programmes and stops if the checklist broke |
| Revisions | A full snapshot on every publish | Restoring a revision makes it the draft; publishing it stays a separate, audited step |
| Catalogue reference data | Cities, places, guides and add-ons | Guides carry languages, base city, status and weekly availability; add-ons carry kind, unit, price, cost, cities and event nights with seats |
| Bookings desk | Search and filter by status, payment, programme, date, channel and agent; CSV export | Export is a permission; a role that may not see contact details gets masked emails and phones |
| Phone and WhatsApp booking | Staff book for a customer who called | The same pricing rules as the website; a payment link by email, or cash and transfer recorded by Finance; the channel is "admin" and the staff member recorded |
| Change a booking | Moves it to another date, or assigns a guide | Seats move between departures in one transaction; a price difference is shown and the amount owed updated |
| Cancel and refund | Cancels by the saved policy and refunds part or all | Refund needs full access to payments; the result arrives by webhook; seats are released, the waitlist offered, and any agent commission reversed |
| Manual payments | Records cash and bank transfers with their reference | The staff member is recorded; reaching the full amount issues the invoice |
| Invoices and credit notes | Issued automatically on payment and refund, with VAT and a yearly sequence | An invoice is never edited: a correction is a credit note; the PDF regenerates in English or Arabic |
| Customers | Bookings, payments, documents, consent and notes in one view | Duplicates can be merged; a blocked customer can neither sign in nor book |
| Deals and vouchers | Codes with value, scope, expiry and usage limits, plus usage figures | An active deal can be ended early |
| Trip completion | Marks a booking completed after its end date | A completed booking can no longer be cancelled |

### Phase 4 — launch readiness (sprint 13+)

| Feature | What it does | The rule it carries |
|---|---|---|
| Content pages and settings | About, FAQ, guides, journal, careers and legal pages in both languages; company settings, currencies, deposit, balance days, payment methods | Published without a deploy; payment and AI keys are never stored in settings; there is no resident or domestic price (D9, D26) |
| Contact form | Sends a visitor's question to the team | Invalid input sends nothing; repeated submissions are rate limited |
| Security review | Reviews auth, permissions, webhooks, uploads and secrets | A forged webhook payload must be rejected in a test |
| Load test | k6 against the booking flow before the October–April season | Run before the season, not after the first busy day |
| Backups and monitoring | Daily backup with WAL archiving, off-site; alerts and uptime | A restore is actually performed and timed |
| Legal pages | Privacy, terms, cancellation policy and cookies | Reviewed by a lawyer before launch |
| Live payments | Paymob live account replaces `FakeGateway`, production deploy | The fake gateway must be unable to start in production: the app refuses to boot |

### The MVP business flow

1. A visitor browses the catalogue and asks for a price. **The API quotes**; the quote is stored
   with an id and a short expiry.
2. The visitor completes the four booking steps. **Seats are held** on a departure row locked for
   the transaction, and the booking saves its own price and cancellation policy.
3. The visitor **pays the deposit** (default 20%) or the full amount at Paymob.
4. **Only a signed webhook confirms the booking**, issues the invoice and sends the confirmation
   email. A repeated webhook is ignored.
5. If no webhook arrives, the **hold-expiry job** checks the gateway before cancelling anything: a
   missed webhook becomes a confirmation, not a lost booking. Otherwise seats are released.
6. **Balance reminders** go out once each, "soon" then "due"; the customer pays the balance from
   the client dashboard and receives the final invoice.
7. A **cancellation** — by the customer or by a manager — refunds against the policy saved on the
   booking, releases the seats and **offers them to the waitlist**, which expires in 24 hours.
8. After the end date the **completion job** closes the booking.

Staff do the same things from the admin — phone bookings, date changes, manual payments, refunds —
through the same commands, so there is one set of rules, not two.
See `docs/diagrams/mermaid/sequence-booking-deposit.md`, `sequence-hold-expiry.md`,
`sequence-balance-reminder.md` and `sequence-cancel-waitlist.md`.

---

## 4. `v1.1.0` — client dashboard: 5 epics, 15 use cases

Serves customers who have already paid. First after the MVP because reviews feed the catalogue's
ratings, and ratings sell trips.

| Feature | What it does | The rule it carries |
|---|---|---|
| My trips and progress | Every trip with its stage, countdown and what happens next | The stage comes from the booking's status and dates, never from the browser |
| Route map | Follows the trip leg by leg on a map | MapLibre with OpenStreetMap tiles: no API key, no per-view billing (D29) |
| Travel documents | The customer uploads a passport scan or visa | Presigned direct upload, virus-scanned by a job before anyone can open it, private behind a short-lived signed link, deleted at the end of retention. Never on staging (D21) |
| Request a change | Asks to move a date, add a traveller or change an add-on | A request, not a change: staff apply it through the admin so seats and money follow the same rules |
| Trip builder | Builds a custom trip from cities, nights and add-ons with a live price | The price comes from the same pricing module as the catalogue; a custom trip becomes a booking only after staff confirm feasibility |
| Messages | One inbox between the customer and the team, with live chat on the website | Live chat across instances uses Postgres `LISTEN/NOTIFY` first, Redis only at the scale stage |
| Notifications | In-app notifications for payments, reminders and replies | Read state is per customer; an email is still sent for anything involving money |
| Profile and consent | Name, language, contact details and marketing consent | Consent is stored with when and how it was given (PDPL No. 151/2020) |
| Download or delete my data | Exports everything held about the customer, or deletes it | Real deletion of personal data, business records kept anonymised; the passport scan goes with it |
| Sign out other devices | Lists sessions and ends them | Needs sessions stored as rows, which is why D13 is settled before the MVP ships |
| Write a review | Reviews a completed trip, with a rating and text | Only a completed booking can be reviewed, once; staff moderate before it shows |
| Moderate reviews | Staff hide, feature or reply to a review | A hidden review never shows anywhere, including the average |
| Review request job | Asks for a review after the trip ends | Sent once per booking |

**The flow it adds.** The customer pays (v1.0.0), then signs in → uploads a passport before the
deadline → follows the trip on the map while it runs → is asked for a review after it ends → the
review is moderated → the rating appears on the programme page. A change request or a question
enters the same inbox staff already use, so nothing arrives by private WhatsApp and disappears.

---

## 5. `v1.2.0` — agent dashboard: 4 epics, 19 use cases

The first version that grows revenue instead of serving it, and the most intricate after booking:
a new portal plus a money engine that owes people money.

| Feature | What it does | The rule it carries |
|---|---|---|
| Partner application | An agent applies with business details, languages and payout preferences | Applications can be closed in settings; the application keeps its own review log |
| KYC documents | Identity and company documents uploaded for review | The same handling as passports (D21). Only the last four digits of an identity number are stored, never the number itself (D9) |
| Application tracking | The agent sees the stage of their application | Staff see the same log; a rejection carries a reason |
| Agent sign-in with 2FA | Agent session on its own host | Agent cookies are host-only, never shared with the customer cookie |
| Referral links | Creates links per programme or campaign | A click is attributed for a fixed window (prototype default 30 days) and the last link opened wins by default; both are settings |
| Coupons | Codes the agent shares, with their own discount, limit and expiry | A coupon that is off, past its date or over its limit stops working, and says so at checkout |
| Booking with an agent code | The traveller gets a discount and the booking carries the agent | Prototype default traveller discount 5%; the discount is applied by the pricing module, never by the link |
| Stats | Clicks, bookings, conversion and earnings over time | Recharts, right-to-left aware (D29) |
| Commission calculation | Works out what the agent earns on a booking | Four modes: per package component (flights, hotels, tours, transfers, extras), per programme class, one flat rate, or the agent's own rate; a net-price programme pays the difference instead of a percentage. A tier bonus is added (prototype: Bronze 0, Silver +1 at $3,000 or 3 bookings, Gold +3 at $10,000 or 6), then the best running promotion if it pays more, capped at 50%. A recruiter earns a share of their recruits' sales on top (default 1%) |
| Commission release | Holds the commission until it is safe to pay | Default: the trip has ended and the traveller has paid in full, plus any extra hold days per programme. A cancellation or refund voids it |
| Payout requests | The agent asks to withdraw | A minimum applies (prototype default $50); commissions are earned and paid in USD at launch, with the rate frozen onto the payout (D26) |
| Payout batches | Finance approves many payouts at once and exports a bank file | Every movement is a new ledger row; a balance is never edited in place |
| Commission adjustments | Finance corrects a rate or an amount with a reason | The adjustment is a row with who, when and why — never a quiet edit of the original |
| Fraud flags | Catches self-referrals, duplicate clicks and click floods | Prototype defaults: a repeat click within 24 hours is one click, more than 30 an hour is a flood, a score over 80 freezes the account, and an agent earns nothing on their own booking |
| Notices and messages | TourPass sends notices to all agents or one tier; agents message the team | Notices reach only agents approved before the notice was written |

**The flow it adds.** Agent applies → uploads KYC → the agents manager approves → the agent gets a
code, links and coupons → a traveller clicks and books with their discount → the booking is
attributed inside the window → the commission is calculated at booking time and stored with the
booking → it stays held until the trip ends and the traveller has paid in full → the agent requests
a payout above the minimum → Finance batches it, exports the bank file and marks it paid. A
cancellation anywhere in that chain reverses the commission; a fraud score above the threshold
freezes the account before money moves.

---

## 6. `v1.3.0` — AI: 3 epics, 4 use cases

Few use cases, but the only version with an unbounded running cost. It ships with a spending cap
or it does not ship.

| Feature | What it does | The rule it carries |
|---|---|---|
| AI trip planner | A visitor describes what they want and gets a suggested plan, then a real price | The Claude API is called from the backend only; the plan's price comes from the pricing module, so the AI never invents a number |
| City guide | Cities and places with our own content first and AI suggestions marked as such | Our places are the source; an AI suggestion is labelled and carries its sources |
| AI chat review | Staff read AI conversations and turn a plan into a booking | Conversations are personal data: retention applies, and staff access is a permission |
| AI programme drafting | A planner drafts a programme's text and days with AI | A draft is never published by the AI: the checklist and a human publish stay in the way |
| Spend controls | Daily caps per visitor and for the whole platform, in settings | The cap lives in settings, not in code; when the budget or the provider is exhausted the chat button disappears rather than erroring |

**The flow it adds.** Visitor asks in chat → the backend checks the per-visitor and platform budget
→ the model proposes cities, nights and add-ons → the pricing module prices exactly that plan →
the visitor books it through the normal four steps, or sends it to the team → staff see the
conversation in the admin. Nothing in that chain can confirm a booking or set a price by itself.

---

## 7. `v1.4.0` — WhatsApp and marketing: 2 epics, 4 use cases

Small in code, long in waiting: Meta business verification and per-template approval are external
queues measured in weeks, so the paperwork starts during the MVP (D24).

| Feature | What it does | The rule it carries |
|---|---|---|
| WhatsApp channel | Sends booking messages and campaigns through WhatsApp Cloud API | Every template is approved by Meta before use; the token lives in a server environment variable |
| Campaigns | Sends an approved template to a chosen audience, scheduled | Sending slows when the queue fills (backpressure); a failed send lands in the dead-letter queue |
| Opt-in and opt-out | Records who agreed to WhatsApp and who left | An opt-out is honoured immediately and permanently, across every channel that sends marketing |
| Delivery status | Shows sent, delivered, read and failed per message | Status arrives by webhook and is verified like any other provider call |
| Broadcasts | Staff send a message to an audience by email or in-app | The same audience rules and the same opt-out as campaigns |
| Newsletter | Visitors subscribe from the website | Double opt-in, and an unsubscribe link in every email |

**The flow it adds.** Marketing writes a template → submits it to Meta → approval arrives → an
audience is chosen → the campaign is scheduled → jobs send it at a controlled rate → delivery and
read status come back by webhook → replies land in the same inbox as everything else → anyone who
opts out is excluded from every later send.

---

## 8. `v1.5.0` — loyalty and insights: 4 epics, 10 use cases

Last on purpose: it optimises a business that must already be working, and most of it needs real
sales history to mean anything.

| Feature | What it does | The rule it carries |
|---|---|---|
| Points and tiers | Customers earn points on paid trips and move between tiers | Points are a ledger: every movement is a row, and a balance is a sum, never an edited number |
| Wallet | Holds refund credit and top-ups, spendable on a booking | Same ledger rule; a wallet payment is a payment row, so invoices and reports stay correct |
| Rewards | Points are redeemed for a reward with a validity window | Redemption is checked server-side against the live balance; the deduction and the reward are one transaction |
| My deals and vouchers | The customer sees what they can use | Scope and limit are enforced at quote time, not at display time |
| Overview dashboard | Today's bookings, money in, occupancy and alerts | The figures come from the same queries as the reports, so two screens never disagree |
| Sales and profit reports | Revenue, cost, margin and occupancy by programme, month and channel | Reports run off precomputed views refreshed by a job, so a report never slows down booking |
| Expenses | Owners record costs so margin is real | A programme's cost field plus recorded expenses make the profit figure meaningful |
| Exchange rates | A daily job refreshes rates | A move larger than a threshold waits for staff approval; the rate used by a booking stays frozen on it (D10) |
| Visitor and campaign analytics | Visits, sources, funnels and campaign results | Analytics failing never blocks booking |
| Site search | Searches programmes, places and content in both languages | Arabic is normalised before indexing and before searching — alef forms, ta marbuta, ya, diacritics, tatweel, the leading article — or `الاقصر` never finds `الأقصر` (D20). Postgres full text, not Elasticsearch |

**The flow it adds.** A trip completes → points are credited to the ledger → the tier is
recalculated from the sum → the customer redeems a reward or pays part of the next trip from the
wallet → the booking records both the points spent and the money paid → the owner reads margin per
programme with expenses included → marketing reads which source produced those bookings.

---

## 9. System design: what to keep and what to rule on

The architecture in `INFRASTRUCTURE.md` is the right shape for a product this size and does not
change. What was missing is a ruling on each hard part — the places where a wrong choice is only
discovered when a customer is charged the wrong amount or two people get the same seat. The three
rulings that became backlog tasks are recorded as **D31**.

### Keep, and why

- **A modular monolith, not services.** One deployable unit, 23 domain modules with boundaries
  enforced in CI. A booking spans availability, pricing, payments and invoicing — exactly the work
  microservices make painful.
- **PostgreSQL as the only stateful part**, with the job queue inside it (pg-boss): an event is
  published in the same transaction as the booking that caused it.
- **One OpenAPI contract per portal.** The website app cannot see admin endpoints, and a
  response-shape change breaks CI rather than production.
- **The pricing module as the single source of every number**, with the golden file as its reference.
- **A `PaymentGateway` port with a fake implementation** (D28).

### The rulings

| Area | The ruling | Why not the alternative |
|---|---|---|
| Seats | A `Departure` row holds `seats` and `seats_sold`; holding seats locks it with `SELECT … FOR UPDATE` inside the transaction that writes the booking, and a check constraint refuses `seats_sold > seats` | Seat-level rows or optimistic retries are more code and more failure modes at this volume; the constraint survives a bug in the application |
| Quote integrity | A quote is stored server-side and returned with an id and a short expiry; booking sends the id, the server re-prices and compares before charging (**D31**, `TP-369`) | "Don't trust the browser's total" alone still charges silently when the price changed between quote and payment |
| Money | Integer minor units plus a currency column plus the rate used, with one `Money` type in the shared package | Floats produce a cent of drift that reconciliation then has to explain forever |
| Payment truth | Only a signed webhook or a server-side verification confirms a payment — never the browser's return; webhooks idempotent on the provider event id; a nightly reconciliation job as the safety net | The redirect can be replayed or faked, and is simply missed when the customer closes the tab |
| State machines | Booking (draft, held, confirmed, completed, cancelled) and payment (initiated, pending, succeeded, failed, refunded) transitions in one table applied by one function (**D31**, `TP-370`) | Scattered status checks are how a cancelled booking ends up refunded twice |
| Time | `timestamptz` and UTC arithmetic everywhere; trip dates as `date`; Cairo only when rendering; tests across both 2027 DST transitions | Local-time arithmetic makes "48 hours before" into 47 or 49 twice a year (D12) |
| Sessions | Session rows in Postgres, cleaned by a job; customer cookie on `.tourpass.com`, agent and staff cookies host-only | In-process sessions mean sticky sessions and every deploy signing out everyone mid-booking (D13) |
| Permissions | The nine-role, sixteen-section matrix becomes one `can(role, section, level)` function called by a guard on every route, tested role by role | Checking in the UI or per controller by hand is how an admin panel leaks data |
| Two languages | Translated text in `jsonb` `{ en, ar }`, both required by the publish checklist; RTL from the first commit; one shared Arabic normaliser | A translation sprint at the end means retrofitting RTL into finished screens |
| Documents | Presigned direct upload, random object keys, virus scan before the file is reachable, short-lived signed URLs, automatic deletion, never on staging | Passports through the API occupy request workers, and a predictable key is a breach waiting for a crawler (D21) |
| Migrations | A CI step before the new containers start, run by a schema-owning database user; expand, migrate, contract | Migrating at application start means two instances racing to change the schema (D16) |
| Invoicing | Invoices issued through an internal submission port with a no-op adapter; the yearly sequence from a counter row locked in the same transaction (**D31**, `TP-371`) | If ETA e-invoicing applies it becomes one adapter instead of a rewrite (D11); a sequence from a row count produces gaps and duplicates |
| Edges | Cloudflare Access in front of `admin.tourpass.com` from day one on top of 2FA; Cloudflare rate limiting for IP abuse, in-process limits for per-user rules | A public admin sign-in is probed continuously; in-process counters multiply the limit by the number of instances (D19, D22) |
| Caching | Programme pages from Next.js ISR invalidated on publish; settings and rates in a short-lived memory cache; images on the CDN | Publishing must show within a minute without every page view hitting Postgres |

### How the code is written

- **Rules live in `domain/` as pure functions with no framework.** Each pricing rule is its own
  strategy — season, tier, child, single room, vehicle, deposit — composed in one place and checked
  against the golden file.
- **A rule exists once.** A customer cancelling and a manager cancelling call the same command.
- **Commands change, queries read.** Modules call each other directly when they need an answer now,
  and publish events when they only need a reaction.
- **Every external system gets a port and a timeout**, with retries and a dead-letter queue, so any
  one of them being down degrades a feature instead of stopping a booking.
- **The test ladder is the Definition of Done**: unit for rules, golden for prices, integration on a
  real Postgres for seat locks, webhooks and refunds, Playwright in English desktop and Arabic phone
  with accessibility assertions, k6 before the season.

### Hosting

One VPS to start — Caddy, website, api, worker, Postgres, with the three dashboards as static files,
Cloudflare in front and R2 for files. Move to two instances of each service with managed Postgres
and PgBouncer when CPU stays above 70% or an hour of downtime becomes a real loss, not before.
Staging on its own small host, so a staging deploy can never touch production data.

---

## 10. Risks and what to settle now

Four open decisions change code that sprint 1 writes, so they are settled before the first commit.

| Decision | Why it cannot wait | Recommended answer |
|---|---|---|
| D12 time zone | Every date comparison in availability, holds, reminders and cancellation | UTC storage and arithmetic, Cairo at display only, with tests across both 2027 DST dates |
| D13 sessions | Changes auth and the load balancer | Session rows in Postgres |
| D16 migrations | Changes the deploy pipeline | A CI step before the new containers start, with a schema-owning database user |
| D17 golden price file | Pricing cannot be verified without it, and pricing is sprint 2 | Generate it from the prototype over a matrix of programmes, dates, traveller mixes and add-ons |

| Risk | The signal | What changes |
|---|---|---|
| The tourism licence takes a year, or is refused | The first lawyer consultation | Operate at first as a sales channel for a licensed agency (D27, question 3): contracts, invoices and terms change, very little code does |
| Paymob cannot process in USD | Merchant onboarding | D26 reopens; the multi-currency paths are built anyway, so enabling EGP is a settings change |
| Egyptian e-invoicing applies | The accountant's answer | A new, unbudgeted epic and a launch blocker (D11) — the port in `TP-371` is what keeps it from being a rewrite |
| Ported prices do not match the prototype | Sprint 2, against the golden file | Stop and fix before anything that displays a price is built |
| One developer is slower than one epic per sprint | Velocity after sprint 3 | Re-plan with the real number; do not cut the tests or the Arabic |
| Content is not ready at launch | Sprint 10 | Twelve programmes with photos, day texts, policies and Arabic is weeks of work, and not a developer task |
| Meta verification not started | The day v1.4.0 begins | Start the business verification during the MVP (D24) |
| The AI bill | The first week AI is live | A daily cap per visitor and for the platform, in settings (D25) |

### Also worth adding

1. **A kill switch in settings**: close booking, or put the site in maintenance, without a deploy.
2. **A staging anonymisation script** in epic `TP-1`, so "staging never holds real personal data" is
   true by construction instead of by discipline.
3. **A permission test per role per admin endpoint**, generated from the matrix.
4. **A second developer from `v1.1.0` onward, not before.** The MVP is one dependency chain.

What does not change: the two tracks. Legal work and code run side by side, and only the launch
waits for both. Of the 32 epics, exactly one depends on the licence.

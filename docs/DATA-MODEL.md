# TourPass data model

Generated from the prototype database (`seed/db.json`, one JSON document per key) and the built-in catalogue (`seed/catalog.json`: cities, types, programs, places, stop notes, map routes).

In the prototype the whole database is one JSON object kept in the browser and in a shared store. In production, turn each **array** below into a table (or a few), each **map** into a table keyed by its id, and `settings` into a settings table. Field types are what the prototype holds; tighten them (enums, dates as timestamps, money as integer cents/piastres) when you write the schema.

Keys starting with `_`, `v`, `affV`, `compV`, `waV`, `clock`, `czSince` are prototype bookkeeping: skip them.

## `addons` — array, 116 rows
Catalogue of add-ons/components: tickets, activities, hotels, transfers, flights, meals, guides; price per unit, city, kind.

| field | type |
|---|---|
| `active` | bool |
| `all` | bool |
| `ar` | string |
| `at` | number |
| `cities` | array |
| `cost` | number |
| `dAr` | string |
| `dEn` | string |
| `dflt` | bool |
| `en` | string |
| `est` | bool |
| `events` | array / null |
| `group` | string |
| `id` | string |
| `kind` | string |
| `lock` | bool |
| `price` | number |
| `progs` | array |
| `stars` | number |
| `unit` | string |
| `voucher` | string |

## `affAdjust` — array, 2 rows
Manual commission adjustments.

| field | type |
|---|---|
| `agent` | string |
| `at` | number |
| `delta` | number |
| `from` | number |
| `id` | string |
| `newUsd` | number |
| `oldUsd` | number |
| `rate` | number |
| `ref` | string |
| `to` | number |
| `why` | string |

## `affBroadcasts` — array, 4 rows
Messages broadcast to agents.

| field | type |
|---|---|
| `ar` | object |
| `at` | number |
| `aud` | string |
| `by` | string |
| `en` | object |
| `id` | string |
| `reach` | number |

## `affClicks` — map, 7 entries
Affiliate link clicks per agent.

| field | type |
|---|---|
| `camp` | object |
| `cc` | object |
| `d` | object |
| `dev` | object |
| `pg` | object |
| `src` | object |

## `affEvents` — array, 89 rows
Affiliate events (click, lead, booking).

| field | type |
|---|---|
| `ag` | string |
| `at` | number |
| `camp` | string |
| `cc` | string |
| `dev` | string |
| `f` | string |
| `page` | string |
| `src` | string |
| `u` | number |
| `v` | string |

## `affNotes` — array, 15 rows
Notes to agents.

| field | type |
|---|---|
| `ar` | array / null |
| `at` | number |
| `cc` | string |
| `en` | array / null |
| `id` | string |
| `kind` | string |
| `n` | number |
| `ref` | string |
| `srcs` | array |
| `tier` | string |
| `to` | string |

## `agentApps` — array, 3 rows
Agent join applications (KYC docs metadata, review status).

| field | type |
|---|---|
| `agent` | string |
| `ask` | null / object |
| `at` | number |
| `biz` | string |
| `by` | string |
| `cc` | string |
| `city` | string |
| `co` | null / object |
| `docs` | array |
| `email` | string |
| `id` | string |
| `idLast4` | string |
| `idType` | string |
| `kind` | string |
| `langs` | array |
| `log` | array |
| `name` | string |
| `nat` | string |
| `payout` | null / object |
| `phone` | string |
| `promo` | object |
| `reason` | string |
| `sign` | string |
| `status` | string |
| `terms` | number |
| `upd` | number |

## `agents` — array, 9 rows
Travel agents/affiliates: commission terms, programmes, links, wallet.

| field | type |
|---|---|
| `approvedAt` | number |
| `bio` | string |
| `clicks` | number |
| `code` | string |
| `company` | string |
| `country` | string |
| `coupons` | array |
| `cur` | string |
| `customRate` | null / number |
| `email` | string |
| `freeze` | null / object |
| `id` | string |
| `joined` | number |
| `login` | string |
| `name` | string |
| `note` | string |
| `onb` | object |
| `parent` | string |
| `payout` | object |
| `phone` | string |
| `photo` | string |
| `prefs` | object |
| `pw` | object |
| `rate` | number |
| `seen` | number |
| `site` | string |
| `social` | string |
| `status` | string |
| `tfa` | object |

## `appText` — map, 2 entries
App text edits.

## `audit` — array, 21 rows
Audit log of admin actions.

| field | type |
|---|---|
| `at` | number |
| `target` | string |
| `what` | string |
| `who` | string |

## `bookText` — map, 2 entries
Booking page text edits.

## `bookings` — array, 73 rows
Bookings: ref, programme, customer, travellers, dates, money (total, paid, deposit), status, channel/agent, add-ons, px (kids, infants, single rooms).

| field | type |
|---|---|
| `agent` | string |
| `agentCamp` | string |
| `agentCode` | string |
| `agentCoupon` | string |
| `agentRate` | number |
| `agentSrc` | string |
| `agentVia` | string |
| `comm` | object |
| `commBlock` | string |
| `created` | number |
| `cur` | string |
| `current` | number |
| `customer` | string |
| `days` | number |
| `dealOff` | number |
| `end` | string |
| `guide` | string |
| `held` | bool |
| `heldAt` | number |
| `method` | string |
| `notes` | string |
| `paidUsd` | number |
| `pax` | number |
| `pay` | string |
| `program` | string |
| `ref` | string |
| `reminders` | array |
| `source` | string |
| `start` | string |
| `status` | string |
| `step` | number |
| `totalUsd` | number |
| `travellers` | array |
| `vid` | string |

## `broadcasts` — array, 5 rows
Broadcasts to travellers.

| field | type |
|---|---|
| `at` | number |
| `audience` | string |
| `channels` | array |
| `id` | string |
| `open` | number |
| `reach` | number |
| `scheduled` | bool |
| `title` | string |

## `campaigns` — array, 0 rows
Marketing campaigns.

## `cityEdits` — object, 0 entries
Edits to cities.

## `clock` — object, 2 entries
Prototype demo clock (ignore in production).

| field | type |
|---|---|
| `base` | number |
| `real` | number |

## `content` — map, 2 entries
Website text edits (CMS) by language.

## `convs` — array, 5 rows
Conversations (inbox).

| field | type |
|---|---|
| `agent` | string |
| `assignee` | string |
| `at` | number |
| `customer` | string |
| `id` | string |
| `kind` | string |
| `msgs` | array |
| `peer` | string |
| `seen` | object |
| `status` | string |
| `subject` | string |
| `team` | bool |
| `upd` | number |

## `customers` — array, 25 rows
Customer accounts (travellers): profile, contact, nationality, passport (demo values), loyalty tier/points.

| field | type |
|---|---|
| `country` | string |
| `email` | string |
| `first` | string |
| `id` | string |
| `joined` | string |
| `lang` | string |
| `last` | string |
| `lastSeen` | number |
| `login` | object |
| `name` | string |
| `nid` | string |
| `note` | string |
| `phone` | string |
| `points` | number |
| `pointsLog` | array |
| `profile` | object |
| `referredBy` | string |
| `resident` | bool |
| `source` | string |
| `spendHistory` | object |
| `status` | string |
| `wa` | bool |
| `waOpt` | object |
| `waTok` | string |
| `wallet` | number |

## `czSince` — number, 1 entries
Prototype counter.

## `deals` — array, 5 rows
Deals with % off, ends, seats; vouchers are separate.

| field | type |
|---|---|
| `active` | bool |
| `endsAt` | number |
| `endsIn` | number |
| `id` | string |
| `off` | number |
| `rolling` | bool |
| `seats` | number |
| `sold` | number |

## `expenses` — array, 5 rows
Expenses for reports.

| field | type |
|---|---|
| `at` | number |
| `cat` | string |
| `example` | bool |
| `id` | string |
| `note` | string |
| `on` | bool |
| `per` | string |
| `usd` | number |

## `extra` — array, 0 rows
Programmes created in the admin (same shape as catalog programs).

## `fraud` — array, 3 rows
Fraud flags.

| field | type |
|---|---|
| `action` | string |
| `agent` | string |
| `at` | number |
| `detail` | object |
| `id` | string |
| `kind` | string |
| `n` | number |
| `score` | number |
| `status` | string |

## `guides` — array, 8 rows
Tour guides (name, languages, base city, rating, trips).

| field | type |
|---|---|
| `base` | string |
| `id` | string |
| `langs` | array |
| `name` | string |
| `rating` | number |
| `status` | string |
| `trips` | number |
| `week` | array |

## `invoices` — array, 0 rows
Invoices.

## `meta` — map, 3 entries
Per-programme overrides from the editor (titles, content, plan with day details, price, cities, status, publishAt, x = {gallery, sched, pricing, policy, info}). Base catalogue is in seed/catalog.json → programs.

| field | type |
|---|---|
| `featured` | bool |

## `notes` — array, 12 rows
In-app notifications (App).

| field | type |
|---|---|
| `ar` | array |
| `at` | number |
| `en` | array |
| `go` | object |
| `id` | string |
| `kind` | string |
| `to` | string |

## `payBatches` — array, 5 rows
Payout batches.

| field | type |
|---|---|
| `at` | number |
| `exported` | number |
| `id` | string |
| `ids` | array |
| `paidAt` | number |
| `status` | string |
| `usd` | number |

## `payText` — map, 2 entries
Payment page text edits.

## `payouts` — array, 9 rows
Agent/affiliate payouts.

| field | type |
|---|---|
| `agent` | string |
| `at` | number |
| `batch` | string |
| `cur` | string |
| `decidedAt` | number |
| `fx` | number |
| `id` | string |
| `inv` | string |
| `local` | number |
| `method` | string |
| `paidAt` | number |
| `reason` | string |
| `ref` | string |
| `status` | string |
| `to` | string |
| `usd` | number |

## `perms` — object, 5 entries
Permissions per role.

| field | type |
|---|---|
| `finance` | array |
| `manager` | array |
| `owner` | array |
| `planner` | array |
| `support` | array |

## `photos` — object, 0 entries
Uploaded photos map (key → asset).

## `placeEdits` — object, 0 entries
Edits to built-in places.

## `placesExtra` — array, 0 rows
Places added in admin.

## `read` — array, 2 rows
Read markers.

## `reviews` — array, 16 rows
Traveller reviews per programme (rating, text, reply, hidden, featured).

| field | type |
|---|---|
| `at` | number |
| `booking` | string |
| `customer` | string |
| `featured` | bool |
| `hidden` | bool |
| `id` | string |
| `likes` | number |
| `program` | string |
| `rating` | number |
| `reply` | string |
| `text` | string |

## `rewards` — array, 4 rows
Loyalty rewards.

| field | type |
|---|---|
| `active` | bool |
| `ar` | string |
| `en` | string |
| `hours` | number |
| `id` | string |
| `pts` | number |
| `taken` | number |

## `roles` — array, 9 rows
Roles.

| field | type |
|---|---|
| `contacts` | bool |
| `export` | bool |
| `id` | string |
| `lock` | number |
| `perms` | object |

## `routes` — map, 12 entries
Per-programme route (Admin → Programmes → Route): stops with city, days, nights, items (add-on ids, included or optional), text EN/AR.

| field | type |
|---|---|
| `at` | number |
| `by` | string |
| `stops` | array |
| `trip` | array |
| `v` | number |

## `settings` — object, 29 entries
Company settings: currencies, deposit, website switches (chat, AI, newsletter), payments, agents programme, WhatsApp (NO secrets here), AI.

| field | type |
|---|---|
| `address` | string |
| `agents` | object |
| `alerts` | object |
| `app` | object |
| `balanceDays` | number |
| `changeHours` | number |
| `company` | string |
| `defCur` | string |
| `defLang` | string |
| `depositPct` | number |
| `email` | string |
| `invNote` | object |
| `langs` | array |
| `legal` | string |
| `methods` | object |
| `msg` | object |
| `phone` | string |
| `portal` | object |
| `residentPct` | number |
| `sec` | object |
| `selfServe` | bool |
| `site` | object |
| `social` | object |
| `taxId` | string |
| `usdEgp` | number |
| `usdEur` | number |
| `vatPct` | number |
| `wa` | object |
| `whatsapp` | string |

## `spend` — array, 0 rows
Ad spend.

## `staff` — array, 6 rows
Team members.

| field | type |
|---|---|
| `email` | string |
| `id` | string |
| `lastAt` | number |
| `lock` | null |
| `name` | string |
| `pw` | object |
| `role` | string |
| `seen` | string |
| `status` | string |

## `subscribers` — array, 0 rows
Newsletter subscribers.

## `threads` — array, 10 rows
Customer support messages (website chat / app).

| field | type |
|---|---|
| `assignee` | string |
| `booking` | string |
| `customer` | string |
| `id` | string |
| `msgs` | array |
| `status` | string |
| `subject` | string |
| `unread` | number |
| `visitor` | object |

## `tiers` — array, 3 rows
Loyalty tiers.

| field | type |
|---|---|
| `ar` | string |
| `earn` | number |
| `en` | string |
| `from` | number |
| `id` | string |

## `txs` — array, 82 rows
Payment transactions (deposit, balance, refund, method, status).

| field | type |
|---|---|
| `at` | number |
| `booking` | string |
| `cur` | string |
| `customer` | string |
| `id` | string |
| `kind` | string |
| `method` | string |
| `ref` | string |
| `status` | string |
| `usd` | number |

## `visits` — array, 14 rows
Visitor analytics sessions (pages, source, device, country).

| field | type |
|---|---|
| `ag` | string |
| `area` | string |
| `bot` | bool |
| `br` | string |
| `camp` | string |
| `cc` | string |
| `cnt` | string |
| `cu` | string |
| `dev` | string |
| `ev` | object |
| `geo` | string |
| `id` | string |
| `land` | string |
| `lng` | string |
| `med` | string |
| `n` | number |
| `os` | string |
| `part` | string |
| `pg` | array |
| `ref` | string |
| `ret` | bool |
| `scr` | string |
| `src` | string |
| `staff` | bool |
| `t0` | number |
| `t1` | number |
| `tz` | string |
| `v` | string |

## `vouchers` — array, 8 rows
Voucher codes.

| field | type |
|---|---|
| `active` | bool |
| `code` | string |
| `expires` | string |
| `kind` | string |
| `limit` | number |
| `scope` | string |
| `used` | number |
| `value` | number |

## `waCampaigns` — array, 0 rows
WhatsApp campaigns.

## `waTemplates` — array, 6 rows
WhatsApp message templates.

| field | type |
|---|---|
| `at` | number |
| `biz` | string |
| `body` | string |
| `buttons` | array |
| `cardBtns` | array |
| `cards` | array |
| `cat` | string |
| `footer` | string |
| `header` | object |
| `id` | string |
| `lang` | string |
| `lto` | object |
| `name` | string |
| `shape` | string |
| `status` | string |
| `vars` | array |

## `waitlist` — array, 0 rows
Waitlist entries for full departures.

## Logs & monitoring (Admin → Settings → Logs & monitoring)
- `audit` — the activity log: `{ who, what, target, at, sec (dashboard section), kind: change|money|security|danger|settings, diff: [[field, before, after]] }`. Append-only in production.
- `logSign` — sign-ins: `{ at, kind: staff|agent|customer, who, name, login (masked), ok, why: wrong-password|unknown-email|locked|locked-now|paused|expired, how, dev, where, newDev }`.
- `logErr` — grouped errors: `{ id (signature), msg, kind: error|promise, where: website|booking|app|admin|agent, page, src, dev, n, first, last, status: new|resolved|ignored, back }`.
- `logOut` — deliveries and runs: `{ at, ch: whatsapp|email|app|ai|payment|job, what, to (masked), ok, why, n, where }`.
- `logAlert` — alerts raised: `{ id, at, rule, key, text, seen, bell }`.
- `settings.logs` — `{ mask, keep: { act, sign, err, out } (days), rules: { payFail|signFail|errNew|errSpike|jobLate|dataBig|waDown: { on, n, ch: { bell, email, wa } } } }`.

## Catalogue (`seed/catalog.json`)
- `programs`: the 12 original programmes: id, type (classic/route/day…), cities, price (USD), rating, reviews, tone, en/ar {title, blurb, dur, highlights, includes, excludes, plan[{d,t,b}]}. Admin edits live in `meta[id]` and are merged over these (see `design/tour-data.js → mergeProgram`).
- `places`: the city guide library (id, city, hours, open, en/ar {name, kicker, body, tip}).
- `stopNotes` and `mapRoutes`: built-in day details (time, length, note) and App map legs for the original programmes. In production store them as programme day fields (`time`, `len`, `unit`, `place`, `note`, `acts`) like the editor saves.
- `cities`, `types`, `places_geo` (map coordinates).
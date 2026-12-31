// Backlog source for Jira. Use cases (id, name, actors, MVP flag) come from
// docs/diagrams/tools/model.mjs; this file adds versions, epics, the user-story
// "so that", acceptance criteria, technical tasks and the sub-task rules.
// Build: node docs/backlog/build.mjs  →  backlog.json + BACKLOG.md

export const PROJECT = { key: 'TP', name: 'TourPass', initiativeLabel: 'initiative-launch-egypt' };

export const VERSIONS = [
  { name: 'v1.0.0', description: 'MVP launch: website booking with Paymob, client sign-in and trips, admin operations' },
  { name: 'v1.1.0', description: 'Client dashboard: trips, documents, trip builder, messages, profile, reviews' },
  { name: 'v1.2.0', description: 'Agent dashboard: applications, referral links, commissions and payouts' },
  { name: 'v1.3.0', description: 'AI features: trip planner, city guide, programme builder' },
  { name: 'v1.4.0', description: 'WhatsApp and marketing: campaigns, broadcasts, newsletter' },
  { name: 'v1.5.0', description: 'Loyalty and insights: loyalty and wallet, reports, analytics, site search' },
];

// Epics: [id, version, name, goal, use cases, components]
export const EPICS = [
  ['E1', 'v1.0.0', 'Foundations', 'Workspaces, CI/CD, local and staging environments and the module rules are in place, so every later epic can ship to staging.', [], ['infra', 'platform']],
  ['E2', 'v1.0.0', 'Database and seed', 'The MVP schema exists as migrations and the prototype data loads with one command.', [], ['platform']],
  ['E3', 'v1.0.0', 'Platform services', 'Config, errors, events and jobs, idempotency, rate limiting, logging, health and sessions work the same way for every portal.', [], ['platform']],
  ['E4', 'v1.0.0', 'Programme catalogue on the website', 'Visitors arrive on a real site — shell, home page and destinations — and can browse, filter and read programmes with live departures and ratings, in English and Arabic.', ['W14', 'W01', 'W15', 'W02', 'W03', 'W05', 'W07'], ['website', 'catalog', 'availability', 'promotions', 'cms']],
  ['E5', 'v1.0.0', 'Pricing and quotes', 'Every price shown or charged comes from one pricing module that matches the prototype rules.', ['W04', 'B06'], ['website', 'pricing', 'promotions']],
  ['E6', 'v1.0.0', 'Booking and deposit payment', 'A visitor can book a departure and pay the deposit or full amount through Paymob, without overselling seats.', ['B01', 'B02', 'B03', 'B04', 'B05', 'B07', 'B15'], ['website', 'booking', 'availability', 'payments', 'webhooks']],
  ['E7', 'v1.0.0', 'Client sign-in and trips', 'Customers sign in with the email and password they set when booking, and see their trips and invoices.', ['B09', 'B10', 'B12', 'B16'], ['client-dashboard', 'customers', 'invoicing']],
  ['E8', 'v1.0.0', 'Balance, cancellation and holds', 'Balances are reminded and paid, cancellations follow the saved policy, and unpaid holds release their seats.', ['B11', 'B13', 'J01', 'J02', 'J03', 'J05'], ['client-dashboard', 'booking', 'payments', 'availability']],
  ['E9', 'v1.0.0', 'Email notifications', 'Every booking event sends the right email in the customer\'s language, with retries.', ['B14'], ['notifications']],
  ['E10', 'v1.0.0', 'Admin sign-in, staff and roles', 'Staff sign in with 2FA and see only what their role allows; every change is audited.', ['S01', 'S20', 'S23'], ['admin-dashboard', 'iam', 'audit']],
  ['E11', 'v1.0.0', 'Admin programme management', 'Planners build, price, schedule and publish programmes, with revisions and a publish checklist.', ['S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S10', 'J04'], ['admin-dashboard', 'catalog', 'availability', 'pricing']],
  ['E12', 'v1.0.0', 'Admin bookings, customers and money', 'Staff run bookings, customers, payments, refunds, invoices and vouchers from the admin.', ['S11', 'S12', 'S13', 'S14', 'S15', 'S16', 'S17', 'S18', 'S19', 'J06'], ['admin-dashboard', 'booking', 'payments', 'invoicing', 'customers', 'promotions']],
  ['E13', 'v1.0.0', 'Website content and settings', 'Content pages and company settings are edited in the admin and shown on the website without a deploy.', ['W06', 'W08', 'S21', 'S22'], ['website', 'admin-dashboard', 'cms', 'settings']],
  ['E14', 'v1.0.0', 'Launch readiness', 'Security, load, backups, monitoring, legal pages and the live payment account are ready, and production is deployed.', [], ['infra', 'platform']],
  ['E15', 'v1.1.0', 'Trips and documents', 'Customers follow their trips, upload documents and request changes.', ['A01', 'A02', 'A03', 'A04'], ['client-dashboard']],
  ['E16', 'v1.1.0', 'Trip builder', 'Customers build a custom trip with a live price.', ['A05'], ['client-dashboard', 'pricing']],
  ['E17', 'v1.1.0', 'Messages and notifications', 'Customers and staff talk in one inbox with live chat.', ['A10', 'A11', 'W11', 'G05'], ['client-dashboard', 'website', 'admin-dashboard', 'messaging']],
  ['E18', 'v1.1.0', 'Profile and privacy', 'Customers manage profile, consent, devices and their personal data.', ['A12', 'A13', 'A14'], ['client-dashboard', 'customers']],
  ['E19', 'v1.1.0', 'Reviews', 'Travellers review completed trips and staff moderate them.', ['A06', 'G04', 'J07'], ['client-dashboard', 'admin-dashboard', 'reviews']],
  ['E20', 'v1.2.0', 'Partner application and approval', 'Agents apply with KYC documents and staff approve them.', ['P01', 'P02', 'P03', 'P04', 'G11'], ['agent-dashboard', 'admin-dashboard', 'agents']],
  ['E21', 'v1.2.0', 'Links, coupons and attribution', 'Agents share links and coupons, and bookings are attributed to them.', ['P05', 'P06', 'P07', 'B08', 'G12'], ['agent-dashboard', 'website', 'agents']],
  ['E22', 'v1.2.0', 'Commissions and payouts', 'Commissions are earned, adjusted and paid in batches.', ['P08', 'G13', 'G14', 'J08'], ['agent-dashboard', 'admin-dashboard', 'agents']],
  ['E23', 'v1.2.0', 'Fraud and notices', 'Self-referrals are caught and agents receive notices and support.', ['P09', 'P10', 'P11', 'G15', 'G16'], ['agent-dashboard', 'admin-dashboard', 'agents']],
  ['E24', 'v1.3.0', 'AI trip planner', 'Visitors plan a trip in chat and get a plan priced by the API.', ['W10', 'G06'], ['website', 'admin-dashboard', 'ai']],
  ['E25', 'v1.3.0', 'City guide', 'Visitors explore cities with our places and AI suggestions.', ['W09'], ['website', 'ai', 'catalog']],
  ['E26', 'v1.3.0', 'AI programme builder', 'Planners draft programmes with AI.', ['S09'], ['admin-dashboard', 'ai']],
  ['E27', 'v1.4.0', 'WhatsApp channel and campaigns', 'Templates, campaigns, opt-outs and delivery status through WhatsApp Cloud API.', ['G08'], ['admin-dashboard', 'whatsapp', 'webhooks']],
  ['E28', 'v1.4.0', 'Broadcasts and newsletter', 'Staff send broadcasts and visitors subscribe to the newsletter.', ['G07', 'W13', 'J10'], ['admin-dashboard', 'website', 'marketing']],
  ['E29', 'v1.5.0', 'Loyalty and wallet', 'Customers earn and spend points and wallet credit.', ['A07', 'A08', 'A09', 'G09'], ['client-dashboard', 'admin-dashboard', 'loyalty']],
  ['E30', 'v1.5.0', 'Reports, expenses and exchange rates', 'Owners see sales and profit, record expenses, and rates refresh daily.', ['G01', 'G02', 'G03', 'J09'], ['admin-dashboard', 'reporting', 'pricing']],
  ['E31', 'v1.5.0', 'Visitor and campaign analytics', 'Marketing sees visits, funnels and campaign results.', ['G10'], ['admin-dashboard', 'analytics', 'marketing']],
  ['E32', 'v1.5.0', 'Site search', 'Visitors search programmes, places and content.', ['W12'], ['website', 'catalog', 'cms']],
];

// Stories: "so that" benefit, domain modules (components), sub-task layers, acceptance criteria.
// Every use case is a story. A v1.0.0 story carries its sub-task layers; a later version's
// story has none until that version is refined (docs/SDLC.md §3), so its `layers` stays empty.
// Layers: d domain rule + unit tests, m module command/query, p portal endpoint, f frontend,
//         j job handler, t automated test, q QA on staging.
export const STORIES = {
  W14: { so: 'I see what TourPass offers the moment I arrive', modules: ['catalog', 'promotions', 'cms'], layers: 'mpftq', ac: [
    'Given the home page, then its eleven sections render in the order settings give (design/site-layout.js), and a section hidden in settings does not render.',
    'Given any page, then it carries the header (menu, language, currency, sign in, Book now) and the footer, with no horizontal scroll at 390px and a visible focus ring on every control.',
    'Given a page switched off in settings, then it disappears from the menu and the footer and its URL returns the not-found page.',
    'Given an active deal, then the bar above the menu shows it with a live countdown, and it goes when the deal ends.',
    'Given the featured, places and stats sections, then they show real programmes, cities and counts from the database, never fixtures.'] },
  W15: { so: 'I can start from a place instead of a programme', modules: ['catalog'], layers: 'mpftq', ac: [
    'Given the destinations page, then every city shows with its photo, its name in the chosen language and the number of programmes in it.',
    'Given a city, when I pick it, then the programmes list opens filtered to that city with the type filter cleared.',
    'Given a city with no photo, then its placeholder shows and the layout does not shift.'] },
  W01: { so: 'I can find a trip that fits my dates, budget and interests', modules: ['catalog', 'availability', 'pricing'], layers: 'mpftq', ac: [
    'Given published programmes, when I open /programs, then each shows title, cities, length, price from (in my currency), and its rating or a "New" badge.',
    'Given I choose filters (type, city, price, rating, length, level, style, kids, language, pickup, dates), when the list reloads, then only matching programmes show and the filters are kept in the URL.',
    'Given no programme matches, then an empty state offers to clear the filters.',
    'Given draft, scheduled or archived programmes, then they never appear.'] },
  W02: { so: 'I can decide whether to book', modules: ['catalog', 'availability', 'pricing', 'reviews'], layers: 'mpftq', ac: [
    'Given a published programme, when I open /programs/<slug>, then I see price, deal and deposit, highlights, included and not included, the day-by-day timeline, the guide, before-you-book information, gallery and rating.',
    'Given the page is shared, then title, description and share image come from the programme SEO fields.',
    'Given the page in Arabic, then it is right-to-left with no horizontal scroll at 390px.',
    'Given an unknown or unpublished slug, then a 404 page shows.'] },
  W03: { so: 'I can pick a date that still has room', modules: ['availability'], layers: 'dmpftq', ac: [
    'Given the schedule mode (dates, weekly, daily or on request), then the next open departures show with seats left, after cut-off, blackout and paused rules.',
    'Given a guaranteed departure, then it carries a "Guaranteed" badge.',
    'Given a full departure, then it shows "Full" and a "Join the waitlist" button instead of "Book".',
    'Given a departure past its cut-off, then it is not offered.'] },
  W04: { so: 'I know the total before I book', modules: ['pricing', 'promotions'], layers: 'dmpftq', ac: [
    'Given a date and travellers (adults, children, infants, single rooms), when a quote is requested, then the API returns list price, discounts, total, deposit and balance due date; the browser never computes a price.',
    'Given season, group-tier, child, single-room or vehicle rules, then the quote matches the prototype for every case in test/golden/prototype-quotes.json.',
    'Given an active deal, then its discount and end time show.',
    'Given a currency other than USD, then amounts use the stored exchange rate and state the currency charged.'] },
  W05: { so: 'I can trust the programme', modules: ['reviews'], layers: 'mpftq', ac: [
    'Given visible reviews, then the programme shows the average rating and the number of reviews.',
    'Given no reviews, then a "New" badge shows instead of a rating.',
    'Given a review hidden by staff, then it never shows.',
    'Given featured reviews, then they show first.'] },
  W06: { so: 'I understand the company and its policies', modules: ['cms'], layers: 'mpftq', ac: [
    'Given published pages (about, FAQ, guides, journal, careers, legal), then each opens at its URL in English and Arabic.',
    'Given staff publish a text change in the admin, then the website shows it without a deploy.',
    'Given launch, then privacy, terms, cancellation policy and cookie pages exist.'] },
  W07: { so: 'I read and pay in what I understand', modules: ['settings', 'pricing'], layers: 'pftq', ac: [
    'Given the language switch, when I pick Arabic, then every page is in Arabic, right-to-left, under /ar.',
    'Given only one currency is enabled in settings (USD at launch, DECISIONS.md D26), then no currency switch is shown and every price reads in USD.',
    'Given a second currency is enabled in settings, then the switch appears and every price uses the chosen currency at the stored rate, with no code change and no deploy.',
    'Given I come back later, then my language and currency are remembered.'] },
  W08: { so: 'I can ask before booking', modules: ['messaging', 'notifications'], layers: 'mpftq', ac: [
    'Given the contact form, when I send name, email, message and an optional programme, then I see a confirmation and the team receives it.',
    'Given a missing or invalid email, then the form shows a clear error and nothing is sent.',
    'Given many submissions from one address, then rate limiting blocks them.'] },
  B01: { so: 'my seats are reserved and confirmed', modules: ['booking'], layers: 'dmpftq', ac: [
    'Given I complete the four steps and pay, then a booking with a reference such as TP-EG11-3201 is created and confirmed after the payment webhook.',
    'Given I press "Pay" twice, then only one booking is created (Idempotency-Key).',
    'Given the booking is created, then its price and cancellation policy are saved with it and do not change when the programme changes.',
    'Given I leave before paying, then the seats stay held until heldUntil and are then released (UC-J01).'] },
  B02: { so: 'I book a date that works for my group', modules: ['availability', 'booking'], layers: 'dmpftq', ac: [
    'Given the departures, then only open dates with enough seats for my group can be chosen.',
    'Given the minimum and maximum group size, then I cannot continue outside them.',
    'Given children and infants, then their ages are asked and the child price applies.'] },
  B03: { so: 'I add what I need to the trip', modules: ['catalog', 'pricing'], layers: 'mpftq', ac: [
    'Given the programme add-ons, then each shows its unit (per person, group, night or day) and price.',
    'Given default add-ons, then they are preselected, and locked ones cannot be removed.',
    'Given an event-night add-on, then only nights with seats left are offered.',
    'Given I change add-ons, then the total updates from a new quote.'] },
  B04: { so: 'the team has what it needs for the trip', modules: ['booking', 'customers'], layers: 'mpftq', ac: [
    'Given the lead traveller, then name, email and phone are required, and Egyptian mobile formats are accepted.',
    'Given each traveller, then full name and age group are required; passport details are optional at this step.',
    'Given an email or phone that matches an existing customer, then the booking is attached to that customer and no duplicate is created.'] },
  B05: { so: 'my booking is confirmed', modules: ['payments', 'invoicing'], layers: 'dmpftq', ac: [
    'Given the summary, when I choose the deposit (programme default 20 percent) or the full amount, then I am sent to Paymob for that amount.',
    'Given Paymob reports success through a signed webhook, then the booking is confirmed and an invoice is issued.',
    'Given the payment fails or is cancelled, then I return to the booking with a clear message and can retry.',
    'Given a repeated webhook, then it is ignored (providerEventId).'] },
  B06: { so: 'I get my discount', modules: ['promotions', 'pricing'], layers: 'dmpftq', ac: [
    'Given a valid voucher code, when I apply it, then the quote shows the discount and the new total.',
    'Given an expired, used-up, inactive or out-of-scope code, then a clear error explains why.',
    'Given the booking is cancelled, then the voucher use is released.'] },
  B07: { so: 'I get a seat if one frees up', modules: ['availability'], layers: 'dmpftq', ac: [
    'Given a full departure, when I leave name, email, phone and number of travellers, then I join its waitlist.',
    'Given seats free up, then the first entries that fit are offered them by email (UC-J03).',
    'Given I am already waiting for that date, then I am not added twice.'] },
  B09: { so: 'I reach my trips whenever I want', modules: ['customers'], layers: 'dmpftq', ac: [
    'Given the email and password I set when I booked, when I sign in, then I am returned to the page I wanted.',
    'Given a wrong password, then the error is the same as for an unknown address, and takes the same time to answer.',
    'Given five wrong attempts, then further attempts are rate-limited per address and per IP.',
    'Given I sign in, then the session is a row in the database and can be revoked.'] },
  B10: { so: 'I see my booking without searching for it', modules: ['booking', 'customers'], layers: 'mpftq', ac: [
    'Given the confirmation email, when I open its link, then I reach that trip, signing in first if I am not already.',
    'Given the trip page, then it shows dates, travellers, add-ons, amount paid, amount owed and the due date.',
    'Given another customer\'s reference, then access is refused.'] },
  B15: { so: 'I can come back to my booking later', modules: ['customers'], layers: 'dmpftq', ac: [
    'Given I have confirmed a trip, when I am asked for an email, a password and a WhatsApp number, then the account is created and I am signed in.',
    'Given a password under eight characters, then it is refused before anything is saved.',
    'Given an email that already has an account, then I am asked to sign in instead, and the booking is kept.',
    'Given the WhatsApp consent box, then it starts unticked and records when and where it was given (Law 151 of 2020).'] },
  B16: { so: 'a forgotten password does not lock me out', modules: ['customers', 'notifications'], layers: 'dmpftq', ac: [
    'Given my email, when I ask to reset, then a 6-digit code valid for 15 minutes is sent to it, and only its hash is stored.',
    'Given an unknown address, then the reply is the same as for a known one, and requests are rate-limited.',
    'Given a valid code and a new password, then it is changed and every existing session is revoked.',
    'Given an expired or used code, then I see a clear error and can ask again.'] },
  B11: { so: 'my trip is fully paid before the due date', modules: ['payments', 'booking'], layers: 'dmpftq', ac: [
    'Given an amount is owed, when I choose "Pay the balance", then I pay exactly that amount through Paymob.',
    'Given the webhook confirms, then the booking shows paid in full and a receipt and final invoice are sent.',
    'Given nothing is owed, then the pay button is hidden.'] },
  B12: { so: 'I have proof of payment', modules: ['invoicing'], layers: 'mpftq', ac: [
    'Given a succeeded payment, then an invoice with a yearly sequence number exists for it.',
    'Given my invoice list, when I open one, then I can view and download it as a PDF in my language.',
    'Given a refund, then a credit note appears next to the original invoice.'] },
  B13: { so: 'I get the refund the policy allows', modules: ['booking', 'payments'], layers: 'dmpftq', ac: [
    'Given a confirmed booking, when I start to cancel, then I see the refund from the policy saved at booking time before I confirm.',
    'Given I confirm, then the booking is cancelled, the seats are released and the refund is sent to Paymob.',
    'Given no refund is due, then the reason is shown and saved.',
    'Given the trip has started, then self-service cancellation is not offered.'] },
  B14: { so: 'I always know what happens next', modules: ['notifications'], layers: 'mtq', ac: [
    'Given a confirmed booking, then I receive a confirmation email with the invoice and a link to the trip, in my language.',
    'Given a balance is due soon or today, then I receive each kind of reminder once, never more.',
    'Given an email bounces, then it is recorded and staff can see it on the customer.'] },
  S01: { so: 'only staff reach the admin', modules: ['iam', 'audit'], layers: 'dmpftq', ac: [
    'Given a correct email and password, then a 6-digit authenticator code is required before access.',
    'Given 5 wrong passwords, then the account locks and the owner is alerted.',
    'Given I am signed in, then the menu shows only the sections my role can see.',
    'Given every sign-in, then it is recorded in the audit log.'] },
  S02: { so: 'the website shows accurate programmes', modules: ['catalog'], layers: 'dmpftq', ac: [
    'Given the new-programme wizard, when I fill the basics, then a draft is created that the website does not show.',
    'Given two staff edit the same programme, when the second saves, then they get a version conflict and can reload; nothing is overwritten.',
    'Given every save, then the change is recorded in the audit log.'] },
  S03: { so: 'travellers see the full plan', modules: ['catalog', 'media'], layers: 'mpftq', ac: [
    'Given the day-by-day tab, then each day has title, text, optional place, start time, length, why it is worth it and things to do, in English and Arabic.',
    'Given photos, when I upload them, then they are resized, get alt text and can be reordered.',
    'Given the policies tab, then meeting point, pickups per city, guide, languages, level, what to bring, FAQ and cancellation can be edited.'] },
  S04: { so: 'travellers can book the right dates', modules: ['availability'], layers: 'dmpftq', ac: [
    'Given the schedule mode (dates, weekly, daily or on request), then departures follow it with seats, cut-off, season window and blackout dates.',
    'Given a departure, then I can change its seats, price, status (open, guaranteed, closed) and guide.',
    'Given seats are reduced below those sold, then the change is refused.',
    'Given a departure waitlist, then I see it in order and can remove entries.'] },
  S05: { so: 'prices are right in every season', modules: ['pricing', 'promotions'], layers: 'dmpftq', ac: [
    'Given child, single-room, season, group-tier and vehicle rules, then I can edit each and a quote preview shows the effect before saving.',
    'Given a deal, then I can set its percentage, end time, rolling countdown and seat limit.',
    'Given deposit percentage and balance days on the programme, then they override the company defaults.'] },
  S06: { so: 'changes go live when they are ready', modules: ['catalog'], layers: 'dmpftq', ac: [
    'Given the ready-to-publish checklist is incomplete, then publishing is blocked and the missing items are listed.',
    'Given I publish now, then the website shows the new version within a minute (page revalidation).',
    'Given I schedule a time, then a job publishes it at that time (UC-J04).',
    'Given every publish, then a full revision is saved.'] },
  S07: { so: 'nothing incomplete goes live', modules: ['catalog'], layers: 'mpftq', ac: [
    'Given a programme, then the checklist shows price, days, photos, English and Arabic as done or missing, each linked to the tab that fixes it.',
    'Given every item is done, then the Publish button is enabled.'] },
  S08: { so: 'a mistake can be undone', modules: ['catalog', 'audit'], layers: 'mpftq', ac: [
    'Given the history tab, then I see every published revision with who published it and when.',
    'Given I restore a revision, then it becomes the current draft and the restore is audited; publishing is a separate step.'] },
  S10: { so: 'programmes can use them', modules: ['catalog'], layers: 'mpftq', ac: [
    'Given cities and places, then I can add and edit them with English and Arabic text and map coordinates.',
    'Given guides, then I can set languages, base city, status and weekly availability.',
    'Given add-ons, then I can set kind, unit, price, cost, cities and event nights with seats.'] },
  S11: { so: 'staff find any booking fast', modules: ['booking'], layers: 'mpftq', ac: [
    'Given the bookings list, then I can filter by status, payment, programme, date, channel and agent, and page through results.',
    'Given my role may export, then I can download the filtered list as CSV; otherwise the button is hidden and the API refuses.',
    'Given my role may not see contact details, then emails and phones are masked.'] },
  S12: { so: 'offline sales follow the same rules as the website', modules: ['booking', 'payments', 'customers'], layers: 'mpftq', ac: [
    'Given a programme, date and travellers, then the quote uses the same pricing rules as the website.',
    'Given the customer details, then an existing customer is reused or a new one is created.',
    'Given card payment, then a payment link is emailed; given cash or a transfer, then Finance records it (UC-S16).',
    'Given the booking, then its channel is "admin" and the staff member is recorded.'] },
  S13: { so: 'plans can change without errors', modules: ['booking', 'availability'], layers: 'dmpftq', ac: [
    'Given a new date with enough seats, when I change it, then seats move from the old departure to the new one in one transaction.',
    'Given the price differs on the new date, then the difference is shown and the amount owed is updated.',
    'Given a guide, then I can assign them to the departure and the change is audited.'] },
  S14: { so: 'cancellations follow the policy', modules: ['booking', 'payments', 'agents'], layers: 'dmpftq', ac: [
    'Given a booking, when a manager cancels, then the refund comes from the policy saved at booking time and is shown before confirming.',
    'Given a refund is due, then it is sent through UC-S15.',
    'Given the cancellation, then seats are released, the waitlist is offered (UC-J03) and any agent commission is reversed.'] },
  S15: { so: 'money goes back correctly', modules: ['payments', 'invoicing'], layers: 'dmpftq', ac: [
    'Given a succeeded payment, when Finance or a manager refunds part or all of it, then Paymob is asked to refund and the result arrives by webhook.',
    'Given the refund succeeds, then a refund payment and a credit note are recorded.',
    'Given my role lacks Full access to payments, then the API returns 403.'] },
  S16: { so: 'cash and transfers count', modules: ['payments'], layers: 'mpftq', ac: [
    'Given a booking with money owed, when Finance records cash or a transfer with its reference, then the paid amount updates.',
    'Given the full amount is now paid, then the booking shows paid in full and an invoice is issued.',
    'Given every manual payment, then the staff member is recorded.'] },
  S17: { so: 'accounting is complete', modules: ['invoicing'], layers: 'mpftq', ac: [
    'Given a payment or refund, then an invoice or credit note is issued automatically with VAT and a yearly sequence number.',
    'Given a correction, then Finance issues a credit note against the invoice; invoices are never edited.',
    'Given an invoice, then its PDF can be regenerated in English or Arabic.'] },
  S18: { so: 'staff see each customer in one place', modules: ['customers'], layers: 'mpftq', ac: [
    'Given the customer view, then bookings, payments, documents, consent and notes show together.',
    'Given duplicates, then a manager can merge two customers and the bookings move to one.',
    'Given abuse, then a manager can block a customer, who can then neither sign in nor book.'] },
  S19: { so: 'offers run as planned', modules: ['promotions'], layers: 'mpftq', ac: [
    'Given a voucher, then I can set code, percent or fixed value, scope, expiry and usage limit.',
    'Given usage, then I see how often each voucher was used and the discount given.',
    'Given an active deal, then I can end it early.'] },
  S20: { so: 'each person has the right access', modules: ['iam'], layers: 'dmpftq', ac: [
    'Given the nine roles from the prototype, then each section has Hidden, View, Edit or Full access as in the permission matrix (USE-CASES.md).',
    'Given an invite, then the new staff member sets a password and 2FA before first access.',
    'Given a staff member leaves, then the owner disables them and all their sessions end.'] },
  S21: { so: 'the business runs on correct values', modules: ['settings', 'pricing'], layers: 'mpftq', ac: [
    'Given settings, then the owner can edit company details, enabled currencies and their exchange rates, deposit percentage, balance days and payment methods. There is no resident or domestic price (DECISIONS.md D9, D26).',
    'Given two people edit settings, then the second gets a version conflict.',
    'Given payment or AI keys, then they are never shown or stored in settings.'] },
  S22: { so: 'the website stays current without a developer', modules: ['cms'], layers: 'mpftq', ac: [
    'Given the home layout, then I can reorder and hide its sections.',
    'Given website, booking and payment texts, then I can edit them in English and Arabic and reset them to the default.',
    'Given journal posts and pages, then I can draft, preview and publish them.'] },
  S23: { so: 'every change can be traced', modules: ['audit'], layers: 'mpftq', ac: [
    'Given the audit log, then I can filter by staff member, action, entity and date.',
    'Given an entry, then it shows who, when, from which IP, and before and after values with sensitive fields masked.'] },
  J01: { so: 'seats are not blocked forever', modules: ['booking', 'availability', 'payments'], layers: 'dmjtq', ac: [
    'Given a held booking past heldUntil, when the job runs every 5 minutes, then Paymob is checked first.',
    'Given Paymob shows it paid, then the booking is confirmed instead (missed webhook).',
    'Given it is unpaid, then the booking is cancelled, the seats are released and the traveller is emailed.'] },
  J02: { so: 'balances are paid on time', modules: ['booking', 'notifications'], layers: 'dmjtq', ac: [
    'Given money is owed, when today is 3 days before the due date or the due date, then a "soon" or "due" reminder is sent.',
    'Given the job runs again, then the same reminder is never sent twice (unique booking and kind).',
    'Given the booking is cancelled or fully paid, then no reminder is sent.'] },
  J03: { so: 'freed seats are filled', modules: ['availability', 'notifications'], layers: 'dmjtq', ac: [
    'Given seats free up on a departure, then the oldest waitlist entries that fit are offered them by email with a booking link.',
    'Given an offer is not used within 24 hours, then it expires and the next person is offered.'] },
  J04: { so: 'launches happen on time', modules: ['catalog'], layers: 'mjtq', ac: [
    'Given a programme scheduled for a time, when that time passes, then it is published and the website pages are refreshed.',
    'Given the checklist is no longer complete, then publishing stops and the planner is told.'] },
  J05: { so: 'no payment is lost', modules: ['payments'], layers: 'mjtq', ac: [
    'Given yesterday\'s payments, then the job compares them with Paymob records.',
    'Given a difference, then the payment is corrected or flagged for Finance.'] },
  J06: { so: 'reviews and reports use the right status', modules: ['booking'], layers: 'dmjtq', ac: [
    'Given a confirmed booking whose end date has passed, then it becomes completed.',
    'Given a completed booking, then it can no longer be cancelled.'] },

  // ---- v1.1.0 client dashboard --------------------------------------------
  A01: { so: 'I always know where my trip stands', modules: ['booking'], layers: '', ac: [
    'Given my trips, then upcoming, current and past trips are separated, each showing dates, programme, travellers and what is still owed.',
    'Given a trip, then its stage comes from the booking status and dates, never from the browser.',
    'Given a trip that needs something from me, then the next action shows first with its deadline.',
    'Given a cancelled trip, then it shows its refund and cannot be acted on.'] },
  A02: { so: 'I can see where each day takes me', modules: ['booking', 'catalog'], layers: '', ac: [
    'Given a trip with a route, then the map shows its cities and legs in order with the day numbers.',
    'Given a day, when I open it, then its stops, start time and length show.',
    'Given the map in Arabic, then the labels and the day list are right-to-left.',
    'Given a programme with no route, then the day list shows without a map.'] },
  A03: { so: 'the team has my passport before the deadline', modules: ['media', 'customers'], layers: '', ac: [
    'Given a required document, when I upload it, then it goes straight to storage with a presigned URL and shows its status.',
    'Given an uploaded file, then it is scanned before anyone can open it, and only a short-lived signed link opens it.',
    'Given a file that is too large or of the wrong type, then it is refused with a clear reason.',
    'Given the retention period has passed, then the file is deleted automatically (DECISIONS.md D21).'] },
  A04: { so: 'I can ask for a new date or another traveller without calling', modules: ['booking', 'messaging'], layers: '', ac: [
    'Given my trip, when I request a change, then it is recorded as a request the team sees; the booking does not change by itself.',
    'Given staff apply the change, then seats, price difference and amount owed follow the normal booking rules (UC-S13).',
    'Given a trip that has already started, then the form explains that the change must go to the team.'] },
  A05: { so: 'I get a trip shaped to my dates and interests with a real price', modules: ['pricing', 'catalog', 'booking'], layers: '', ac: [
    'Given cities, nights, travellers and add-ons, when I change any of them, then the price comes from the pricing module and never from the browser.',
    'Given a draft, then I can come back to it later and staff can see it.',
    'Given I submit it, then staff confirm it can run before it becomes a booking.',
    'Given a combination that cannot run, then the reason shows before I submit.'] },
  A06: { so: 'other travellers know what the trip was like', modules: ['reviews'], layers: '', ac: [
    'Given a completed booking, then I can write one review with a rating from 1 to 5 and text.',
    'Given a booking that is not completed, or one I already reviewed, then the form is not offered.',
    'Given I submit a review, then it waits for moderation before it shows.'] },
  A10: { so: 'I can ask about my trip in one place', modules: ['messaging'], layers: '', ac: [
    'Given my trip, when I send a message, then it joins one thread that the team sees in the inbox.',
    'Given a reply, then I am notified and read it in the same thread.',
    'Given an attachment, then it follows the same upload and scanning rules as travel documents.'] },
  A11: { so: 'I do not miss anything about my trip', modules: ['notifications'], layers: '', ac: [
    'Given notifications, then unread ones are marked and open the trip, payment or message they refer to.',
    'Given anything involving money, then an email is sent as well, never only an in-app notification.',
    'Given I read one, then its state is kept per customer across devices.'] },
  A12: { so: 'my details and my choices are mine to change', modules: ['customers'], layers: '', ac: [
    'Given my profile, then I can edit name, language, phone and address.',
    'Given marketing consent, when I change it, then the choice is stored with its time and source and honoured on the next send.',
    'Given an email change, then it is confirmed by a link before it replaces the old address.'] },
  A13: { so: 'I control the personal data TourPass holds about me', modules: ['customers'], layers: '', ac: [
    'Given a download request, then I receive every piece of personal data held about me in a machine-readable file.',
    'Given a deletion request, then personal data is deleted, business records are kept anonymised, and my uploaded documents go with it (Egypt PDPL No. 151 of 2020).',
    'Given an open booking, then the request explains what must be kept and for how long.'] },
  A14: { so: 'a lost phone cannot stay signed in', modules: ['customers', 'iam'], layers: '', ac: [
    'Given my sessions, then each shows its device, place and last use.',
    'Given I end one session or all the others, then they stop working immediately.',
    'Given a session is ended, then it is recorded in the sign-in log.'] },
  W11: { so: 'I can ask a question before I book', modules: ['messaging'], layers: '', ac: [
    'Given the website, when I open the chat, then I can write without signing in and read the reply in the same window.',
    'Given I sign in or book later, then the conversation is attached to my customer record.',
    'Given no staff member is available, then the chat says when to expect a reply and takes an email address.',
    'Given more than one API instance, then a reply reaches the right browser through the shared channel.'] },
  G04: { so: 'what shows on the website can be trusted', modules: ['reviews'], layers: '', ac: [
    'Given a new review, then staff can publish, hide, feature or reply to it.',
    'Given a hidden review, then it never shows anywhere, including in the average rating.',
    'Given a reply, then it shows under the review in the company name.'] },
  G05: { so: 'no customer or agent question is lost', modules: ['messaging'], layers: '', ac: [
    'Given the inbox, then threads from the website chat, the client dashboard and agents appear together with their status.',
    'Given a thread, then staff can assign it, reply and close it, and every action is audited.',
    'Given a role that may not see contact details, then they are masked in the thread.'] },
  J07: { so: 'completed trips turn into ratings', modules: ['reviews', 'notifications'], layers: '', ac: [
    'Given a booking marked completed, then one review request is emailed with a direct link.',
    'Given a review already exists, or the booking was cancelled, then nothing is sent.'] },

  // ---- v1.2.0 agent dashboard ---------------------------------------------
  P01: { so: 'I can sell TourPass trips to my clients', modules: ['agents'], layers: '', ac: [
    'Given the application form, then business details, country, languages, programmes of interest and payout preference are collected, with the terms accepted.',
    'Given applications are closed in settings, then the form says so and nothing is submitted.',
    'Given I submit, then I receive a confirmation and the application appears for staff review.'] },
  P02: { so: 'TourPass can verify who I am', modules: ['agents', 'media'], layers: '', ac: [
    'Given the required documents, then each uploads straight to storage, is scanned before it can be opened, and shows its review state.',
    'Given an identity document, then only the last four digits of the number are stored, never the number itself (DECISIONS.md D9).',
    'Given the retention period, then the documents are deleted automatically (DECISIONS.md D21).'] },
  P03: { so: 'I know where my application stands', modules: ['agents'], layers: '', ac: [
    'Given my application, then its stage, anything missing and the decision show with their dates.',
    'Given a rejection, then the reason shows and I am told whether I may apply again.'] },
  P04: { so: 'only I reach my account and my earnings', modules: ['agents', 'iam'], layers: '', ac: [
    'Given a correct email and password, then an authenticator code is required before access.',
    'Given five wrong attempts, then the account locks and the agents manager is alerted.',
    'Given my session, then its cookie stays on the agent host and is never shared with the customer session.'] },
  P05: { so: 'the bookings I bring are attributed to me', modules: ['agents'], layers: '', ac: [
    'Given a programme or a campaign, then I create a link carrying my code and can copy it or take it as a QR code.',
    'Given a click on my link, then it is recorded with its source and campaign and attributed for the window in settings (prototype default 30 days, last link wins).',
    'Given the same visitor clicks twice inside the deduplication window, then it counts once.'] },
  P06: { so: 'my clients get a code they can type', modules: ['agents', 'promotions'], layers: '', ac: [
    'Given a coupon, then I set its code, discount, limit and expiry within what the agents programme allows.',
    'Given a coupon that is off, expired or over its limit, then checkout refuses it with a clear reason.',
    'Given a booking made with my coupon, then it is attributed to me as a link click would be.'] },
  P07: { so: 'I can see what my work produced', modules: ['agents', 'analytics'], layers: '', ac: [
    'Given a date range, then clicks, bookings, conversion and earnings show as a chart and a table.',
    'Given a booking, then its state and the commission on it show.',
    'Given the dashboard in Arabic, then the charts and tables read right-to-left.'] },
  B08: { so: 'I get my agent price and they get credit for the booking', modules: ['agents', 'pricing', 'booking'], layers: '', ac: [
    'Given I arrive through an agent link, then the discount is applied by the pricing module and shown in the quote.',
    'Given a coupon typed at checkout, then the same rules apply as for a link.',
    'Given the booking is created, then the agent, source, campaign and commission terms are saved on it.',
    'Given the attribution window has passed, then no agent is attached.'] },
  G11: { so: 'only real partners are approved', modules: ['agents'], layers: '', ac: [
    'Given an application, then staff see its details and documents and approve or reject it with a reason.',
    'Given approval, then the agent account, code and commission terms are created and the agent is emailed.',
    'Given any decision, then it is recorded in the application log and in the audit log.'] },
  G12: { so: 'staff can run the partner programme', modules: ['agents'], layers: '', ac: [
    'Given an agent, then staff can change status, commission rate, tier and payout details, and freeze the account.',
    'Given a coupon created by staff, then it follows the same rules as an agent coupon.',
    'Given a frozen agent, then their links stop earning and the reason is recorded.'] },
  P08: { so: 'I receive what I earned', modules: ['agents', 'payments'], layers: '', ac: [
    'Given released commissions above the minimum (prototype default 50 USD), then I request a payout to my saved method.',
    'Given a request below the minimum, or payout details that are not verified, then it is refused with the reason.',
    'Given the request, then its amount, currency and the exchange rate used are frozen on it (DECISIONS.md D26).'] },
  G13: { so: 'a wrong commission can be corrected traceably', modules: ['agents'], layers: '', ac: [
    'Given a commission, then Finance records an adjustment with an amount and a reason.',
    'Given an adjustment, then it is a new row carrying who and when; the original is never edited.',
    'Given an adjusted commission, then the agent sees the change and its reason.'] },
  G14: { so: 'many payouts are paid in one run', modules: ['agents', 'payments'], layers: '', ac: [
    'Given approved payout requests, then Finance groups them into a batch and exports a bank file.',
    'Given a batch marked paid, then each payout shows its payment date and reference and the agent is notified.',
    'Given a failed payout, then it returns to the queue with its reason and the batch records it.'] },
  J08: { so: 'commissions become payable only when it is safe', modules: ['agents'], layers: '', ac: [
    'Given the release rule in settings (default: the trip has ended and the traveller has paid in full, plus any extra hold days), when it is met, then the commission becomes releasable.',
    'Given a cancellation or a refund, then the commission is voided instead.',
    'Given the job runs again, then a commission is never released twice.'] },
  P09: { so: 'I hear about new programmes and rule changes', modules: ['agents'], layers: '', ac: [
    'Given notices for all agents or for my tier, then I see them newest first with their date.',
    'Given a notice published before I was approved, then it is not shown to me.'] },
  P10: { so: 'I can ask about a booking or a payout', modules: ['agents', 'messaging'], layers: '', ac: [
    'Given my account, when I send a message, then it joins the same inbox staff use, marked as an agent thread.',
    'Given a reply, then I am notified and read it in the thread.'] },
  P11: { so: 'my money reaches the right account', modules: ['agents'], layers: '', ac: [
    'Given my profile, then I can edit company details, languages, photo and bio.',
    'Given payout details, then they are stored encrypted and a change asks me to sign in again.',
    'Given a change of payout details, then payouts already created keep the details they were created with.'] },
  G15: { so: 'self-referrals and click floods are not paid', modules: ['agents'], layers: '', ac: [
    'Given the thresholds in settings (prototype: repeat clicks inside 24 hours count once, more than 30 an hour is a flood, a score above 80 freezes the account), then flags are raised automatically.',
    'Given a flag, then staff can clear it, freeze the agent or void the commission, with a reason.',
    'Given an agent booking their own trip, then no commission is earned.'] },
  G16: { so: 'partners hear about changes from us', modules: ['agents'], layers: '', ac: [
    'Given a notice, then staff write it in English and Arabic and choose all agents or one tier.',
    'Given it is sent, then it appears in the agents dashboards and its reach is recorded.'] },

  // ---- v1.3.0 AI -----------------------------------------------------------
  W10: { so: 'I get a trip that fits me without reading every programme', modules: ['ai', 'pricing', 'catalog'], layers: '', ac: [
    'Given what I describe, then the assistant proposes cities, nights and add-ons from our catalogue, and every price in the plan comes from the pricing module.',
    'Given a plan, then I can book it through the normal four steps or send it to the team.',
    'Given the daily budget for a visitor or for the platform is spent, then the chat says so instead of failing (DECISIONS.md D25).',
    'Given the AI provider is unavailable, then the chat entry point is hidden and the rest of the website works.'] },
  G06: { so: 'the team learns what visitors ask for and can follow up', modules: ['ai'], layers: '', ac: [
    'Given AI conversations, then staff with the permission read them with their plans and outcomes.',
    'Given a conversation with contact details, then it can become a booking or a thread in the inbox.',
    'Given the retention period in settings, then conversations are deleted automatically.'] },
  W09: { so: 'I know what a city offers before I choose a trip', modules: ['ai', 'catalog'], layers: '', ac: [
    'Given a city, then our own places show first with their text, hours and photos, in English and Arabic.',
    'Given an AI suggestion, then it is labelled as one and carries its sources.',
    'Given a place, then I can add it to a trip idea that the planner then prices.'] },
  S09: { so: 'a new programme starts from a draft instead of a blank page', modules: ['ai', 'catalog'], layers: '', ac: [
    'Given a brief of cities, days and style, then the assistant drafts title, blurb, highlights and day-by-day text in English and Arabic into a draft programme.',
    'Given the draft, then the assistant never publishes it: the ready-to-publish checklist and a human publish still apply.',
    'Given any AI draft, then it is recorded in the audit log with the staff member who asked for it.'] },

  // ---- v1.4.0 WhatsApp and marketing ---------------------------------------
  G08: { so: 'offers reach customers where they read', modules: ['whatsapp', 'marketing'], layers: '', ac: [
    'Given an approved template, then a campaign is sent to a chosen audience at a scheduled time.',
    'Given sending, then the rate is limited and the queue slows instead of failing; a send that fails every attempt lands in the dead-letter queue.',
    'Given delivery and read receipts, then they arrive by verified webhook and show per message.',
    'Given a customer who opted out, then they are excluded from every send.'] },
  G07: { so: 'news reaches the right customers', modules: ['marketing', 'notifications'], layers: '', ac: [
    'Given an audience (all, a tier, a programme or a date range), then its size shows before sending.',
    'Given a broadcast, then it is sent by email and in-app and its reach and opens are recorded.',
    'Given an opt-out, then it is honoured across every channel.'] },
  W13: { so: 'I hear about new trips and offers', modules: ['marketing'], layers: '', ac: [
    'Given my email address, then I receive a confirmation link and am subscribed only after I open it.',
    'Given any newsletter, then it carries a working unsubscribe link.',
    'Given an address that is already subscribed, then nothing is duplicated.'] },
  J10: { so: 'sends happen at the planned time without anyone watching', modules: ['marketing', 'whatsapp'], layers: '', ac: [
    'Given a scheduled broadcast or campaign, when its time passes, then the job sends it once.',
    'Given the job runs again, then nothing is sent twice.',
    'Given a send fails, then it is retried with backoff and shown to staff after the last attempt.'] },

  // ---- v1.5.0 loyalty and insights -----------------------------------------
  A07: { so: 'I use what I already have before I pay', modules: ['promotions'], layers: '', ac: [
    'Given active deals, then each shows its discount and when it ends.',
    'Given my vouchers, then usable, used and expired ones are separated.',
    'Given a usable voucher, when I book, then it can be applied in one step at checkout.'] },
  A08: { so: 'my balance reduces what I have to pay', modules: ['loyalty', 'payments'], layers: '', ac: [
    'Given a wallet or points balance, when I pay, then I can spend part or all of it and the card is charged the rest.',
    'Given a payment made with points or wallet, then a ledger row records the movement and the invoice shows both parts.',
    'Given a refund on such a booking, then points and wallet are returned as ledger rows, never by editing a balance.'] },
  A09: { so: 'my points turn into something I can use', modules: ['loyalty'], layers: '', ac: [
    'Given enough points, when I redeem a reward, then the points are deducted and the reward issued in one transaction.',
    'Given too few points, then the reward shows what is missing and cannot be redeemed.',
    'Given a reward with a validity window, then its expiry shows and is enforced.'] },
  G09: { so: 'the loyalty programme can be run without a developer', modules: ['loyalty'], layers: '', ac: [
    'Given tiers, then staff set their thresholds and earning rates in both languages.',
    'Given rewards, then staff set their points, validity and whether they are active.',
    'Given a change to a tier, then balances are recalculated from the ledger and never edited in place.'] },
  G01: { so: 'staff see the state of the business in one screen', modules: ['reporting'], layers: '', ac: [
    'Given today, then bookings, money in, occupancy and open tasks show for my role.',
    'Given a figure on this screen, then it comes from the same query as the matching report.',
    'Given a role with limited access, then the sections it may not see do not appear at all.'] },
  G02: { so: 'the owner knows what each programme really earns', modules: ['reporting'], layers: '', ac: [
    'Given a period, then revenue, cost, margin and occupancy show by programme, month and channel.',
    'Given a report, then it reads from precomputed views refreshed by a job and never slows booking.',
    'Given a role that may export, then the report downloads as CSV.'] },
  G03: { so: 'margin includes what the business actually spends', modules: ['reporting'], layers: '', ac: [
    'Given an expense, then its category, amount, date and optional programme are recorded.',
    'Given a recurring expense, then it repeats each period until it is switched off.',
    'Given the reports, then expenses are included in the margin figures.'] },
  J09: { so: 'converted prices follow the market without hand edits', modules: ['pricing', 'settings'], layers: '', ac: [
    'Given the daily job, then rates are fetched from the provider and stored with their time.',
    'Given a move larger than the threshold in settings, then the new rate waits for staff approval before it takes effect.',
    'Given a booking, then the rate frozen on it never changes (DECISIONS.md D10).'] },
  G10: { so: 'marketing spends where the bookings come from', modules: ['analytics', 'marketing'], layers: '', ac: [
    'Given a period, then visits, sources, devices and countries show with the booking funnel and its drop-off.',
    'Given a campaign, then its clicks, bookings and revenue show against its spend.',
    'Given analytics failing, then booking and payment are unaffected.'] },
  W12: { so: 'I find a trip, a place or a page by typing', modules: ['catalog', 'cms'], layers: '', ac: [
    'Given a search term, then matching programmes, places and content pages show grouped by kind.',
    'Given Arabic text, then alef forms, ta marbuta, ya, diacritics, tatweel and the leading article are normalised before matching, so a search typed without hamza still finds the word written with it (DECISIONS.md D20).',
    'Given no match, then suggestions and popular programmes show instead.'] },
};

// Technical tasks: [epic, summary, components, done when]
// A new one goes at the END. The ref build.mjs derives from the position (T1, T2, ...) is
// what docs/backlog/jira-keys.json maps to a real Jira key, so inserting one in the middle
// renumbers every task after it and silently points those keys at the wrong issue.
export const TASKS = [
  ['E1', 'Create the backend and frontend workspaces with shared config', ['infra'], 'pnpm workspaces and Turborepo in backend/ and frontend/; TypeScript strict, ESLint and Prettier from each packages/config; `pnpm dev` starts every app.'],
  ['E1', 'Set up CI for backend, frontend and the API contracts', ['infra'], 'backend-ci, frontend-ci and contract-check run on every pull request and block merging when they fail; the deploy job applies Prisma migrations as its own step before the new containers start, using a schema-owning database user, while the application user has no schema rights (D16).'],
  ['E1', 'Docker Compose for the whole stack', ['infra'], 'One `docker compose up` at the repository root starts Postgres, MinIO, Mailpit, the API, the worker, the website and the three dashboards. Three Dockerfiles in infra/docker (api, website, dashboard), each with a dev stage for compose and a runtime stage that runs as a non-root user; the dashboards are static files behind Caddy with no Node in production. CI builds all five images on every pull request and pushes them to GHCR on main (D33).'],
  ['E1', 'Staging environment with automatic deploy', ['infra'], 'VPS with Caddy, Cloudflare and the five domains; every merge to main deploys to staging, migrations first (D16), then a rolling restart with no sticky sessions, because sessions are rows in Postgres (D13).'],
  ['E1', 'Module boundary rules', ['platform'], 'dependency-cruiser (backend) and ESLint (frontend) fail CI when code imports a module or feature other than through index.ts, or when a portal imports Prisma.'],
  ['E1', 'Git hooks, commit linting and release-please', ['infra'], 'Commits follow Conventional Commits with the issue key; release-please opens release PRs and tags versions.'],
  ['E2', 'Prisma schema for the MVP modules', ['platform'], 'One schema file per MVP module as in docs/diagrams (erd-*), with constraints and indexes; the first migration applies to an empty database.'],
  ['E2', 'Seed script from the prototype data', ['platform', 'catalog'], 'Catalogue, meta and extra merge into one programme table; `pnpm db:seed` loads the counts of the prototype (12 programmes, 73 bookings, 25 customers, 116 add-ons).'],
  ['E2', 'Golden price file from the prototype', ['pricing'], 'test/golden/prototype-quotes.json holds the quotes the prototype computes over a matrix of programmes, dates, traveller mixes (adults, children, infants, single rooms), add-ons and deals, covering season, group-tier, child, single-room, vehicle, deposit and balance rules. No pricing code is written before it exists (D17).'],
  ['E3', 'Config validation, error format and request ids', ['platform'], 'The app refuses to start with missing variables; every error returns the same shape with a stable code; every log line carries a request id.'],
  ['E3', 'Event bus and jobs on pg-boss', ['platform'], 'Events publish inside the same transaction; jobs retry with backoff; a failed job lands in the dead-letter queue.'],
  ['E3', 'Idempotency keys and rate limiting', ['platform'], 'A repeated request with the same key returns the first result; sign-in, OTP, booking and contact are rate-limited.'],
  ['E3', 'Logging, Sentry and the health endpoint', ['platform'], 'JSON logs without secrets; errors reach Sentry; /health reports database, storage and version.'],
  ['E3', 'Session cookies and portal guards', ['platform', 'website', 'client-dashboard', 'admin-dashboard'], 'Customer, agent and staff sessions with httpOnly secure cookies; each portal has its guard; sessions can be revoked.'],
  ['E3', 'OpenAPI contract per portal and generated clients', ['platform'], 'openapi/<portal>.json is generated in CI; frontend api-client builds one client per portal; contract-check fails on drift.'],
  ['E4', 'Catalog and availability domain', ['catalog', 'availability'], 'Programmes, days, cities, places, schedules and departure generation with unit tests matching the prototype.'],
  ['E5', 'Pricing rules as separate strategies', ['pricing'], 'One file per rule behind the PricingRule interface; every golden quote passes.'],
  ['E6', 'Seat locking with a concurrency test', ['availability', 'booking'], 'SELECT ... FOR UPDATE on the departure; an integration test books the last seat twice at once and only one succeeds.'],
  ['E6', 'Paymob gateway behind the PaymentGateway port', ['payments'], 'Paymob implementation and a fake for tests; payment intents, refunds and status checks.'],
  ['E6', 'Paymob webhook endpoint', ['webhooks', 'payments'], 'HMAC is verified, every event is stored in PaymentEvent before it runs, and a repeated event id is ignored.'],
  ['E7', 'Customer sessions and sign-in tokens', ['customers'], 'Tokens stored as hashes with a 15-minute expiry; sessions listed and revocable.'],
  ['E9', 'Email outbox and templates', ['notifications'], 'Outbox with retries; React Email templates in English and Arabic for confirmation, receipt, reminders, sign-in, seat available and hold expired.'],
  ['E10', 'Permission matrix and the nine roles', ['iam'], 'Roles and section levels seeded from the prototype; every admin route declares its permission and the API enforces it.'],
  ['E14', 'Security review', ['platform'], 'OWASP checklist, dependency scan, secrets scan and a review of every webhook and auth path; findings fixed or accepted in writing.'],
  ['E14', 'Load test of the booking flow', ['infra'], 'k6 test of browse, quote, book and pay at the expected peak-season load; p95 targets from INFRASTRUCTURE.md met.'],
  ['E14', 'Backups, restore drill, monitoring and alerts', ['infra'], 'Daily backups with WAL archiving off site, one restore tested, uptime and error alerts reach the team.'],
  ['E14', 'Legal pages and privacy review', ['cms'], 'Privacy, terms, cancellation and cookie pages published; personal data handling checked against Egypt\'s Personal Data Protection Law (No. 151 of 2020).'],
  ['E14', 'Paymob live account and production deploy', ['infra', 'payments'], 'Live Paymob keys in production secrets, a real low-value payment and refund tested, production deployed from a release tag.'],
  ['E5', 'Server-side quote store', ['pricing', 'platform'], 'A quote is stored with an id and a short expiry; booking sends the id, the server re-prices it and compares before charging, and a difference is shown to the customer instead of being charged silently (D31).'],
  ['E6', 'Booking and payment state machines', ['booking', 'payments'], 'Allowed transitions for booking (draft, held, confirmed, completed, cancelled) and payment (initiated, pending, succeeded, failed, refunded) live in one table applied by one function; an illegal transition throws and is unit-tested (D31).'],
  ['E12', 'Invoice submission port and sequence counter', ['invoicing'], 'Invoices are issued through an internal submission port with a no-op adapter, and the yearly sequence number comes from a counter row locked in the same transaction; adding ETA e-invoicing later (D11) is a new adapter, not a rewrite (D31).'],
  ['E1', 'Design tokens from the prototype', ['website', 'client-dashboard', 'agent-dashboard', 'admin-dashboard'], 'The prototype\'s colours, type and spacing become tokens in frontend/packages/ui, used by the website and by the three dashboards: #1C2436 for text, #EBFA9E for the accent, #2A514C for section backgrounds, Figtree with Cairo for Arabic, and clamp() spacing. Counted in design/: 881 uses of the text colour, 227 of the section background, 213 of the accent. No screen is built before the tokens exist, or thirteen pages end up with hand-written colours.'],
  ['E3', 'Serve the API documentation as a page', ['platform'], 'Swagger UI at /api/docs/<portal>, one page per portal, built from the same documents the contract check compares: an endpoint can be read and tried in a browser with no account and nothing installed, which is how most people will ever look at it. Not served in production — the admin document is a map of the whole back office. No new library: swagger-ui-dist already arrives inside @nestjs/swagger (D29).'],
  ['E4', 'Photographs for cities and places', ['media', 'catalog', 'website'], 'Nothing in the product has a photograph: the seed creates no MediaAsset at all, and MediaAsset relates only to a programme, a customer document, an invoice and a post \u2014 not to a city or a place, so neither could hold one even if the rows existed. Every destination tile and every place card therefore renders the placeholder, which is why UC-W15\u0027s first acceptance criterion (\u0022every city shows with its photo\u0022) is not met and UC-W14\u0027s cards are plain. Relate assets to cities and places, put the prototype\u0027s 30 photographs in design/photos/ into object storage, seed the rows with their alt text in both languages, and serve a URL the pages can use.'],
  ['E6', 'Availability and booking disagree about a family\u0027s size', ['availability', 'booking', 'pricing'], 'GET /programmes/:slug/departures counts adults + children when it answers fitsGroup, while CreateBookingCommand takes quote.pax seats \u2014 which is adults + payingChildren, so zero children on a programme with no child rule, and none of the twelve seeded programmes has one (D43). So a date with four free seats tells two adults with two children that it fits, then holds two seats; the coach is counted wrong in the other direction from overselling. D43 left this open with \u0022decide it before TP-5\u0022 and nothing has decided it; TP-76 surfaced it again because seatsHeldBy must give back exactly what was taken. Decide whether an unpriced child takes a seat, then make the two paths agree and cover it with a test that books a family.'],
  ['E3', 'One shape for which field was wrong', ['platform'], 'A validation failure answers details.fields: [{ path, message }], a list; a conflict answers details.field: \u0022email\u0022, a bare string. Every form that handles both is handling our inconsistency, and a form that handles one of them is silently broken on the other. Found while writing the integration suite (TP-431) and asserted as it is rather than as it ought to be, because changing it changes the contract every generated client is built from. Pick one shape, change ProblemDetails and its tests, regenerate the four contracts, and say so in INFRASTRUCTURE.md.'],
  ['E1', 'The website has no test of rendering, and said it had', ['website'], 'frontend/apps/website has never had a single rendering test. Its vitest.config.mts read \u0022Rendering is covered by the Playwright suite, which runs against a real server\u0022 \u2014 there is no Playwright suite: no config, no spec, and the library is in no package.json. That sentence is why nobody looked, and it is why TP-43 verified step two by rendering it from a running build instead. Writing even a renderToStaticMarkup spec is blocked: tsconfig.json sets jsx: \u0022preserve\u0022 for Next, Vite will not parse that, and overriding it through esbuild does nothing now Vitest is on rolldown. The two ways out \u2014 @vitejs/plugin-react, or the browser suite that was claimed \u2014 are both D29 entries nobody has written. Write the decision first, then the harness, then a test of a page that exists.'],
  ['E1', 'release-please cannot open its own pull request', ['infra'], 'Every release-please run builds the release branch and the commit, then stops with \u0022GitHub Actions is not permitted to create or approve pull requests\u0022. Nothing in the code is wrong; the fix is Settings \u2192 Actions \u2192 General \u2192 Allow GitHub Actions to create and approve pull requests, or a PAT. On 2026-12-17 this left the repository half-released: CHANGELOG.md said 1.0.0 and the manifest was bumped, through a release pull request merged by hand, while no v1.0.0 tag and no GitHub release existed and deploy \u2014 which fires on a v* tag \u2014 never ran for production. It was tagged by hand afterwards. A stale release-please--branches--main--components--tourpass branch still sits on the remote with no pull request. Enable the setting or add the token, delete the stale branch, and prove it by letting one release run end to end.'],
  ['E1', 'A deployed environment resolves every public address to localhost', ['platform', 'infra', 'website'], 'PUBLIC_API_URL defaults to http://localhost:4000 and PUBLIC_WEBSITE_URL to http://localhost:3000, neither is named in backend/.env.example, in compose.prod.yml or in either deployment example, and the first is what Paymob is handed as its notification_url (TP-45). So \u0022unset\u0022 is the deployed state, the API starts anyway, Paymob is told to call the machine it is running on, the webhook never arrives and a held booking is confirmed only by a payment event (D31 \u00a72) \u2014 while the customer who has just paid is redirected to a dead page on their own computer. The schema\u0027s own rule about the bucket, thirty lines above, is the one not applied: \u0022a default would be a guess at somebody else\u0027s bucket\u0022. Refuse a localhost address in production, by value and not by presence, so the deploy that copied an example is caught too, and put both variables in every environment file. Writing them out also showed that neither the API nor the worker could have started in a deployed environment at all: PAYMENT_GATEWAY is in no compose file and falls to its fake default, which production already refuses, and the worker\u0027s environment block had drifted four variables behind the API\u0027s. The website\u0027s own apiBase() falls back to localhost the same way, and the boot log names localhost in every environment.'],
  ['E1', 'Turbo strips most of the configuration before the application reads it', ['infra', 'platform'], 'Turbo hands a task only the variables its env list names and strips every other one, and backend/turbo.json listed nine while env.schema.ts knows thirty. Measured on the running dev container: the API process had DATABASE_URL and ALLOWED_ORIGINS and none of STORAGE_*, MAIL_*, SMTP_URL, PUBLIC_*, PAYMENT_GATEWAY, PAYMOB_* or RESEND_*; dev:worker was six names and worse. So a Docker stack served no photographs (/health reported storage \u0022skipped\u0022, the same word it uses for a bucket nobody configured), sent no email at all (the API wrote outbox rows and the dispatcher claimed none of them, so the table filled and Mailpit stayed empty), and fell back to development defaults for every public address. None of it errors anywhere. TP-457 is not this: it fixed what compose declares, and its own criterion 3 \u2014 docker compose config renders the variables \u2014 passes while they still never reach the process. The list was written for TP-85 and never added to, so TP-93, TP-100, TP-45, TP-452, TP-103 and TP-53 each added a variable nobody put in it. This is the same mistake test:int made in CI (TP-319), written down at the time and not carried across to the task that runs the product, which is why the fix has to be a test and not a longer list. The same rule is broken on the frontend by a different mechanism: the three dashboard ports are hard-coded in packages/config/vite/dashboards.ts, so CLIENT_PORT moves a dashboard under Docker and cannot move it on the host, while the website reads PORT and moves either way.'],
  ['E8', 'The hold_expired email has a template and no caller', ['notifications', 'booking'], 'TP-103 built the hold_expired template, its payload type and its test; nothing writes the row. TP-76 releases an unpaid hold every five minutes and publishes BookingCancelled with reason \u0022hold_expired\u0022, and said on its own issue that the email was not built because nothing in the product could send one \u2014 TP-103 landed two days later and nobody joined the two ends. So UC-J01\u0027s criterion that the traveller is told is still open on a Done issue, and a party whose hold lapses loses its seats in silence. A grep of src/modules and src/portals finds the template reached only by templates.spec.ts. Write a handler for event.BookingCancelled that calls notify when the reason is hold_expired and only then \u2014 TP-52 publishes the same event for a cancellation the customer made on screen and deliberately sends no email, because the figure, the reason and the credit note are already in front of them (D59) \u2014 and cover it with an integration test that expires a hold and reads the message out of the outbox.'],
  ['E4', 'Switching language throws away the query string', ['website'], 'LanguageSwitcher points at usePathname(), which gives a path and no search, so every link it draws drops the query string. Read off a live page\u0027s own markup: /book/luxaswan5?offer=<token> renders the other language as /ar/book/luxaswan5, and a visitor who switches loses the waitlist offer the email sent them (TP-78) \u2014 the page then opens on the ordinary form, with their own date reading full. The same is true of every filtered list since TP-39: /programmes?city=luxor&type=package switches to a list of all twelve. It is not two lines. The switch sits in the site header, which every page renders, so useSearchParams() there opts every statically rendered page into client rendering, and the alternative is threading each page\u0027s own searchParams down to it. Decide how the search is carried \u2014 a Suspense boundary around the switch, the search passed down from each page, or a client component that reads it only where it matters \u2014 record it in DECISIONS.md, then fix it and cover it with a rendering test that asserts the other language\u0027s href keeps the search on at least the booking page and a filtered programme list.'],
  ['E10', 'The audit log has never been written to, and two criteria need it', ['audit', 'iam'], 'AuditLog has existed in audit.prisma since TP-88 and nothing has ever written to it: a grep of backend/apps/api/src for auditLog finds only the generated Prisma client. Two stories depend on that writer and neither owns it. UC-S01 criterion 4 is "Given every sign-in, then it is recorded in the audit log" and none of its six sub-tasks mentions the audit at all — domain, module, portal, frontend, automated test and QA were each read in full — while UC-S02 criterion 3 says the same of every save. The writer itself sits in TP-152, the module sub-task of UC-S23, and the rank is UC-S01, then UC-S20, then UC-S23, so the mechanism comes two stories after the first thing that needs it; the Sprint 2 goal states outright that "the audit log records each sign-in". Moving UC-S23 forward is the wrong fix, because its own two criteria are the reading screen — filter by staff member, action, entity and date, and show who, when and from which IP with sensitive fields masked — which needs staff and rows to exist first. This is the inversion TP-46/TP-41, TP-103/TP-53 and TP-371/TP-51 each had, and it takes the same fix: the mechanism becomes its own task ahead of the story that needs it, and the screen stays where it is. Build modules/audit/ owning audit_log — audit-entry.ts, RecordAuditCommand taking the caller\'s transaction, because an audit row for a change that rolled back is a log of something that never happened (D36, one table over), the list of masked keys, audit.interceptor.ts which structure.txt already plans as "Records every admin write automatically", and the audit.view permission, since a section\'s permissions arrive with the module that owns it. actorId stays deliberately not a foreign key so the log survives the actor being deleted, as the schema comment says. Mask on the way in and never on the way out: a password hash, a TOTP secret, a passport or a payout detail must not reach the column at all, because a log that holds a secret has already leaked it to anyone with database access (Law 151 of 2020). Afterwards TP-152 keeps the reader only, and TP-180 gains the one call that records a sign-in, so UC-S01 criterion 4 finally has an owner. Done when the writer has a unit spec, masking is watched failing with a key removed from the list, the interceptor is covered, and an integration test reads an audit_log row back after a real write — building its own rows and never reading a seeded one.'],
  ['E8', 'No booking row is ever locked, so two workers would release one hold twice', ['booking', 'availability', 'platform'], 'Every FOR UPDATE in the application is on a departure, a voucher, an invoice, an outbox message or an idempotency key; not one is on a booking. ExpireHoldCommand and CancelBookingCommand both read the booking with findUnique, release the departure\'s seats, then update the booking — so two transactions that read the same held booking at the same moment both pass its status check, and both release its seats. Since TP-459 both also write a hold-expired email, so the traveller is told twice about one cancellation. It is not reachable today and the reason is worth keeping: JobRunner subscribes with batchSize 1, so one worker runs one expire-holds job at a time, and there is one worker container. It becomes reachable the day a second worker starts — the same shape as D13\'s session store and D19\'s sign-in counter, each right with one instance and silently wrong with two — and a deploy that scales the worker is a configuration change nobody would think to test for this. It is not a two-line fix, which is why it is its own task and was not folded into TP-459. Locking the booking first gives booking then departure, while TakeSeatsCommand and every path through it lock the departure first, so adding the obvious lock creates two transactions waiting on each other in opposite order: a deadlock, which PostgreSQL resolves by killing one of them, under load, in production. Fixing it means choosing one lock order and applying it to every command that touches both tables — ExpireHoldCommand, CancelBookingCommand and CancelTripCommand are the three shipped today — and recording that order as a decision so the fourth one follows it. Done when the order is written down in a decision entry, all three commands follow it, and an integration test runs two concurrent releases of one hold and proves the seats come back once and the traveller is told once — watched failing without the lock, because a concurrency test that has not been watched failing is decorative (TP-99, TP-101, TP-46 each learnt this).'],
  ['E1', 'Every portal ships every portal\'s words', ['client-dashboard', 'agent-dashboard', 'admin-dashboard'], 'D34 says the three dashboards are built once per portal so no portal ships another portal\u0027s code, and the code really is split: the client bundle carries no admin controller and no wizard. The copy is not. platform/i18n/en.json and ar.json are one pair for the whole app, imported statically by i18n.ts into one resources object, so every bundle carries every portal\u0027s interface text \u2014 measured on the built files, not reasoned: the client bundle contains \u0022Guides & team\u0022, \u0022Who changed what, and when.\u0022 and \u0022Somebody else saved first\u0022, and the two catalogues are 38.8 KB of JSON that all three bundles pay for in full. It is a disclosure as much as a size: the client bundle is served to anybody who opens app.tourpass.com, and it tells them what the back office does \u2014 that staff are invited, that roles are granted, that there is an activity log, that a save can be refused because somebody else got there first. The names of screens nobody outside the company should know about are readable in a text editor. It is not a two-line fix, which is why it is its own task rather than a paragraph in CLAUDE.md. i18n.ts imports both files by name, and about forty specs import en.json and ar.json directly to assert that a key a component asks for exists in both \u2014 the guard TP-39 added to the website and TP-49 brought here. So splitting them means a per-portal resource module that the portal entry chooses, a per-portal catalogue guard that knows which keys each portal is allowed to ask for, and every one of those specs updated. The shared keys are a decision of their own: the sign-in form, the language switch, the error sentences and the money and date formats are read by all three, so there is a common catalogue as well as three portal ones, and deciding what belongs in it is the part that needs thinking about rather than typing. Done when each portal\u0027s built bundle contains only its own copy and the common copy, proved by a test that greps the built files the way D34\u0027s own measurement does, the catalogue guard still fails a key a component asks for and nobody wrote, and DECISIONS.md records where a key goes when two portals want it.'],
  ['E7', 'The sign-in and password-reset screens were designed from scratch and the prototype has them', ['client-dashboard', 'admin-dashboard'], 'D44 ruled that the sign-in screen "has to be designed rather than ported" because the prototype has none, and D54 designed the forgotten-password flow the same way. Both read tourpass-app.html, docs/SCREENS.md and app-strings.js, and all three really are silent: tp-shell.js routes #/app straight to the dashboard with no gate. The design is in tourpass.html, inside the booking flow, as bstep "login" at line 1131 — with reset, resetcode and resetnew beside it, a three-step forgotten-password flow. docs/SCREENS.md misses all four because they are states of the booking flow rather than screens of their own, which is exactly why two decisions concluded they did not exist. The copy is in tour-strings.js in both languages and nothing was written for it: signInTitle "Sign in to your trips." and «ادخل إلى رحلاتك.», signInBody "Your mobile number is your account. Enter it with your password.", loginIdLabel "Mobile number or email", forgotPass "Forgotten your password?", resetPickBody "Choose where we send your six-digit code." and resetNewBody "Eight characters or more. You will sign in again with it." — so D54 decided a six-digit code and an eight-character password that the prototype already specified word for word. The palette is not the gap and was checked before this was raised: our tokens are the brand, and the purple in tourpass-app.html is a named look, html[data-accent="classic"], against a default of brand whose values are ours exactly. What differs is shape and words. The prototype\'s card is padded clamp(26px, 3.2vw, 44px) under a wide soft shadow of 0 14px 38px rgba(28,36,54,.12); ours is a flat 32px under 0 8px 26px at .18. Its title is 24px at weight 800 with -.025em of tracking; ours is a fluid heading. Its submit is 18px by 30px at 16px on #EBFA9E; ours is 12px by 24px at 14px on the same colour. Every field reserves 17px under itself for its error, so the form does not jump as one appears — ours reserves nothing. Under the card sit three blocks we have none of: "No account yet?" with Create an account, a row telling staff and agents where their own sign-in is, and the demo accounts. Every colour in that markup — #E6E8EC, #5D6473, #C7E86B, #F6FCE4, #8A9099, #F7F8F5, #DDE1E6 — is already a token, so this is CSS and copy and not a new palette. Done when the three client pages and the admin sign-in wear the prototype\'s frame, spacing, type scale, button and reserved error space; the copy comes from tour-strings.js in both languages rather than from ours, with anything genuinely new said to be new; a new decision entry records that D44 and D54 were made against an incomplete reading and what now supersedes them, without editing either (CLAUDE.md); docs/SCREENS.md lists the four booking-flow steps so the next reader finds them; and the rendering specs assert the shape against the prototype rather than against themselves. Two things are deliberately out of scope and said here so they are not lost: the prototype signs in with "Mobile number or email" while POST /auth/sign-in takes an email alone, which is a backend change and its own decision; and the staff and agent row links to #/admin and #/agent, which are separate hosts here (D34).'],
  ['E4', 'The website wears the back office\'s corners and shadows', ['website'], 'Measured while TP-464 restyled the auth card, by reading design/tourpass.html rather than looking at it. The radius: border-radius 20px appears ZERO times in the website prototype and zero times in tourpass-booking.html, while it is 51 times in tourpass-app.html and 383 times in tourpass-admin.html. The website prototype\'s own radii are 3px, 6px, 10px, 11px, 12px and 50% for circles. So --tp-radius-lg: 20px was measured from the signed-in parts, and the public website wears it in nine places across six files: the programme card, the price panel, the filters, the deals strip, and both the programmes and programme pages. The shadows: --tp-shadow-sm and --tp-shadow-md are coloured rgb(67 89 113), which is #435971, and that colour appears ZERO times in design/tourpass.html — it belongs to html[data-accent="classic"], the purple look the admin offers in Settings, against a default of brand. Every shadow in the website prototype is rgba(28,36,54,...) at an opacity between .09 and .15, and the two commonest are 0 10px 30px rgba(28,36,54,.09) seventeen times and 0 14px 38px rgba(28,36,54,.12) fifteen times, the second of which TP-464 added as --tp-shadow-lg. And the depth: the website prototype uses a box-shadow more than sixty times while our website uses one in TWO places, so the pages render flatter than the design as well as rounder. What is NOT wrong and was checked first: the font is literally the prototype\'s, Figtree then Cairo then system-ui; the brand colours are its own, #1C2436 appearing 428 times, #EBFA9E 83 and #2A514C 74; the home page\'s eleven sections are in the prototype\'s order; and every route answers 200 in both languages. This is a design-system change and not a page fix, which is why it is its own issue rather than part of TP-464: the 20px radius is CORRECT for the two dashboards, so changing the token would restyle the admin and the client app, and either a second token or a website-scoped value is a decision about how the system is organised. Done when a new decision entry in docs/DECISIONS.md records what the website\'s own radius and shadow scale is and why it differs from the dashboards\'; the nine radius-lg usages on the website read a value measured from design/tourpass.html; the two shadow tokens are either recoloured to rgba(28,36,54,...) or joined by website-scoped ones, without changing what the dashboards render; the website\'s cards carry the prototype\'s shadow where the prototype carries one, so the depth matches and not only the colour; a guard in the shape of auth-card.spec.ts reads design/tourpass.html as text and fails if a value drifts from it, because a rendering test asserting our own number proves only that somebody typed it twice; and the three dashboard bundles are measured before and after to show nothing of theirs moved.'],
  ['E1', 'The website keeps a fourth .env of its own', ['infra', 'website'], 'Each workspace is meant to have one .env: the repository root for Docker Compose, backend/ for the API and the worker, frontend/ for the frontend apps. There are four. frontend/apps/website/.env holds NEXT_PUBLIC_API_URL and PORT, and nothing else in the repository reads it, while the three dashboards share frontend/.env. The cause is not an oversight: Next reads env files from the directory it is invoked in and does not walk up, while Vite was told where to look \u2014 packages/config/vite/dashboards.ts has set envDir two levels up since TP-458, and Next has no equivalent setting. So one fact, where the API is, is set in two files under two names (NEXT_PUBLIC_API_URL against VITE_API_ORIGIN), which is the same class of fault TP-458 fixed for the three dashboards and left the website out of. It is not a one-line delete, and three ways were measured before the fourth. loadEnvConfig from @next/env inside next.config.ts loads nothing \u2014 instrumented and run, it answers loadedEnvFiles: [] \u2014 because Next has already called it and the package caches the first call; its forceReload rebuilds process.env from a snapshot and drops anything set since. node --env-file-if-exists= on the command line works from a shell and through pnpm and is refused the moment Next starts, because next dev relaunches itself and copies process.execArgv into the child\u0027s NODE_OPTIONS, where that flag is not allowed. And the port cannot be renamed to WEBSITE_PORT at all: next dev reads PORT through its own CLI option parser before any config of ours is loaded. Done when the website reads the one .env at the frontend root, apps/website holds no env file of its own, a value already in the environment still wins over the file so Docker, CI and a deploy are unaffected, a changed file invalidates the build cache, and a guard fails if the scripts go back to reading no env file \u2014 nothing in the type system or in a build can see that, and the fallbacks it would use (localhost:4000 and port 3000) look like working defaults until somebody moves one. README.md and frontend/.env.example describe the result.'],
];

// Sub-task summaries by layer letter
export const SUBTASKS = {
  d: 'Domain rule and unit tests',
  m: 'Module command or query',
  p: 'Portal endpoint, DTO and OpenAPI contract',
  f: 'Frontend feature page and components',
  j: 'Job handler and schedule',
  t: 'Automated test (integration or e2e) named with the issue key',
  q: 'QA on staging',
};

export const PORTAL_OF_GROUP = { site: 'website', booking: 'website', client: 'client-dashboard', agent: 'agent-dashboard', ops: 'admin-dashboard', growth: 'admin-dashboard', jobs: null };

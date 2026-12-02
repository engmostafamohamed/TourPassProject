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
  ['E4', 'v1.0.0', 'Programme catalogue on the website', 'Visitors can browse, filter and read programmes with live departures and ratings, in English and Arabic.', ['W01', 'W02', 'W03', 'W05', 'W07'], ['website', 'catalog', 'availability']],
  ['E5', 'v1.0.0', 'Pricing and quotes', 'Every price shown or charged comes from one pricing module that matches the prototype rules.', ['W04', 'B06'], ['website', 'pricing', 'promotions']],
  ['E6', 'v1.0.0', 'Booking and deposit payment', 'A visitor can book a departure and pay the deposit or full amount through Paymob, without overselling seats.', ['B01', 'B02', 'B03', 'B04', 'B05', 'B07'], ['website', 'booking', 'availability', 'payments', 'webhooks']],
  ['E7', 'v1.0.0', 'Client sign-in and trips', 'Customers sign in with an email link or OTP and see their trips and invoices.', ['B09', 'B10', 'B12'], ['client-dashboard', 'customers', 'invoicing']],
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

// MVP stories: "so that" benefit, domain modules (components), sub-task layers, acceptance criteria.
// Layers: d domain rule + unit tests, m module command/query, p portal endpoint, f frontend,
//         j job handler, t automated test, q QA on staging.
export const STORIES = {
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
  B09: { so: 'I reach my trips without a password', modules: ['customers', 'notifications'], layers: 'dmpftq', ac: [
    'Given my email or phone, when I ask to sign in, then I receive a link or a 6-digit code valid for 15 minutes.',
    'Given a valid, unused link or code, then I am signed in and returned to the page I wanted.',
    'Given an expired, used or wrong code, then I see a clear error and can ask again.',
    'Given an unknown address, then the reply is the same as for a known one, and requests are rate-limited.'] },
  B10: { so: 'I see my booking without searching for it', modules: ['booking', 'customers'], layers: 'mpftq', ac: [
    'Given the confirmation email, when I open its link, then I am signed in and see that trip in the client dashboard.',
    'Given the trip page, then it shows dates, travellers, add-ons, amount paid, amount owed and the due date.',
    'Given another customer\'s reference, then access is refused.'] },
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
};

// Technical tasks: [epic, summary, components, done when]
export const TASKS = [
  ['E1', 'Create the backend and frontend workspaces with shared config', ['infra'], 'pnpm workspaces and Turborepo in backend/ and frontend/; TypeScript strict, ESLint and Prettier from each packages/config; `pnpm dev` starts every app.'],
  ['E1', 'Set up CI for backend, frontend and the API contracts', ['infra'], 'backend-ci, frontend-ci and contract-check run on every pull request and block merging when they fail.'],
  ['E1', 'Docker Compose for local development', ['infra'], 'Postgres, MinIO and Mailpit start with one command; README explains it.'],
  ['E1', 'Staging environment with automatic deploy', ['infra'], 'VPS with Caddy, Cloudflare and the five domains; every merge to main deploys to staging.'],
  ['E1', 'Module boundary rules', ['platform'], 'dependency-cruiser (backend) and ESLint (frontend) fail CI when code imports a module or feature other than through index.ts, or when a portal imports Prisma.'],
  ['E1', 'Git hooks, commit linting and release-please', ['infra'], 'Commits follow Conventional Commits with the issue key; release-please opens release PRs and tags versions.'],
  ['E2', 'Prisma schema for the MVP modules', ['platform'], 'One schema file per MVP module as in docs/diagrams (erd-*), with constraints and indexes; the first migration applies to an empty database.'],
  ['E2', 'Seed script from the prototype data', ['platform', 'catalog'], 'Catalogue, meta and extra merge into one programme table; `pnpm db:seed` loads the counts of the prototype (12 programmes, 73 bookings, 25 customers, 116 add-ons).'],
  ['E2', 'Golden price file from the prototype', ['pricing'], 'test/golden/prototype-quotes.json holds expected quotes computed by running the prototype for every pricing rule.'],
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

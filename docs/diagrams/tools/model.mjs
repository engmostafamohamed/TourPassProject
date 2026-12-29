// Single source for every TourPass diagram.
// Edit this file, then run:  node docs/diagrams/tools/generate.mjs
// It writes Mermaid (docs/diagrams/mermaid), PlantUML (docs/diagrams/plantuml)
// and draw.io (docs/diagrams/drawio/tourpass.drawio) from the same model.

// ---------------------------------------------------------------------------
// 1. CONTEXT DIAGRAM (DFD level 0)
// ---------------------------------------------------------------------------
export const CONTEXT = {
  name: 'context',
  title: 'Context diagram (DFD level 0)',
  summary: 'The whole platform as one process, the people and external systems around it, and the data on every flow.',
  system: 'TourPass platform',
  people: [
    { id: 'T', label: 'Traveller / Visitor',
      toSystem: 'searches, bookings, traveller details, payments, reviews, messages',
      fromSystem: 'programmes, prices, confirmations, invoices, reminders, trip updates' },
    { id: 'A', label: 'Travel agent / Affiliate',
      toSystem: 'application, KYC documents, referral links, coupons, payout details',
      fromSystem: 'commission statements, payout notices, notices' },
    { id: 'S', label: 'Staff (9 roles)',
      toSystem: 'programmes, prices, departures, bookings, refunds, settings, replies',
      fromSystem: 'dashboards, reports, inbox, alerts, audit log' },
  ],
  systems: [
    { id: 'PM', label: 'Paymob (payment gateway)',
      fromSystem: 'payment intents, refund requests',
      toSystem: 'payment and refund results (HMAC-signed webhooks)' },
    { id: 'WA', label: 'WhatsApp Cloud API',
      fromSystem: 'template messages, campaigns, OTP codes',
      toSystem: 'replies, delivery and read status, opt-outs, template approvals' },
    { id: 'EM', label: 'Email provider',
      fromSystem: 'confirmations, invoices, reminders, sign-in links',
      toSystem: 'bounces and complaints' },

    { id: 'AI', label: 'Claude API',
      fromSystem: 'questions with catalogue context',
      toSystem: 'answers, trip plans, programme drafts' },
    { id: 'FX', label: 'Exchange-rate feed',
      fromSystem: 'rate request',
      toSystem: 'daily USD, EGP and EUR rates' },
    { id: 'BK', label: 'Bank',
      fromSystem: 'agent payout batch file',
      toSystem: null },
  ],
};

// ---------------------------------------------------------------------------
// 2. USE CASES
// ---------------------------------------------------------------------------
// Staff roles and their access come from the prototype (seed-db.json → roles):
// 0 Hidden, 1 View, 2 Edit, 3 Full.
export const ROLE_MATRIX = {
  roles: ['owner', 'manager', 'planner', 'finance', 'support', 'marketing', 'content', 'agentmgr', 'viewer'],
  sections: {
    agents:     [3, 3, 2, 3, 0, 0, 0, 3, 1],
    bookings:   [3, 3, 2, 1, 1, 0, 0, 1, 1],
    broadcasts: [3, 3, 0, 0, 1, 3, 0, 0, 1],
    content:    [3, 3, 1, 0, 0, 2, 3, 0, 1],
    customers:  [3, 3, 2, 1, 1, 1, 0, 0, 1],
    deals:      [3, 3, 2, 0, 0, 2, 0, 0, 1],
    invoices:   [3, 3, 2, 3, 0, 0, 0, 0, 1],
    marketing:  [3, 3, 2, 0, 0, 3, 0, 0, 1],
    messages:   [3, 3, 2, 0, 3, 0, 0, 2, 1],
    overview:   [3, 1, 1, 1, 1, 1, 1, 1, 1],
    payments:   [3, 3, 2, 3, 0, 0, 0, 0, 1],
    programmes: [3, 3, 2, 0, 0, 0, 2, 0, 1],
    reports:    [3, 1, 1, 1, 0, 1, 0, 1, 1],
    reviews:    [3, 3, 1, 0, 2, 1, 1, 0, 1],
    settings:   [3, 2, 0, 0, 0, 0, 0, 0, 0],
    team:       [3, 2, 0, 0, 0, 0, 0, 0, 0],
  },
  flags: {
    'see contact details': [true, true, true, false, true, false, false, false, false],
    'export data':         [true, true, false, true, false, true, false, true, false],
  },
};

export const ACTORS = {
  VIS: { label: 'Visitor' },
  CUS: { label: 'Customer', parent: 'VIS' },
  AGT: { label: 'Agent' },
  STF: { label: 'Staff' },
  OWN: { label: 'Owner', parent: 'STF' },
  MGR: { label: 'Manager', parent: 'STF' },
  PLN: { label: 'Planner', parent: 'STF' },
  FIN: { label: 'Finance', parent: 'STF' },
  SUP: { label: 'Support', parent: 'STF' },
  MKT: { label: 'Marketing', parent: 'STF' },
  CNT: { label: 'Content editor', parent: 'STF' },
  AGM: { label: 'Agents manager', parent: 'STF' },
  VWR: { label: 'Read-only viewer', parent: 'STF' },
  SCH: { label: 'Scheduler (time)', system: true },
  PAY: { label: 'Paymob', system: true },
  WAP: { label: 'WhatsApp Cloud API', system: true },
  EML: { label: 'Email provider', system: true },
  LLM: { label: 'Claude API', system: true },
};

export const UC_GROUPS = {
  site:    { label: 'Website', diagram: 'use-case-website' },
  booking: { label: 'Website: booking', diagram: 'use-case-website-booking' },
  client:  { label: 'Client dashboard', diagram: 'use-case-client-dashboard' },
  agent:   { label: 'Agent dashboard', diagram: 'use-case-agent-dashboard' },
  ops:     { label: 'Admin dashboard: operations', diagram: 'use-case-admin-operations' },
  growth:  { label: 'Admin dashboard: engagement and growth', diagram: 'use-case-admin-growth' },
  jobs:    { label: 'Automated jobs', diagram: 'use-case-automated-jobs' },
};

// [id, name, group, primary actors, secondary actors, MVP]
export const USE_CASES = [
  ['W01', 'Browse and filter programmes', 'site', ['VIS'], [], true],
  ['W02', 'View programme details', 'site', ['VIS'], [], true],
  ['W03', 'See departures and seats left', 'site', ['VIS'], [], true],
  ['W04', 'See the price for chosen dates and travellers', 'site', ['VIS'], [], true],
  ['W05', 'Read reviews and ratings', 'site', ['VIS'], [], true],
  ['W06', 'Read content pages (about, FAQ, guides, journal, careers, legal)', 'site', ['VIS'], [], true],
  ['W07', 'Switch language and currency', 'site', ['VIS'], [], true],
  ['W08', 'Contact the team', 'site', ['VIS'], ['EML'], true],
  ['W09', 'Explore a city guide', 'site', ['VIS'], ['LLM'], false],
  ['W10', 'Plan a trip with the AI chat', 'site', ['VIS'], ['LLM'], false],
  ['W11', 'Chat live with the team', 'site', ['VIS'], [], false],
  ['W12', 'Search the website', 'site', ['VIS'], [], false],
  ['W13', 'Subscribe to the newsletter', 'site', ['VIS'], ['EML'], false],
  ['W14', 'See the home page and the site shell', 'site', ['VIS'], [], true],
  ['W15', 'Browse destinations and their programmes', 'site', ['VIS'], [], true],

  ['B01', 'Book a trip', 'booking', ['VIS'], [], true],
  ['B02', 'Choose date and travellers', 'booking', ['VIS'], [], true],
  ['B03', 'Choose add-ons', 'booking', ['VIS'], [], true],
  ['B04', 'Enter traveller details', 'booking', ['VIS'], [], true],
  ['B05', 'Pay the deposit or the full amount', 'booking', ['VIS'], ['PAY'], true],
  ['B06', 'Apply a voucher', 'booking', ['VIS'], [], true],
  ['B07', 'Join the waitlist', 'booking', ['VIS'], [], true],
  ['B08', 'Book through an agent link or coupon', 'booking', ['VIS'], [], false],
  ['B09', 'Sign in with email and password', 'client', ['CUS'], [], true],
  ['B10', 'Open my trip from the confirmation email', 'client', ['CUS'], [], true],
  ['B11', 'Pay the balance', 'client', ['CUS'], ['PAY'], true],
  ['B12', 'Download an invoice', 'client', ['CUS'], [], true],
  ['B13', 'Cancel a booking', 'client', ['CUS'], ['PAY'], true],
  ['B14', 'Receive confirmations and reminders', 'client', ['CUS'], ['EML'], true],
  ['B15', 'Create an account while confirming the booking', 'booking', ['VIS'], [], true],
  ['B16', 'Reset a forgotten password', 'client', ['CUS'], ['EML'], true],

  ['A01', 'View my trips and trip progress', 'client', ['CUS'], [], false],
  ['A02', 'Follow the trip on the route map', 'client', ['CUS'], [], false],
  ['A03', 'Upload travel documents', 'client', ['CUS'], [], false],
  ['A04', 'Request a change to a trip', 'client', ['CUS'], [], false],
  ['A05', 'Build a custom trip', 'client', ['CUS'], [], false],
  ['A06', 'Write a review', 'client', ['CUS'], [], false],
  ['A07', 'View deals and my vouchers', 'client', ['CUS'], [], false],
  ['A08', 'Pay with points or wallet', 'client', ['CUS'], ['PAY'], false],
  ['A09', 'Redeem a loyalty reward', 'client', ['CUS'], [], false],
  ['A10', 'Message the team', 'client', ['CUS'], [], false],
  ['A11', 'Read notifications', 'client', ['CUS'], ['WAP'], false],
  ['A12', 'Manage profile and consent', 'client', ['CUS'], [], false],
  ['A13', 'Download or delete my data', 'client', ['CUS'], [], false],
  ['A14', 'Sign out of other devices', 'client', ['CUS'], [], false],

  ['P01', 'Apply to become a partner', 'agent', ['AGT'], [], false],
  ['P02', 'Upload KYC documents', 'agent', ['AGT'], [], false],
  ['P03', 'Track the application', 'agent', ['AGT'], [], false],
  ['P04', 'Sign in with 2FA', 'agent', ['AGT'], [], false],
  ['P05', 'Create referral links', 'agent', ['AGT'], [], false],
  ['P06', 'Manage coupons', 'agent', ['AGT'], [], false],
  ['P07', 'View clicks, bookings and earnings', 'agent', ['AGT'], [], false],
  ['P08', 'Request a payout', 'agent', ['AGT'], [], false],
  ['P09', 'Read notices from TourPass', 'agent', ['AGT'], [], false],
  ['P10', 'Message the team', 'agent', ['AGT'], [], false],
  ['P11', 'Update profile and payout details', 'agent', ['AGT'], [], false],

  ['S01', 'Sign in with 2FA', 'ops', ['STF'], [], true],
  ['S02', 'Create or edit a programme', 'ops', ['PLN', 'CNT', 'MGR'], [], true],
  ['S03', 'Edit days, photos and policies', 'ops', ['PLN', 'CNT'], [], true],
  ['S04', 'Manage departures, seats and waitlist', 'ops', ['PLN', 'MGR'], [], true],
  ['S05', 'Set prices, seasons and deals', 'ops', ['PLN', 'MKT', 'MGR'], [], true],
  ['S06', 'Publish or schedule a programme', 'ops', ['MGR'], [], true],
  ['S07', 'Check the ready-to-publish list', 'ops', ['MGR'], [], true],
  ['S08', 'Restore an earlier version', 'ops', ['MGR'], [], true],
  ['S09', 'Draft a programme with AI', 'ops', ['PLN', 'CNT'], ['LLM'], false],
  ['S10', 'Manage cities, places, guides and add-ons', 'ops', ['CNT', 'PLN'], [], true],
  ['S11', 'Search and export bookings', 'ops', ['PLN', 'FIN', 'VWR'], [], true],
  ['S12', 'Create a booking for a phone or WhatsApp customer', 'ops', ['PLN', 'MGR'], ['PAY'], true],
  ['S13', 'Change a booking date or assign a guide', 'ops', ['PLN'], [], true],
  ['S14', 'Cancel a booking', 'ops', ['MGR'], [], true],
  ['S15', 'Refund a payment', 'ops', ['FIN', 'MGR'], ['PAY'], true],
  ['S16', 'Record a manual payment', 'ops', ['FIN'], [], true],
  ['S17', 'Issue invoices and credit notes', 'ops', ['FIN'], [], true],
  ['S18', 'Manage customers', 'ops', ['MGR', 'PLN'], [], true],
  ['S19', 'Manage deals and vouchers', 'ops', ['MGR', 'PLN', 'MKT'], [], true],
  ['S20', 'Manage staff and roles', 'ops', ['OWN'], [], true],
  ['S21', 'Edit company, payment and language settings', 'ops', ['OWN', 'MGR'], [], true],
  ['S22', 'Edit website pages and texts', 'ops', ['CNT', 'MKT'], [], true],
  ['S23', 'View the audit log', 'ops', ['OWN'], [], true],

  ['G01', 'View the overview dashboard', 'growth', ['STF'], [], false],
  ['G02', 'View sales and profitability reports', 'growth', ['OWN', 'FIN', 'MGR'], [], false],
  ['G03', 'Record expenses', 'growth', ['OWN'], [], false],
  ['G04', 'Moderate reviews', 'growth', ['MGR', 'SUP'], [], false],
  ['G05', 'Answer messages in the inbox', 'growth', ['SUP', 'PLN', 'AGM'], [], false],
  ['G06', 'Review AI chats', 'growth', ['MGR', 'SUP'], [], false],
  ['G07', 'Send a broadcast', 'growth', ['MKT', 'MGR'], ['EML', 'WAP'], false],
  ['G08', 'Run a WhatsApp campaign', 'growth', ['MKT'], ['WAP'], false],
  ['G09', 'Manage loyalty tiers and rewards', 'growth', ['MKT', 'MGR'], [], false],
  ['G10', 'View visitors and campaign results', 'growth', ['MKT'], [], false],
  ['G11', 'Review agent applications', 'growth', ['AGM'], [], false],
  ['G12', 'Manage agents and coupons', 'growth', ['AGM'], [], false],
  ['G13', 'Adjust commissions', 'growth', ['FIN', 'AGM'], [], false],
  ['G14', 'Pay agents in batches', 'growth', ['FIN'], [], false],
  ['G15', 'Review fraud flags', 'growth', ['AGM'], [], false],
  ['G16', 'Send notices to agents', 'growth', ['AGM'], [], false],

  ['J01', 'Expire unpaid holds', 'jobs', ['SCH'], [], true],
  ['J02', 'Send balance reminders', 'jobs', ['SCH'], ['EML'], true],
  ['J03', 'Offer freed seats to the waitlist', 'jobs', ['SCH'], ['EML'], true],
  ['J04', 'Publish scheduled programmes', 'jobs', ['SCH'], [], true],
  ['J05', 'Reconcile payments with Paymob', 'jobs', ['SCH'], ['PAY'], true],
  ['J06', 'Mark finished trips completed', 'jobs', ['SCH'], [], true],
  ['J07', 'Ask for a review after the trip', 'jobs', ['SCH'], ['EML'], false],
  ['J08', 'Release agent commissions', 'jobs', ['SCH'], [], false],
  ['J09', 'Refresh exchange rates', 'jobs', ['SCH'], [], false],
  ['J10', 'Send scheduled broadcasts and campaigns', 'jobs', ['SCH'], ['EML', 'WAP'], false],
];

// [from, kind, to, condition]  ("include": from always runs to; "extend": from optionally extends to)
export const UC_RELATIONS = [
  ['W02', 'include', 'W03'],
  ['W02', 'include', 'W04'],
  ['W02', 'include', 'W05'],
  ['B01', 'include', 'B02'],
  ['B01', 'include', 'B03'],
  ['B01', 'include', 'B04'],
  ['B01', 'include', 'B05'],
  ['B01', 'include', 'B15'],
  ['B06', 'extend', 'B01', 'a code is typed'],
  ['B07', 'extend', 'B01', 'the departure is full'],
  ['B08', 'extend', 'B01', 'the visitor came from an agent'],
  ['A01', 'include', 'A02'],
  ['P01', 'include', 'P02'],
  ['S02', 'include', 'S03'],
  ['S06', 'include', 'S07'],
  ['S14', 'include', 'S15'],
];

// ---------------------------------------------------------------------------
// 3. ERD (Mermaid erDiagram is the notation; PlantUML and draw.io are generated)
// ---------------------------------------------------------------------------
export const ERDS = [
  {
    name: 'erd-overview', title: 'ERD: overview', modules: 'all modules', mvp: null,
    summary: 'Core relations only. Everything revolves around Programme → Departure → Booking.',
    mermaid: `
  ProgrammeType ||--o{ Programme : "classifies"
  Programme }o--o{ City : "visits"
  City ||--o{ Place : "has"
  Programme ||--|{ ProgrammeDay : "has"
  Programme ||--o{ ProgrammeRevision : "versioned by"
  Programme }o--o{ Addon : "offers"
  Programme ||--|| Schedule : "departs by"
  Programme ||--o{ Departure : "runs on"
  Programme ||--o{ PricingRule : "priced by"
  Programme ||--o{ Deal : "discounted by"
  Guide |o--o{ Departure : "leads"
  Departure ||--o{ WaitlistEntry : "queues"
  Customer ||--o{ Booking : "makes"
  Departure ||--o{ Booking : "holds seats for"
  Booking ||--|{ BookingTraveller : "lists"
  Booking ||--o{ BookingAddon : "includes"
  Booking ||--o{ Payment : "paid by"
  Booking ||--o{ Invoice : "billed by"
  Booking ||--o| Review : "reviewed in"
  Voucher ||--o{ VoucherRedemption : "redeemed as"
  Booking ||--o{ VoucherRedemption : "applies"
  Agent |o--o{ Booking : "refers"
  Booking ||--o| Commission : "earns"
  Agent ||--o{ Payout : "receives"
  Customer ||--o{ PointsLedger : "earns"
  Customer |o--o{ Thread : "opens"
  Role ||--o{ Staff : "assigned to"
  Staff |o--o{ AuditLog : "acts in"`,
  },
  {
    name: 'erd-catalog', title: 'ERD: catalog (programmes, cities, add-ons)', modules: 'catalog', mvp: true,
    summary: 'One Programme table replaces catalog.programs, meta and extra from the prototype. Every publish stores a full copy in ProgrammeRevision.',
    mermaid: `
  ProgrammeType ||--o{ Programme : "classifies"
  Programme ||--o{ ProgrammeCity : "visits"
  City ||--o{ ProgrammeCity : "visited in"
  City ||--o{ Place : "has"
  Programme ||--|{ ProgrammeDay : "has"
  Place |o--o{ ProgrammeDay : "featured on"
  Programme ||--o{ ProgrammeRevision : "versioned by"
  Staff ||--o{ ProgrammeRevision : "publishes"
  Programme ||--o{ ProgrammeMedia : "shows"
  MediaAsset ||--o{ ProgrammeMedia : "used in"
  Programme ||--o{ ProgrammeAddon : "offers"
  Addon ||--o{ ProgrammeAddon : "offered in"
  Addon ||--o{ AddonCity : "sold in"
  City ||--o{ AddonCity : "offers"
  Addon ||--o{ AddonEvent : "runs on"
  Programme ||--o| Route : "follows"
  Route ||--|{ RouteStop : "has"
  City ||--o{ RouteStop : "stop in"
  RouteStop ||--o{ RouteStopItem : "includes"
  Addon ||--o{ RouteStopItem : "used as"
  Guide |o--o{ Programme : "default guide of"
  City ||--o{ Guide : "base of"

  Programme {
    uuid id PK
    string slug UK
    uuid typeId FK
    uuid defaultGuideId FK
    enum status "draft, scheduled, published, archived"
    enum category "economy, standard, luxury"
    jsonb title "en, ar"
    jsonb blurb
    jsonb highlights
    jsonb includes
    jsonb excludes
    int days
    int nights
    int basePriceMinor
    string currency
    int depositPct "default 20"
    int balanceDueDays "default 2"
    int reminderDays "default 3"
    jsonb policy "meeting, pickups, bring, faq, cancellation"
    jsonb seo
    bool featured
    timestamptz publishAt
    int version "optimistic lock"
  }
  ProgrammeType {
    uuid id PK
    string code UK "classic, route, day"
    jsonb name
  }
  City {
    uuid id PK
    string slug UK
    jsonb name
    decimal lat
    decimal lng
    bool active
  }
  ProgrammeCity {
    uuid programmeId PK, FK
    uuid cityId PK, FK
    int position
    int timeSharePct
  }
  Place {
    uuid id PK
    uuid cityId FK
    string slug UK
    jsonb name
    jsonb body "kicker, body, tip"
    string openingHours
    decimal lat
    decimal lng
  }
  ProgrammeDay {
    uuid id PK
    uuid programmeId FK
    int dayNo
    jsonb title
    jsonb body
    uuid placeId FK
    string startTime
    int length
    enum lengthUnit "minutes, hours"
    jsonb whyWorthIt
    jsonb thingsToDo
  }
  ProgrammeRevision {
    uuid id PK
    uuid programmeId FK
    int version
    jsonb snapshot "full programme as published"
    uuid staffId FK
    string reason
  }
  ProgrammeMedia {
    uuid programmeId PK, FK
    uuid mediaId PK, FK
    int position
    jsonb caption
  }
  Addon {
    uuid id PK
    string code UK
    enum kind "ticket, activity, hotel, transfer, flight, meal, guide, vehicle"
    string groupName
    jsonb name
    jsonb description
    enum unit "per_person, per_group, per_night, per_day, per_person_per_day, per_person_per_night"
    int priceMinor
    int costMinor
    int stars
    bool allCities "available in every city"
    bool active
  }
  AddonCity {
    uuid addonId PK, FK
    uuid cityId PK, FK
  }
  AddonEvent {
    uuid id PK
    uuid addonId FK
    date eventDate "unique with addonId"
    int seats
    int seatsSold
    bool active
  }
  ProgrammeAddon {
    uuid programmeId PK, FK
    uuid addonId PK, FK
    bool selectedByDefault
    bool locked
  }
  Route {
    uuid id PK
    uuid programmeId FK, UK
    int version
  }
  RouteStop {
    uuid id PK
    uuid routeId FK
    uuid cityId FK
    int position
    int days
    int nights
    jsonb text
  }
  RouteStopItem {
    uuid id PK
    uuid routeStopId FK
    uuid addonId FK
    bool included "false means optional"
  }
  Guide {
    uuid id PK
    string name
    jsonb languages
    uuid baseCityId FK
    decimal rating
    enum status "active, off"
    jsonb weeklyAvailability
  }`,
  },
  {
    name: 'erd-availability', title: 'ERD: availability, pricing and promotions', modules: 'availability · pricing · promotions', mvp: true,
    summary: 'A Departure row is created on the first booking for a date and locked with SELECT … FOR UPDATE, so the last seat is never sold twice.',
    mermaid: `
  Programme ||--|| Schedule : "departs by"
  Programme ||--o{ BlackoutPeriod : "closed during"
  Programme ||--o{ Departure : "runs on"
  Programme ||--o{ PricingRule : "priced by"
  Programme ||--o{ Deal : "discounted by"
  Guide |o--o{ Departure : "leads"
  Departure ||--o{ Booking : "holds seats for"
  Departure ||--o{ WaitlistEntry : "queues"
  Customer |o--o{ WaitlistEntry : "waits as"
  Voucher ||--o{ VoucherRedemption : "redeemed as"
  Booking ||--o{ VoucherRedemption : "applies"

  Schedule {
    uuid programmeId PK, FK
    enum mode "dates, weekly, daily, request"
    jsonb weekdays "0-6"
    int seatsPerDeparture "default 16"
    int cutoffHours "12 day trip, 48 package"
    date runsFrom
    date runsUntil
    int minPax
    int maxPax
    int horizonDays "60 or 180"
    int holdHours "how long an unpaid hold lasts"
    int freeCancelHours "default 24"
    bool paused
  }
  BlackoutPeriod {
    uuid id PK
    uuid programmeId FK
    date fromDate
    date toDate
    string reason
  }
  Departure {
    uuid id PK
    uuid programmeId FK
    date startDate "unique with programmeId"
    int seats
    int seatsSold "changed only inside the booking transaction"
    enum status "open, guaranteed, closed"
    int priceOverrideMinor
    uuid guideId FK
    int version
  }
  PricingRule {
    uuid id PK
    uuid programmeId FK
    enum kind "season, group_tier, child, single_room, vehicle"
    date fromDate
    date toDate
    int minPax "group tier from N people"
    int childAgeFrom
    int childAgeTo
    decimal pct "plus for season, minus for tier, share for child"
    int amountMinor "single room or vehicle price"
    int vehicleCapacity
  }
  Deal {
    uuid id PK
    uuid programmeId FK
    decimal offPct
    timestamptz endsAt
    bool rolling "countdown restarts"
    int seatLimit
    int seatsSold
    bool active
  }
  WaitlistEntry {
    uuid id PK
    uuid departureId FK
    uuid customerId FK "empty for a guest"
    string name
    string email
    string phone
    int pax
    string locale
    enum status "waiting, offered, booked, expired, removed"
    timestamptz offeredAt
    timestamptz offerExpiresAt
  }
  Voucher {
    uuid id PK
    string code UK
    enum kind "percent, fixed"
    int value
    enum scope "all, programme, customer"
    date expiresOn
    int usageLimit
    int usedCount
    bool active
  }
  VoucherRedemption {
    uuid id PK
    uuid voucherId FK
    uuid bookingId FK
    int discountMinor
  }`,
  },
  {
    name: 'erd-booking', title: 'ERD: booking, customers and reviews', modules: 'booking · customers · reviews', mvp: true,
    summary: 'A booking keeps a snapshot of the price and the cancellation policy, so later programme changes never affect it.',
    mermaid: `
  Customer ||--o{ Booking : "makes"
  Programme ||--o{ Booking : "booked as"
  Departure ||--o{ Booking : "seats"
  Agent |o--o{ Booking : "refers"
  Booking ||--|{ BookingTraveller : "lists"
  Customer ||--o{ CustomerDocument : "owns"
  CustomerDocument |o--o{ BookingTraveller : "identifies"
  Booking ||--o{ BookingAddon : "includes"
  Addon ||--o{ BookingAddon : "sold as"
  AddonEvent |o--o{ BookingAddon : "seat on"
  Booking ||--o{ BookingNote : "has"
  Staff ||--o{ BookingNote : "writes"
  Booking ||--o{ BalanceReminder : "reminded by"
  Booking ||--o| Review : "reviewed in"
  Programme ||--o{ Review : "rated by"
  Customer ||--o{ Review : "writes"
  Customer ||--o| ContactConsent : "consents"
  Customer ||--o{ LoginToken : "requests"
  Customer ||--o{ CustomerSession : "signs in on"

  Customer {
    uuid id PK
    string email UK
    string phone UK
    string passwordHash
    string firstName
    string lastName
    string country
    string locale
    jsonb preferences "currency, interests"
    enum status "active, blocked"
    enum source "website, app, admin, agent, ai"
    uuid referredByAgentId FK
    timestamptz lastSeenAt
  }
  CustomerDocument {
    uuid id PK
    uuid customerId FK
    enum kind "passport"
    string numberEncrypted
    string nationality
    date expiresOn
    uuid fileId FK
  }
  ContactConsent {
    uuid customerId PK, FK
    bool whatsappOptIn
    timestamptz optInAt
    string optInSource
    timestamptz optOutAt
    bool newsletter
  }
  LoginToken {
    uuid id PK
    uuid customerId FK
    string tokenHash
    enum channel "email_code, whatsapp_otp"
    timestamptz expiresAt
    timestamptz usedAt
  }
  CustomerSession {
    uuid id PK
    uuid customerId FK
    string tokenHash
    string device
    string ip
    timestamptz lastSeenAt
    timestamptz expiresAt
    timestamptz revokedAt
  }
  Booking {
    uuid id PK
    string ref UK "TP-EG11-3201"
    uuid customerId FK
    uuid programmeId FK
    uuid departureId FK
    uuid agentId FK
    date startDate
    date endDate
    int adults
    int children
    int infants
    int singleRooms
    enum status "held, pending_payment, confirmed, completed, cancelled"
    enum paymentStatus "awaiting, deposit_paid, paid, refunded"
    int totalMinor
    int paidMinor
    string currency
    date balanceDueOn
    jsonb priceSnapshot "list, deal, voucher, points, wallet"
    jsonb policySnapshot "cancellation terms at booking time"
    jsonb customRoute "trip builder changes"
    enum channel "website, app, admin, agent, ai"
    jsonb utm
    timestamptz heldUntil
    int version
  }
  BookingTraveller {
    uuid id PK
    uuid bookingId FK
    string fullName
    enum ageGroup "adult, child, infant"
    date birthDate
    string nationality
    uuid documentId FK
  }
  BookingAddon {
    uuid id PK
    uuid bookingId FK
    uuid addonId FK
    uuid addonEventId FK "event nights only"
    int qty
    int unitPriceMinor
    int totalMinor
    int costMinor
    enum source "addon, route"
    date onDate
  }
  BookingNote {
    uuid id PK
    uuid bookingId FK
    uuid staffId FK
    text body
    timestamptz createdAt
  }
  BalanceReminder {
    uuid id PK
    uuid bookingId FK
    enum kind "soon, due (unique with bookingId)"
    enum channel "email, whatsapp, in_app"
    int amountMinor
    timestamptz sentAt
  }
  Review {
    uuid id PK
    uuid bookingId FK, UK
    uuid programmeId FK
    uuid customerId FK
    int rating "1 to 5"
    text body
    text reply
    bool hidden
    bool featured
    int likes
  }`,
  },
  {
    name: 'erd-payments', title: 'ERD: payments, invoicing and finance', modules: 'payments · invoicing · reporting', mvp: true,
    summary: 'Every Paymob webhook is stored in PaymentEvent before it runs; providerEventId stops a repeated event. A refund is a Payment of kind refund with a credit note.',
    mermaid: `
  Booking ||--o{ Payment : "paid by"
  Customer ||--o{ Payment : "pays"
  Payment ||--o{ PaymentEvent : "confirmed by"
  Customer ||--o{ SavedCard : "saves"
  Booking ||--o{ Invoice : "billed by"
  Customer ||--o{ Invoice : "receives"
  Invoice ||--|{ InvoiceLine : "has"

  Payment {
    uuid id PK
    uuid bookingId FK
    uuid customerId FK
    enum kind "deposit, balance, full, refund"
    enum method "card, mobile_wallet, kiosk, bank_transfer, cash"
    enum status "pending, succeeded, failed, refunded, expired"
    int amountMinor
    string currency
    decimal fxRateToUsd
    string provider "paymob"
    string providerRef UK
    string idempotencyKey UK
    uuid recordedBy FK "staff, manual payments only"
    timestamptz expiresAt "kiosk codes"
  }
  PaymentEvent {
    uuid id PK
    uuid paymentId FK
    string providerEventId UK "a repeated webhook is ignored"
    bool signatureValid
    jsonb payload
    timestamptz receivedAt
    timestamptz processedAt
  }
  SavedCard {
    uuid id PK
    uuid customerId FK
    string providerToken
    string brand
    string last4
    string expiry
  }
  Invoice {
    uuid id PK
    string number UK
    uuid bookingId FK
    uuid customerId FK
    enum kind "invoice, credit_note"
    uuid creditForId FK
    int subtotalMinor
    int vatMinor
    int totalMinor
    string currency
    date issuedOn
    uuid pdfId FK
  }
  InvoiceLine {
    uuid id PK
    uuid invoiceId FK
    jsonb description
    int qty
    int unitMinor
    int totalMinor
  }
  Expense {
    uuid id PK
    enum category "office, salaries, marketing, other"
    int amountMinor
    string currency
    enum period "once, monthly"
    text note
    date spentOn
  }
  ExchangeRate {
    string baseCurrency PK
    string quoteCurrency PK
    date validOn PK
    decimal rate
  }`,
  },
  {
    name: 'erd-agents', title: 'ERD: agents and commissions', modules: 'agents', mvp: false,
    summary: 'An application becomes an agent once staff approve it. Each agent booking earns one commission, which is paid inside a payout batch exported for the bank.',
    mermaid: `
  Staff |o--o{ AgentApplication : "reviews"
  AgentApplication ||--o{ ApplicationDocument : "attaches"
  AgentApplication ||--o| Agent : "becomes"
  Agent ||--o{ AgentSession : "signs in on"
  Agent ||--o{ AgentCoupon : "owns"
  Agent ||--o{ ReferralEvent : "tracked by"
  Visit |o--o{ ReferralEvent : "during"
  Agent |o--o{ Booking : "refers"
  Booking ||--o| Commission : "earns"
  Agent ||--o{ Commission : "is owed"
  Commission ||--o{ CommissionAdjustment : "adjusted by"
  Agent ||--o{ Payout : "receives"
  PayoutBatch ||--|{ Payout : "groups"
  Payout |o--o{ Commission : "settles"
  Agent ||--o{ FraudFlag : "flagged by"
  Agent |o--o{ AgentNotice : "receives"

  AgentApplication {
    uuid id PK
    enum kind "agency, individual, guide, creator"
    string name
    string businessName
    string email
    string phone
    string country
    string city
    jsonb languages
    enum idType
    string idLast4
    enum status "submitted, needs_info, approved, rejected"
    timestamptz termsAcceptedAt
    uuid reviewedBy FK
    text reason
  }
  ApplicationDocument {
    uuid id PK
    uuid applicationId FK
    enum kind "id, license, tax_card"
    uuid fileId FK
  }
  Agent {
    uuid id PK
    string code UK "NILEPRO"
    uuid applicationId FK
    uuid parentAgentId FK "sub-agent"
    string company
    string email UK
    string passwordHash
    bool twoFactorOn
    string totpSecretEncrypted
    decimal ratePct
    decimal customRatePct
    string currency
    enum status "pending, active, frozen, closed"
    jsonb payoutDetails "encrypted"
    timestamptz approvedAt
  }
  AgentSession {
    uuid id PK
    uuid agentId FK
    string tokenHash
    string device
    string ip
    timestamptz expiresAt
    timestamptz revokedAt
  }
  AgentCoupon {
    uuid id PK
    uuid agentId FK
    string code UK
    decimal offPct
    int usageLimit
    int usedCount
    bool active
  }
  ReferralEvent {
    uuid id PK
    uuid agentId FK
    uuid visitId FK
    enum eventType "click, lead, booking"
    string campaign
    string source
    string page
    string device
    string country
  }
  Commission {
    uuid id PK
    uuid bookingId FK, UK
    uuid agentId FK
    uuid payoutId FK
    enum mode "rate, net_price"
    decimal ratePct
    int baseMinor
    int amountMinor
    enum status "pending, approved, blocked, paid, reversed"
    enum blockReason "self_referral, cancelled"
    timestamptz releasableAt "after payment, trip start or trip end"
  }
  CommissionAdjustment {
    uuid id PK
    uuid commissionId FK
    int deltaMinor
    text reason
    uuid staffId FK
  }
  Payout {
    uuid id PK
    uuid agentId FK
    uuid batchId FK
    int amountMinor
    string currency
    decimal fxRate
    int localAmountMinor
    enum method "bank, mobile_wallet, instapay"
    enum status "requested, approved, paid, rejected"
    timestamptz paidAt
  }
  PayoutBatch {
    uuid id PK
    int totalMinor
    enum status "draft, exported, paid"
    timestamptz exportedAt
    timestamptz paidAt
  }
  FraudFlag {
    uuid id PK
    uuid agentId FK
    enum kind "self_referral, click_spam, velocity"
    int score
    jsonb detail
    enum status "open, dismissed, actioned"
  }
  AgentNotice {
    uuid id PK
    uuid agentId FK "empty means broadcast"
    enum audience "all, tier, one"
    jsonb title
    jsonb body
    uuid staffId FK
  }`,
  },
  {
    name: 'erd-engagement', title: 'ERD: loyalty, messaging, notifications and AI', modules: 'loyalty · messaging · notifications · ai', mvp: false,
    summary: 'Points and wallet are ledgers: every movement is a new row, so a balance is the sum of its movements. OutboxMessage sends a message only after the work is saved, and retries.',
    mermaid: `
  Customer ||--o{ PointsLedger : "earns and spends"
  Customer ||--o{ WalletLedger : "holds"
  Booking |o--o{ PointsLedger : "source of"
  Reward ||--o{ RewardRedemption : "taken as"
  Customer ||--o{ RewardRedemption : "takes"
  Customer |o--o{ Thread : "opens"
  Agent |o--o{ Thread : "opens"
  Booking |o--o{ Thread : "about"
  Staff |o--o{ Thread : "assigned"
  Thread ||--|{ Message : "contains"
  Customer |o--o{ AiChat : "chats"
  Visit |o--o{ AiChat : "started in"
  AiChat ||--|{ AiMessage : "contains"

  LoyaltyTier {
    uuid id PK
    jsonb name
    int fromPoints
    decimal earnRate
  }
  PointsLedger {
    uuid id PK
    uuid customerId FK
    uuid bookingId FK
    int points "plus earned, minus spent"
    enum reason "booking, review, reward, adjustment"
    jsonb note
  }
  WalletLedger {
    uuid id PK
    uuid customerId FK
    uuid bookingId FK
    int amountMinor
    string currency
    enum reason "refund_credit, gift, spend"
  }
  Reward {
    uuid id PK
    jsonb name
    int pointsCost
    int validHours
    bool active
  }
  RewardRedemption {
    uuid id PK
    uuid rewardId FK
    uuid customerId FK
    timestamptz expiresAt
  }
  Thread {
    uuid id PK
    enum kind "support, agent, team"
    uuid customerId FK
    uuid agentId FK
    uuid bookingId FK
    uuid assigneeId FK
    string subject
    enum status "open, pending, closed"
    jsonb guestContact "visitor without an account"
  }
  Message {
    uuid id PK
    uuid threadId FK
    enum senderType "customer, agent, staff, system"
    uuid senderId
    text body
    jsonb attachments
    timestamptz readAt
  }
  Notification {
    uuid id PK
    enum audience "customer, agent, staff, all"
    uuid recipientId
    enum kind "trip, payment, deal, system"
    jsonb title
    jsonb body
    jsonb link
    timestamptz readAt
  }
  OutboxMessage {
    uuid id PK
    enum channel "email, whatsapp, in_app, push"
    string template
    string recipient
    jsonb data
    enum status "queued, sent, failed"
    int attempts
    string providerRef
    timestamptz sendAfter
  }
  AiChat {
    uuid id PK
    uuid customerId FK
    uuid visitId FK
    string locale
    enum mode "ask, explore, offers, price_search, builder"
    string bookingRef
    timestamptz lastAt
  }
  AiMessage {
    uuid id PK
    uuid chatId FK
    enum role "user, assistant"
    text content
    jsonb picks
    jsonb plan "priced by the API, not by the model"
    int inputTokens
    int outputTokens
  }`,
  },
  {
    name: 'erd-marketing', title: 'ERD: marketing, WhatsApp and analytics', modules: 'marketing · whatsapp · analytics', mvp: false,
    summary: 'CampaignRecipient links each WhatsApp message to its id at Meta so webhooks can update its status. Campaigns go only to customers who opted in.',
    mermaid: `
  WhatsAppTemplate ||--o{ WhatsAppCampaign : "sent in"
  WhatsAppCampaign ||--o{ CampaignRecipient : "targets"
  Customer ||--o{ CampaignRecipient : "receives"
  Campaign ||--o{ AdSpend : "costs"
  Campaign |o--o{ Visit : "brings"
  Customer |o--o{ Visit : "identified in"
  Visit ||--o{ VisitEvent : "records"

  WhatsAppTemplate {
    uuid id PK
    string name UK
    string locale
    enum category "marketing, utility, authentication"
    jsonb header
    text body
    jsonb buttons
    jsonb variables
    enum status "draft, submitted, approved, rejected"
  }
  WhatsAppCampaign {
    uuid id PK
    uuid templateId FK
    jsonb audience "opted-in customers only"
    enum status "draft, scheduled, sending, done"
    timestamptz sendAt
    int sent
    int delivered
    int readCount
    int replied
  }
  CampaignRecipient {
    uuid id PK
    uuid campaignId FK
    uuid customerId FK
    string waMessageId UK
    enum status "queued, sent, delivered, read, failed"
  }
  Broadcast {
    uuid id PK
    string title
    enum audience "all, upcoming_trips, past_travellers, segment"
    jsonb channels "email, in_app, whatsapp"
    enum status "draft, scheduled, sent"
    timestamptz sendAt
    int reach
    int opens
  }
  Campaign {
    uuid id PK
    string utmSource
    string utmMedium
    string utmCampaign
    date startsOn
    date endsOn
    int budgetMinor
  }
  AdSpend {
    uuid id PK
    uuid campaignId FK
    int amountMinor
    date spentOn
  }
  Subscriber {
    uuid id PK
    string email UK
    string locale
    timestamptz confirmedAt
    timestamptz unsubscribedAt
  }
  Visit {
    uuid id PK
    string visitorId "anonymous cookie id"
    uuid customerId FK
    uuid agentId FK
    uuid campaignId FK
    string landingPage
    string referrer
    string device
    string os
    string browser
    string country
    bool bot
    bool returning
    timestamptz startedAt
    timestamptz endedAt
  }
  VisitEvent {
    uuid id PK
    uuid visitId FK
    enum eventType "page, search, chat, ai, pick, book"
    string path
    jsonb data
  }`,
  },
  {
    name: 'erd-system', title: 'ERD: staff, security, content and system', modules: 'iam · audit · settings · cms · media · platform', mvp: true,
    summary: 'The prototype roles become fine-grained permissions checked by the API. CmsText replaces content, appText, bookText and payText from the prototype.',
    mermaid: `
  Role ||--o{ Staff : "assigned to"
  Role ||--o{ RolePermission : "grants"
  Permission ||--o{ RolePermission : "granted by"
  Staff ||--o{ StaffSession : "signs in on"
  Staff |o--o{ AuditLog : "acts in"
  Staff ||--o{ MediaAsset : "uploads"
  MediaAsset |o--o{ Post : "cover of"

  Staff {
    uuid id PK
    string email UK
    string name
    string passwordHash "argon2"
    uuid roleId FK
    bool twoFactorOn
    string totpSecretEncrypted
    int failedSignIns
    enum status "active, locked, disabled"
    timestamptz lastLoginAt
  }
  Role {
    uuid id PK
    string code UK "owner, manager, planner, finance, support, marketing, content, agentmgr, viewer"
    jsonb name
    bool canExport
    bool canSeeContacts
    bool system "cannot be deleted"
  }
  Permission {
    string code PK "bookings.refund"
    string module
    jsonb description
  }
  RolePermission {
    uuid roleId PK, FK
    string permissionCode PK, FK
    enum level "view, edit, full"
  }
  StaffSession {
    uuid id PK
    uuid staffId FK
    string tokenHash
    string ip
    string userAgent
    timestamptz expiresAt
    timestamptz revokedAt
  }
  AuditLog {
    uuid id PK
    enum actorType "staff, customer, agent, system"
    uuid actorId
    string action "booking.cancel"
    string entity
    string entityId
    jsonb before
    jsonb after
    string ip
    timestamptz at
  }
  Setting {
    string settingKey PK "deposit.pct"
    jsonb value
    uuid updatedBy FK
    int version
  }
  FeatureFlag {
    string flagKey PK "site.aiChat"
    bool enabled
    jsonb rules
  }
  CmsText {
    string textKey PK
    string locale PK
    enum surface "website, booking, payment, app"
    text value
  }
  Page {
    uuid id PK
    string slug UK "home, about, faq, careers"
    jsonb sections "home layout blocks"
    jsonb seo
    enum status "draft, published"
  }
  Post {
    uuid id PK
    string slug UK
    jsonb title
    jsonb body
    uuid coverId FK
    enum status "draft, published"
    timestamptz publishedAt
  }
  MediaAsset {
    uuid id PK
    string storageKey UK
    string mime
    int bytes
    int width
    int height
    jsonb alt
    enum visibility "public, private"
    uuid uploadedBy FK
  }
  IdempotencyKey {
    string idemKey PK
    string scope
    string requestHash
    jsonb response
    timestamptz expiresAt
  }`,
  },
];

// ---------------------------------------------------------------------------
// 4. SEQUENCE DIAGRAMS (Mermaid sequenceDiagram is the notation)
// ---------------------------------------------------------------------------
export const SEQUENCES = [
  {
    name: 'sequence-booking-deposit', title: 'Sequence 1: booking and paying the deposit', mvp: true,
    modules: 'booking · availability · pricing · payments',
    summary: 'The API calculates the price; seats are held inside a transaction with a row lock; the Idempotency-Key stops a double click from creating two bookings.',
    mermaid: `
  autonumber
  actor T as Traveller
  participant W as Website (Next.js)
  participant API as API (booking)
  participant PR as pricing
  participant AV as availability
  participant DB as PostgreSQL
  participant PM as Paymob
  participant Q as Worker
  participant EM as Email
  T->>W: Choose date, travellers, add-ons, code
  W->>API: POST /api/v1/website/quotes
  API->>PR: quote(programme, date, pax, addons, code)
  PR-->>API: total, deposit 20 percent, balance due date
  API-->>W: Price breakdown
  T->>W: Traveller details, pay deposit
  W->>API: POST /api/v1/website/bookings with Idempotency-Key
  API->>DB: BEGIN
  API->>AV: holdSeats(departure, pax)
  AV->>DB: SELECT departure FOR UPDATE
  alt Seats left
    AV->>DB: seatsSold = seatsSold + pax
    API->>DB: INSERT booking held, heldUntil, price and policy snapshots
    API->>DB: COMMIT
    API->>PM: Create payment for the deposit
    PM-->>API: Checkout token
    API-->>W: 201 booking ref and checkout
    W->>PM: Traveller pays
    PM->>API: POST /api/v1/webhooks/paymob (HMAC signed)
    API->>API: Verify HMAC, skip a repeated event id
    API->>DB: Payment succeeded, booking confirmed
    API->>Q: PaymentSucceeded
    Q->>DB: Invoice (invoicing), commission pending (agents)
    Q->>EM: Confirmation, invoice, link to the trip in the client dashboard
    EM-->>T: Email
  else Departure full
    AV-->>API: DEPARTURE_FULL
    API->>DB: ROLLBACK
    API-->>W: 409 DEPARTURE_FULL
    W-->>T: Offer the waitlist
  end
  Note over Q,DB: Unpaid after heldUntil: flow 10 cancels the hold and frees the seats`,
  },
  {
    name: 'sequence-balance-reminder', title: 'Sequence 2: balance reminder and payment', mvp: true,
    modules: 'booking · notifications · payments · customers',
    summary: 'A unique constraint on (booking, kind) makes the job safe to run more than once. Defaults: the balance is due 2 days before the trip, the reminder goes 3 days earlier.',
    mermaid: `
  autonumber
  participant Q as Worker (daily job)
  participant API as API (booking)
  participant DB as PostgreSQL
  participant N as notifications
  participant EM as Email or WhatsApp
  actor T as Traveller
  participant W as Client dashboard
  participant PM as Paymob
  Q->>API: run balance-reminders
  API->>DB: Bookings with money owed, due within 3 days or today
  loop Each booking without this reminder kind
    API->>DB: INSERT BalanceReminder (booking, soon or due)
    API->>N: send balance_due
    N->>EM: Reminder with a secure sign-in link
  end
  EM-->>T: Your balance is due on the date
  T->>W: Open the link
  W->>API: POST /api/v1/client/auth/verify
  API-->>W: Customer session
  W->>API: POST /api/v1/client/trips/REF/payments (balance)
  API->>PM: Create payment for the amount owed
  PM-->>W: Checkout
  PM->>API: Webhook: paid (HMAC)
  API->>DB: paidMinor = totalMinor, paymentStatus paid
  API->>N: Receipt and final invoice`,
  },
  {
    name: 'sequence-cancel-waitlist', title: 'Sequence 3: cancellation, refund and waitlist', mvp: true,
    modules: 'booking · payments · availability · agents',
    summary: 'Cancellation uses the policy saved at booking time, not the current one. Freeing a seat triggers the waitlist.',
    mermaid: `
  autonumber
  actor T as Traveller or Manager
  participant API as API (booking)
  participant DB as PostgreSQL
  participant PM as Paymob
  participant Q as Worker
  participant N as notifications
  actor WL as First on the waitlist
  T->>API: POST /api/v1/client/trips/REF/cancel or /api/v1/admin/bookings/REF/cancel
  API->>API: Apply policySnapshot (free until 24h before start)
  API->>DB: BEGIN, booking cancelled, seatsSold = seatsSold - pax, COMMIT
  alt Refund due
    API->>PM: Refund the amount the policy allows
    PM->>API: Webhook: refund succeeded
    API->>DB: Payment kind refund, credit note
  else No refund
    API->>DB: Save the no-refund reason
  end
  API->>Q: BookingCancelled
  Q->>DB: Reverse the agent commission, if any
  Q->>DB: Waitlist for this departure, oldest first
  Q->>DB: Offer to entries that fit, offerExpiresAt in 24h
  Q->>N: Seat available
  N-->>WL: Email or WhatsApp with a booking link
  Note over Q,WL: If the offer expires, the next person in line gets it`,
  },
  {
    name: 'sequence-agent', title: 'Sequence 4: agent from sign-up to commission', mvp: false,
    modules: 'agents · booking · payments',
    summary: 'Attribution order from the prototype: a code typed at checkout, then the referral link, then the customer account. A self-referral blocks the commission.',
    mermaid: `
  autonumber
  actor AG as Agent
  participant P as Agent dashboard
  participant WS as Website (Next.js)
  participant API as API (agents)
  actor S as Agents manager
  actor T as Traveller
  participant DB as PostgreSQL
  participant Q as Worker
  AG->>P: Apply: business, ID, payout details, documents
  P->>API: POST /api/v1/agent/applications
  API->>DB: Application submitted
  S->>API: Review in Admin and approve
  API->>DB: Agent active with code NILEPRO
  API-->>AG: Welcome email, sign-in to partners.tourpass.com, referral link
  T->>WS: Opens tourpass.com/a/NILEPRO
  WS->>API: GET /api/v1/website/a/NILEPRO records the click (attribution window)
  T->>API: Books and pays (flow 1)
  API->>API: Attribute: typed code, then link, then account
  API->>API: Self-referral check (same details or device)
  API->>DB: Commission pending (rate or net price)
  Note over Q,DB: Released by the programme rule: after payment, trip start or trip end
  Q->>DB: Commission approved
  S->>API: Finance creates a payout batch and exports it for the bank
  API->>DB: Payouts paid, commissions paid
  API-->>AG: Statement and payout notice`,
  },
  {
    name: 'sequence-ai-planner', title: 'Sequence 5: AI trip planner', mvp: false,
    modules: 'ai · catalog · pricing · booking',
    summary: 'The model suggests and the API prices; no price written by the model reaches the customer. The Claude key stays on the server.',
    mermaid: `
  autonumber
  actor V as Visitor
  participant W as Website (AI chat)
  participant API as API (ai)
  participant C as catalog and pricing
  participant AI as Claude API
  participant DB as PostgreSQL
  V->>W: 5 days, Luxor and Aswan, 2 adults, mid budget
  W->>API: POST /api/v1/website/ai/chats/ID/messages
  API->>API: Rate limit per visitor, check cache and daily budget
  API->>C: Published programmes, places, add-ons for these cities
  API->>AI: Question, catalogue context, tools
  AI-->>API: Suggested programmes or a custom plan
  API->>C: Price the plan with the pricing rules
  C-->>API: Real prices
  API->>DB: Save AiChat and messages (tokens, picks)
  API-->>W: Answer and a plan card with real prices
  alt Visitor books
    V->>W: Book this plan
    W->>API: Create a held booking, channel ai
  else Visitor asks the team
    W->>API: Open a support thread with the plan attached
  end`,
  },
  {
    name: 'sequence-publish-programme', title: 'Sequence 6: editing and publishing a programme', mvp: true,
    modules: 'catalog · audit · web cache',
    summary: 'The version column stops two staff from overwriting each other; ProgrammeRevision keeps every published version.',
    mermaid: `
  autonumber
  actor S as Planner
  actor M as Manager
  participant AD as Admin dashboard (Refine)
  participant API as API (catalog)
  participant DB as PostgreSQL
  participant Q as Worker
  participant W as Website (Next.js)
  S->>AD: Edit days, prices, photos
  AD->>API: PATCH /api/v1/admin/programmes/ID with version 7
  API->>DB: UPDATE where id = ID and version = 7
  alt Saved
    API->>DB: version 8, AuditLog entry
    API-->>AD: 200 saved as draft
  else Someone saved first
    API-->>AD: 409 VERSION_CONFLICT, reload the changes
  end
  M->>AD: Publish now or schedule
  AD->>API: POST /api/v1/admin/programmes/ID/publish with publishAt
  API->>API: Ready-to-publish checklist: price, days, photos, EN and AR
  API->>DB: ProgrammeRevision snapshot, status scheduled
  Q->>API: At publishAt: publish job
  API->>DB: status published
  API->>W: Revalidate /programs and the programme page
  W-->>W: Fresh pages served from cache`,
  },
  {
    name: 'sequence-whatsapp-campaign', title: 'Sequence 7: WhatsApp campaign', mvp: false,
    modules: 'whatsapp · customers · marketing',
    summary: 'Meta approves marketing templates before use; messages go only to customers who opted in; STOP unsubscribes.',
    mermaid: `
  autonumber
  actor S as Marketing
  participant API as API (whatsapp)
  participant WA as WhatsApp Cloud API
  participant DB as PostgreSQL
  participant Q as Worker
  actor C as Customer
  S->>API: Create template: body, buttons, variables
  API->>WA: Submit the template for approval
  WA-->>API: Webhook: template approved
  S->>API: Create campaign: template, audience, sendAt
  API->>DB: Resolve audience, opted-in customers only
  Q->>API: At sendAt: send in batches within rate limits
  loop Each recipient
    API->>WA: Send template message
    WA-->>API: Message id
    API->>DB: CampaignRecipient queued
  end
  WA->>API: Webhooks: delivered, read, replied
  API->>DB: Update recipient status and counters
  C->>WA: Replies STOP
  WA->>API: Incoming message
  API->>DB: Opt-out saved, excluded from future sends`,
  },
  {
    name: 'sequence-customer-sign-in', title: 'Sequence 8: a customer signs in, and resets a forgotten password', mvp: true,
    modules: 'customers · notifications',
    summary: 'The account is made at the end of booking (D38), so signing in is email and password. A wrong password and an unknown address answer the same way, and the reset code is stored as a hash.',
    mermaid: `
  autonumber
  actor C as Customer
  participant W as Client dashboard
  participant API as API (customers)
  participant DB as PostgreSQL
  participant N as notifications
  participant EM as Email provider
  C->>W: Enter email and password
  W->>API: POST /api/v1/client/auth/sign-in
  API->>API: Rate limit per address and per IP
  API->>DB: Find the customer by email
  API->>API: Verify the password against its hash
  Note over API,DB: Wrong password and unknown address answer the same, in the same time
  alt Correct
    API->>DB: INSERT CustomerSession
    API-->>W: Session cookie (httpOnly, secure)
    W-->>C: Signed in, back to the page
  else Wrong
    API-->>W: 401 SIGN_IN_INVALID
  end
  C->>W: Forgot my password
  W->>API: POST /api/v1/client/auth/reset
  API->>DB: INSERT LoginToken (hash only, expires in 15 minutes)
  API->>N: send password_reset
  N->>EM: 6-digit code, by email only (D36)
  EM-->>C: Email
  C->>W: Type the code and a new password
  W->>API: POST /api/v1/client/auth/reset/confirm
  API->>DB: Check hash, not expired, not used
  API->>DB: Mark token used, store the new hash, revoke every session
  API-->>W: Signed out everywhere; sign in again`,
  },
  {    name: 'sequence-staff-sign-in', title: 'Sequence 9: staff sign-in with 2FA and a permission check', mvp: true,
    modules: 'iam · audit',
    summary: 'The password answers a challenge and not a session; the admin builds its menu from the section levels, and the API checks the permission again on every request.',
    mermaid: `
  autonumber
  actor S as Staff member
  participant AD as Admin dashboard (Refine)
  participant API as API (iam)
  participant DB as PostgreSQL
  participant AU as audit
  S->>AD: Email and password
  AD->>API: POST /api/v1/admin/auth/sign-in
  API->>API: Rate limit and lockout check
  API->>DB: Load staff, verify the argon2 hash
  alt Password correct, 2FA on
    API->>DB: INSERT StaffSignInChallenge (hash only, 5 minutes)
    API-->>AD: next=verify, challenge token
    S->>AD: 6-digit code from the authenticator app
    AD->>API: POST /api/v1/admin/auth/verify
    API->>API: Verify the TOTP code, refuse a reused step
    API->>DB: INSERT StaffSession, spend the challenge
    API->>AU: Record the sign-in
    API-->>AD: Session cookie, role and section levels
    AD->>AD: Build the menu from the levels
  else Password correct, 2FA off
    API->>DB: INSERT StaffSession
    API-->>AD: next=done, session cookie
  else Wrong password
    API->>DB: Count the failure, lock after 5
    API->>AU: Record the failure, and the lock
    API-->>AD: 401 SIGN_IN_INVALID
  end
  S->>AD: Refund a payment
  AD->>API: POST /api/v1/admin/payments/ID/refund
  API->>API: Guard: payments section at Full level
  alt Allowed
    API->>AU: Record the refund request
    API-->>AD: 202 refund started
  else Not allowed
    API-->>AD: 403 FORBIDDEN
  end`,
  },
  {
    name: 'sequence-hold-expiry', title: 'Sequence 10: unpaid hold expiry', mvp: true,
    modules: 'booking · availability · payments · notifications',
    summary: 'Before freeing seats, the job asks Paymob whether a late payment exists, so a missed webhook never cancels a paid booking.',
    mermaid: `
  autonumber
  participant Q as Worker (every 5 minutes)
  participant API as API (booking)
  participant DB as PostgreSQL
  participant PM as Paymob
  participant AV as availability
  participant N as notifications
  actor T as Traveller
  Q->>API: run expire-holds
  API->>DB: Held bookings with heldUntil in the past
  loop Each expired hold
    API->>PM: Check the payment status
    alt Paid at Paymob
      API->>DB: Payment succeeded, booking confirmed (webhook was missed)
    else Not paid
      API->>DB: BEGIN
      API->>AV: releaseSeats(departure, pax)
      AV->>DB: seatsSold = seatsSold - pax
      API->>DB: Booking cancelled (hold expired), COMMIT
      API->>N: send hold_expired
      N-->>T: Email: your hold has ended, book again
    end
  end
  API->>Q: BookingCancelled events start the waitlist offers (flow 3)`,
  },
  {
    name: 'sequence-phone-booking', title: 'Sequence 11: booking taken by phone or WhatsApp', mvp: true,
    modules: 'booking · payments · customers · notifications',
    summary: 'Staff use the same quote and booking rules as the website. A card payment goes through a payment link; cash or transfer is recorded by Finance.',
    mermaid: `
  autonumber
  actor C as Customer
  actor S as Planner
  actor F as Finance
  participant AD as Admin dashboard (Refine)
  participant API as API (booking)
  participant DB as PostgreSQL
  participant PM as Paymob
  participant N as notifications
  C->>S: Calls or sends a WhatsApp message
  S->>AD: New booking: programme, date, travellers
  AD->>API: POST /api/v1/admin/bookings/quote
  API-->>AD: Price breakdown
  S->>AD: Customer details and how they will pay
  AD->>API: POST /api/v1/admin/bookings (channel admin)
  API->>DB: Find or create the customer, hold seats, save the booking
  alt Pay by card
    API->>PM: Create a payment link
    API->>N: send payment_link
    N-->>C: Email or WhatsApp with the link
    C->>PM: Pays
    PM->>API: Webhook: paid (HMAC)
    API->>DB: Payment succeeded, booking confirmed
  else Cash or bank transfer
    F->>AD: Record a manual payment
    AD->>API: POST /api/v1/admin/payments (manual)
    API->>DB: Payment succeeded, booking confirmed
  end
  API->>N: Confirmation and invoice
  N-->>C: Email`,
  },
];

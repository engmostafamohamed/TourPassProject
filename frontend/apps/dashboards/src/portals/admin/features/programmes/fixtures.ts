import type {
  AdminDepartures,
  AdminProgramme,
  AdminProgrammeDay,
  AdminProgrammePhoto,
  AdminProgrammeListItem,
  AdminProgrammePolicy,
  DepartureWaitlist,
  GuideOption,
  ProgrammePricingSheet,
  ProgrammeSchedule,
  QuotePreview,
  ProgrammeTypeOption,
} from './api';

/**
 * One programme and one kind, for the specs next door.
 *
 * Shared because three specs need the same row and a fourth would copy it: the editor, the table
 * and the list page all have to agree about what a programme looks like, and a fixture written
 * three times is three fixtures that drift. It is a `.ts` and not a `.spec.ts` so the typechecker
 * holds it to the generated contract — a field renamed by the API breaks this file first.
 */

export const TYPES: ProgrammeTypeOption[] = [
  { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  { code: 'package', name: { en: 'Package', ar: 'باقة' } },
];

export const DRAFT: AdminProgrammeListItem = {
  id: '019396aa-0000-7000-8000-0000000000a1',
  slug: 'luxor-and-aswan',
  title: { en: 'Luxor and Aswan', ar: '' },
  status: 'draft',
  type: 'package',
  days: 5,
  nights: 4,
  basePriceMinor: 138000,
  currency: 'USD',
  featured: false,
  liveOnSite: false,
  publishAt: null,
  version: 3,
  updatedAt: '2026-12-29T08:30:00.000Z',
};

export const PUBLISHED: AdminProgrammeListItem = {
  ...DRAFT,
  id: '019396aa-0000-7000-8000-0000000000a2',
  slug: 'abu-simbel',
  title: { en: 'Abu Simbel', ar: 'أبو سمبل' },
  status: 'published',
  type: 'day',
  days: 1,
  nights: 0,
  basePriceMinor: 9500,
  liveOnSite: true,
};

/** Two days, so a spec can assert the order and the renumbering rather than only the fields. */
export const DAYS: AdminProgrammeDay[] = [
  {
    dayNo: 1,
    title: { en: 'Arrive in Luxor', ar: 'الوصول إلى الأقصر' },
    body: { en: 'Met at the airport.', ar: 'الاستقبال في المطار.' },
    whyWorthIt: null,
    thingsToDo: { en: ['Walk the corniche'], ar: [] },
    placeSlug: null,
    startTime: null,
    length: null,
    lengthUnit: null,
  },
  {
    dayNo: 2,
    title: { en: 'Karnak at dawn', ar: 'الكرنك عند الفجر' },
    body: null,
    whyWorthIt: { en: 'An hour before the coaches.', ar: '' },
    thingsToDo: { en: [], ar: [] },
    placeSlug: 'karnak',
    startTime: '06:00',
    length: 3,
    lengthUnit: 'hours',
  },
];

/**
 * The policy as the editor reads it. The field names are the prototype's own (`peInfoVals`).
 *
 * `freeH: 0` with two steps on purpose: that is the arrangement `D59` describes, and a fixture
 * with a window *and* steps would be a state the business never means.
 */
export const POLICY: AdminProgrammePolicy = {
  freeH: 0,
  rules: [
    { days: 30, pct: 50 },
    { days: 14, pct: 25 },
  ],
  noteEn: '',
  noteAr: '',
  meetEn: 'Luxor airport, arrivals hall.',
  meetAr: 'مطار الأقصر، صالة الوصول.',
  endEn: '',
  endAr: '',
  accessEn: '',
  accessAr: '',
  seasonEn: '',
  seasonAr: '',
  pickup: false,
  pickups: [],
  start: '08:00',
  style: 'shared',
  level: 'easy',
  langs: ['en', 'ar'],
  guideId: null,
  groupMax: 16,
  minAge: null,
  bringEn: ['A sunhat'],
  bringAr: [],
  faq: [],
};

/** One with an address and one without — the second is what no bucket configured looks like. */
export const PHOTOS: AdminProgrammePhoto[] = [
  {
    mediaId: '019396aa-0000-7000-8000-0000000000b1',
    url: 'https://files.example.invalid/catalog/programmes/one.jpg',
    alt: { en: 'The hypostyle hall', ar: 'قاعة الأعمدة' },
    caption: { en: 'Karnak', ar: 'الكرنك' },
    width: 1000,
    height: 746,
  },
  {
    mediaId: '019396aa-0000-7000-8000-0000000000b2',
    url: null,
    alt: null,
    caption: null,
    width: null,
    height: null,
  },
];

export const PROGRAMME: AdminProgramme = {
  ...DRAFT,
  category: 'standard',
  blurb: null,
  highlights: { en: ['The Valley of the Kings'], ar: [] },
  includes: { en: ['Breakfast'], ar: [] },
  excludes: { en: ['Flights'], ar: [] },
  depositPct: 20,
  balanceDueDays: 14,
  reminderDays: 7,
  companyTerms: { depositPct: 20, balanceDueDays: 14, reminderDays: 3 },
  cities: ['luxor', 'aswan'],
  itinerary: DAYS,
  policy: POLICY,
  photos: PHOTOS,
};

/**
 * The dates tab (`TP-57`): a schedule, four departures and a waitlist.
 *
 * The four departures are chosen to be the four cases the table has to get right rather than four
 * rows: one that has sold seats (so the seat floor is not zero), one whose seats are held by a
 * live waitlist offer (so `seatsLeft` is not `seats − seatsSold`), one that is closed, and one
 * with nobody waiting at all.
 */
export const SCHEDULE: ProgrammeSchedule = {
  mode: 'weekly',
  weekdays: [6],
  seatsPerDeparture: 16,
  cutoffHours: 48,
  runsFrom: null,
  runsUntil: null,
  horizonDays: 180,
  minPax: 1,
  maxPax: 12,
  paused: false,
  blackouts: [{ fromDate: '2027-03-10', toDate: '2027-03-12', reason: 'Guide unavailable' }],
};

export const GUIDES: GuideOption[] = [
  { id: '019396aa-0000-7000-8000-0000000000c1', name: 'Hani Shawqi' },
  { id: '019396aa-0000-7000-8000-0000000000c2', name: 'Mona Adel' },
];

export const DEPARTURES: AdminDepartures = {
  seatsPerDeparture: 16,
  schedule: SCHEDULE,
  guides: GUIDES,
  departures: [
    {
      id: '019396aa-0000-7000-8000-0000000000d1',
      startDate: '2027-01-02',
      seats: 16,
      seatsSold: 4,
      seatsLeft: 12,
      status: 'open',
      priceOverrideMinor: null,
      guideId: GUIDES[0]?.id ?? '',
      guideName: 'Hani Shawqi',
      waiting: 0,
      bookingClosesAt: '2026-12-31T10:00:00.000Z',
      version: 1,
    },
    {
      id: '019396aa-0000-7000-8000-0000000000d2',
      startDate: '2027-01-09',
      seats: 16,
      seatsSold: 14,
      // Two seats sit under a live offer, so this is not `seats - seatsSold` and a page that
      // computed it would print 2 where the truth is 0.
      seatsLeft: 0,
      status: 'guaranteed',
      priceOverrideMinor: 150000,
      guideId: null,
      guideName: null,
      waiting: 3,
      bookingClosesAt: '2027-01-07T10:00:00.000Z',
      version: 2,
    },
    {
      id: '019396aa-0000-7000-8000-0000000000d3',
      startDate: '2027-01-16',
      seats: 16,
      seatsSold: 0,
      seatsLeft: 0,
      status: 'closed',
      priceOverrideMinor: null,
      guideId: null,
      guideName: null,
      waiting: 1,
      bookingClosesAt: '2027-01-14T10:00:00.000Z',
      version: 5,
    },
  ],
};

export const WAITLIST: DepartureWaitlist = {
  departureId: '019396aa-0000-7000-8000-0000000000d2',
  startDate: '2027-01-09',
  entries: [
    {
      id: '019396aa-0000-7000-8000-0000000000e1',
      name: 'Amira Saleh',
      email: 'amira.saleh@example.com',
      phone: '+201001234567',
      pax: 2,
      locale: 'en',
      status: 'offered',
      joinedAt: '2026-12-20T09:00:00.000Z',
      offerExpiresAt: '2026-12-31T09:00:00.000Z',
    },
    {
      id: '019396aa-0000-7000-8000-0000000000e2',
      name: 'Dalia Fahmy',
      email: 'dalia.fahmy@example.com',
      phone: null,
      pax: 5,
      locale: 'ar',
      status: 'waiting',
      joinedAt: '2026-12-21T09:00:00.000Z',
      offerExpiresAt: null,
    },
    {
      id: '019396aa-0000-7000-8000-0000000000e3',
      name: 'Bassem Nagy',
      email: 'bassem.nagy@example.com',
      phone: null,
      pax: 2,
      locale: 'en',
      status: 'booked',
      joinedAt: '2026-12-22T09:00:00.000Z',
      offerExpiresAt: null,
    },
  ],
};

/**
 * The prices tab (`TP-58`): every rule switched on, a live deal, and terms that follow the company.
 *
 * The terms are **null on all three** on purpose — that is what twelve of the twelve seeded
 * programmes carry, and it is the state criterion 3 is about: the form has to show the company's
 * figures as placeholders rather than as values somebody chose.
 */
export const PRICING: ProgrammePricingSheet = {
  version: 1,
  programmeType: 'package',
  basePriceMinor: 138_000,
  currency: 'USD',
  pricing: {
    child: { on: true, ageFrom: 2, ageTo: 11, pct: 70 },
    single: { on: true, amountMinor: 18_000 },
    seasons: [{ from: '2027-07-01', to: '2027-08-31', pct: 30 }],
    tiers: [{ minPax: 4, pct: 10 }],
    vehicle: { on: false, amountMinor: 0, capacity: 4 },
  },
  deal: {
    offPct: 15,
    endsAt: '2027-02-01T21:59:00.000Z',
    rolling: false,
    seatLimit: 20,
    active: true,
  },
  terms: { depositPct: null, balanceDueDays: null, reminderDays: null },
  companyTerms: { depositPct: 20, balanceDueDays: 14, reminderDays: 3 },
};

/** What the server answers for two adults under `PRICING`, as the preview panel shows it. */
export const PREVIEW: QuotePreview = {
  currency: 'USD',
  listPriceMinor: 138_000,
  adultFullMinor: 138_000,
  adultMinor: 117_300,
  childMinor: 82_110,
  seasonPct: 0,
  tierPct: 0,
  dealOffPct: 15,
  perVehicle: false,
  vehicles: 0,
  tripMinor: 234_600,
  singleSupplementMinor: 0,
  totalMinor: 234_600,
  depositMinor: 46_920,
  balanceMinor: 187_680,
  balanceDueOn: '2027-01-18',
  depositPct: 20,
  balanceDueDays: 14,
};

import type {
  AdminProgramme,
  AdminProgrammeDay,
  AdminProgrammePhoto,
  AdminProgrammeListItem,
  AdminProgrammePolicy,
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
  cities: ['luxor', 'aswan'],
  itinerary: DAYS,
  policy: POLICY,
  photos: PHOTOS,
};

import type { AdminProgramme, AdminProgrammeListItem, ProgrammeTypeOption } from './api';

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
};

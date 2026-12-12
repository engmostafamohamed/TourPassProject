import { describe, expect, it } from 'vitest';

import {
  filtersFromParams,
  hasAnyFilter,
  paramsFromFilters,
  programmesHref,
  type ProgrammeFilters,
} from './filters';

describe('filters in the URL', () => {
  it('writes nothing when nothing is filtered', () => {
    expect(programmesHref({})).toBe('/programs');
    expect(hasAnyFilter({})).toBe(false);
  });

  it.each<ProgrammeFilters>([
    { type: 'day' },
    { city: 'aswan' },
    { minPrice: 100, maxPrice: 800 },
    { minNights: 2, maxNights: 10 },
    { search: 'Nile cruise' },
    { featured: true },
    { type: 'package', city: 'cairo', maxPrice: 600, search: 'pyramids' },
  ])('survives a round trip: %j', (filters) => {
    expect(filtersFromParams(paramsFromFilters(filters))).toEqual(filters);
  });

  it('drops a filter that cannot be read, rather than guessing', () => {
    const params = new URLSearchParams('minPrice=cheap&maxNights=-3&featured=maybe&city=');

    expect(filtersFromParams(params)).toEqual({});
  });

  it('reads the object shape a Next.js page receives, and its arrays', () => {
    expect(filtersFromParams({ type: 'day', city: ['aswan', 'luxor'], search: undefined })).toEqual({
      type: 'day',
      city: 'aswan',
    });
  });

  it('writes the keys in one order, so one set of filters is one URL', () => {
    const a = programmesHref({ city: 'cairo', type: 'day' });
    const b = programmesHref({ type: 'day', city: 'cairo' });

    expect(a).toBe(b);
    expect(a).toBe('/programs?type=day&city=cairo');
  });

  it('knows when something is filtered, which is what the empty state asks', () => {
    expect(hasAnyFilter({ city: 'aswan' })).toBe(true);
    expect(hasAnyFilter({ featured: false })).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';

import { daysFrom, nightsFrom } from './duration.mts';

describe('reading a trip length out of the prototype', () => {
  it.each([
    // Every `dur` string in seed-catalog.json, and what it should mean.
    ['11 days', 11],
    ['5 days', 5],
    ['4 days', 4],
    ['3 days', 3],
    ['2 days', 2],
    ['12 hours', 1],
    ['9 hours', 1],
    ['8 hours', 1],
    ['13 hours', 1],
  ])('%s is %i day(s)', (duration, days) => {
    expect(daysFrom(duration)).toBe(days);
  });

  it.each([
    ['Full day', 1],
    ['', 1],
    [undefined, 1],
    ['٣ أيام', 3],
    ['6 ساعات', 1],
  ])('handles %s', (duration, days) => {
    expect(daysFrom(duration as string | undefined)).toBe(days);
  });

  it('never reads an hour count as a day count, which is the bug this replaces', () => {
    expect(daysFrom('8 hours')).not.toBe(8);
    expect(daysFrom('13 hours')).not.toBe(13);
  });

  it.each([
    [11, 10],
    [1, 0],
    [0, 0],
  ])('%i days is %i nights', (days, nights) => {
    expect(nightsFrom(days)).toBe(nights);
  });
});

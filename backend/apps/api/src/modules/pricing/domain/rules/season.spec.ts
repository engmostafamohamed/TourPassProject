import { describe, expect, it } from 'vitest';

import { seasonFor, type Season } from './season.js';

const HIGH: Season = { from: '2026-12-20', to: '2027-01-05', pct: 25 };
const LOW: Season = { from: '2027-06-01', to: '2027-08-31', pct: -10 };
const SEASONS = [HIGH, LOW];

describe('seasonFor', () => {
  it('finds the season a date falls inside', () => {
    expect(seasonFor(SEASONS, '2026-12-28')).toBe(HIGH);
    expect(seasonFor(SEASONS, '2027-07-15')).toBe(LOW);
  });

  it('includes both ends', () => {
    expect(seasonFor(SEASONS, '2026-12-20')).toBe(HIGH);
    expect(seasonFor(SEASONS, '2027-01-05')).toBe(HIGH);
  });

  it('returns null a day either side', () => {
    expect(seasonFor(SEASONS, '2026-12-19')).toBeNull();
    expect(seasonFor(SEASONS, '2027-01-06')).toBeNull();
  });

  it('returns null when no date has been chosen', () => {
    expect(seasonFor(SEASONS, null)).toBeNull();
  });

  it('takes the first of two that overlap, rather than the kinder one', () => {
    const first: Season = { from: '2027-03-01', to: '2027-03-31', pct: 30 };
    const second: Season = { from: '2027-03-10', to: '2027-03-20', pct: -5 };
    expect(seasonFor([first, second], '2027-03-15')).toBe(first);
  });

  it('has no season to find when none is configured', () => {
    expect(seasonFor([], '2027-03-15')).toBeNull();
  });
});

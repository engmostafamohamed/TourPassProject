import { describe, expect, it } from 'vitest';

import { cairoDay, CAIRO_TIME_ZONE } from './cairo-time.js';

describe('cairoDay', () => {
  it('names the zone the product runs in', () => {
    expect(CAIRO_TIME_ZONE).toBe('Africa/Cairo');
  });

  it('reads an ordinary afternoon as its own day', () => {
    expect(cairoDay(new Date('2026-12-14T12:00:00.000Z'))).toBe('2026-12-14');
  });

  it('is already tomorrow in Cairo when it is still late evening in UTC', () => {
    // 23:00 UTC in winter is 01:00 the next day in Cairo, which is the two-hour window that
    // made a balance "due today" print as yesterday.
    expect(cairoDay(new Date('2026-12-13T23:00:00.000Z'))).toBe('2026-12-14');
  });

  it('is still the previous day just before the change', () => {
    expect(cairoDay(new Date('2026-12-13T21:59:59.000Z'))).toBe('2026-12-13');
  });

  it('follows summer time rather than assuming a fixed offset', () => {
    // +03:00 in July: 21:30 UTC is already the 16th in Cairo.
    expect(cairoDay(new Date('2027-07-15T21:30:00.000Z'))).toBe('2027-07-16');
    // +02:00 in January: the same clock time is still the 15th.
    expect(cairoDay(new Date('2027-01-15T21:30:00.000Z'))).toBe('2027-01-15');
  });

  it('crosses the end of a year', () => {
    expect(cairoDay(new Date('2026-12-31T22:30:00.000Z'))).toBe('2027-01-01');
  });
});

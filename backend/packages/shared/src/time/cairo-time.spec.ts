import { describe, expect, it } from 'vitest';

import { cairoDay, cairoDaysBetween, cairoDayStart, CAIRO_TIME_ZONE } from './cairo-time.js';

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

describe('cairoDayStart', () => {
  it('begins a winter day at 22:00 UTC the evening before', () => {
    expect(cairoDayStart('2027-01-15').toISOString()).toBe('2027-01-14T22:00:00.000Z');
  });

  it('begins a summer day an hour earlier, because Egypt keeps summer time again', () => {
    expect(cairoDayStart('2027-07-15').toISOString()).toBe('2027-07-14T21:00:00.000Z');
  });

  it('lands on the day it was asked for, every month of the year', () => {
    // The property that matters, and the one a fixed offset fails: whatever instant comes back,
    // Cairo must read it as that very day. Checked across both clock changes.
    for (let month = 1; month <= 12; month += 1) {
      const day = `2027-${String(month).padStart(2, '0')}-15`;
      expect(cairoDay(cairoDayStart(day))).toBe(day);
    }
  });

  it('lands on the day it was asked for on both sides of a clock change', () => {
    // Egypt moves on the last Friday of April and back on the last Thursday of October.
    for (const day of ['2027-04-29', '2027-04-30', '2027-05-01', '2027-10-27', '2027-10-28', '2027-10-29']) {
      expect(cairoDay(cairoDayStart(day))).toBe(day);
    }
  });

  it('refuses something that is not a calendar day', () => {
    expect(() => cairoDayStart('the second of January')).toThrow(RangeError);
  });
});

describe('cairoDaysBetween', () => {
  it('counts the days from one calendar day to another', () => {
    expect(cairoDaysBetween('2026-12-26', '2027-01-02')).toBe(7);
  });

  it('is zero on the day itself and negative once it has gone by', () => {
    expect(cairoDaysBetween('2027-01-02', '2027-01-02')).toBe(0);
    expect(cairoDaysBetween('2027-01-03', '2027-01-02')).toBe(-1);
  });

  it('is a whole number of days across a clock change', () => {
    // 24 calendar days, one of which is 23 hours long. Dividing elapsed milliseconds would
    // give 23.96 and floor to 23.
    expect(cairoDaysBetween('2027-04-20', '2027-05-14')).toBe(24);
  });
});

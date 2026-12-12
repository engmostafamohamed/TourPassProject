import { describe, expect, it } from 'vitest';

import {
  bookingClosesAt,
  isBlocked,
  isBookable,
  scheduledDates,
  startOfUtcDay,
  type Blackout,
  type Schedule,
} from './schedule.js';

const base: Schedule = {
  mode: 'weekly',
  weekdays: [6], // Saturday, the prototype's default for a package
  seatsPerDeparture: 16,
  cutoffHours: 48,
  runsFrom: null,
  runsUntil: null,
  horizonDays: 30,
  paused: false,
};

const utc = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`);
const FROM = utc('2027-03-01'); // a Monday

describe('which dates a schedule produces', () => {
  it('weekly gives only the chosen weekday', () => {
    const dates = scheduledDates(base, [], FROM);

    expect(dates.every((date) => date.getUTCDay() === 6)).toBe(true);
    expect(dates[0]?.toISOString().slice(0, 10)).toBe('2027-03-06');
  });

  it('weekly can run on several days', () => {
    const dates = scheduledDates({ ...base, weekdays: [1, 4] }, [], FROM);

    expect(new Set(dates.map((date) => date.getUTCDay()))).toEqual(new Set([1, 4]));
  });

  it('daily gives every day, including the day it starts from', () => {
    const dates = scheduledDates({ ...base, mode: 'daily', horizonDays: 6 }, [], FROM);

    expect(dates).toHaveLength(7);
    expect(dates[0]?.toISOString().slice(0, 10)).toBe('2027-03-01');
  });

  it.each(['request', 'dates'] as const)('%s generates nothing', (mode) => {
    // `request` is arranged by hand; `dates` are entered one at a time in the admin.
    expect(scheduledDates({ ...base, mode }, [], FROM)).toEqual([]);
  });

  it('stops at the horizon', () => {
    const dates = scheduledDates({ ...base, mode: 'daily', horizonDays: 10 }, [], FROM);

    expect(dates).toHaveLength(11);
  });

  it('skips a blackout', () => {
    const blackouts: Blackout[] = [{ fromDate: utc('2027-03-06'), toDate: utc('2027-03-20') }];
    const dates = scheduledDates(base, blackouts, FROM);

    expect(dates.map((d) => d.toISOString().slice(0, 10))).not.toContain('2027-03-06');
    expect(dates.map((d) => d.toISOString().slice(0, 10))).not.toContain('2027-03-13');
    expect(dates.map((d) => d.toISOString().slice(0, 10))).toContain('2027-03-27');
  });

  it('respects the season the programme runs in', () => {
    const schedule = {
      ...base,
      mode: 'daily' as const,
      runsFrom: utc('2027-03-05'),
      runsUntil: utc('2027-03-07'),
    };

    expect(scheduledDates(schedule, [], FROM).map((d) => d.toISOString().slice(0, 10))).toEqual([
      '2027-03-05',
      '2027-03-06',
      '2027-03-07',
    ]);
  });

  it('still generates while paused, because pausing is not deleting', () => {
    // Pausing stops a date being offered. It must not erase the schedule's dates, or
    // un-pausing would be a different programme.
    expect(scheduledDates({ ...base, paused: true }, [], FROM).length).toBeGreaterThan(0);
  });
});

describe('whether a date can still be booked', () => {
  const saturday = utc('2027-03-06');

  it('closes the cut-off before the date, not at midnight on it', () => {
    // 48 hours plus the prototype's own 4-hour offset.
    expect(bookingClosesAt(base, saturday).toISOString()).toBe('2027-03-03T20:00:00.000Z');
  });

  it('is bookable before the cut-off and not after it', () => {
    expect(isBookable(base, [], saturday, new Date('2027-03-03T19:59:00Z'))).toBe(true);
    expect(isBookable(base, [], saturday, new Date('2027-03-03T20:01:00Z'))).toBe(false);
  });

  it('is never bookable while the programme is paused', () => {
    expect(isBookable({ ...base, paused: true }, [], saturday, utc('2027-03-01'))).toBe(false);
  });

  it('is never bookable on a blacked-out date', () => {
    const blackouts = [{ fromDate: saturday, toDate: saturday }];

    expect(isBookable(base, blackouts, saturday, utc('2027-03-01'))).toBe(false);
    expect(isBlocked(base, blackouts, saturday)).toBe(true);
  });

  it('a day trip closes 12 hours ahead, as the prototype sets it', () => {
    expect(bookingClosesAt({ ...base, cutoffHours: 12 }, saturday).toISOString()).toBe(
      '2027-03-05T08:00:00.000Z',
    );
  });
});

describe('a calendar day', () => {
  it('drops the time, because a trip date is a date and not an instant', () => {
    expect(startOfUtcDay(new Date('2027-03-06T23:45:12Z')).toISOString()).toBe('2027-03-06T00:00:00.000Z');
  });
});

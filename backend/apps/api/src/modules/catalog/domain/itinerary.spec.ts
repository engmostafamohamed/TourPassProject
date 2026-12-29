import { describe, expect, it } from 'vitest';

import { DayLengthUnit as PrismaDayLengthUnit } from '../../../generated/prisma/enums.js';
import {
  DAY_LENGTH_UNITS,
  type DayEdits,
  dayFieldProblem,
  dayIsEmpty,
  dayProblem,
  MAX_PLANNED_DAYS,
  normalizeLength,
  plannedDays,
  START_TIME,
} from './itinerary.js';

const day = (edits: Partial<DayEdits> = {}): DayEdits => ({
  title: { en: '', ar: '' },
  body: null,
  whyWorthIt: null,
  thingsToDo: { en: [], ar: [] },
  placeSlug: null,
  startTime: null,
  length: null,
  lengthUnit: null,
  ...edits,
});

describe('TP-56 the day length unit', () => {
  // The guard `programme.spec.ts`, `booking.spec.ts` and `pricing-rules` already carry: a
  // hand-written copy of a database enum is the fault that shipped in TP-33.
  it('TP-56 holds exactly the units the database holds', () => {
    expect([...DAY_LENGTH_UNITS].sort()).toEqual(Object.values(PrismaDayLengthUnit).sort());
  });

  it('TP-56 has no unit for days, because a stop that spans days is a route stop', () => {
    expect(DAY_LENGTH_UNITS).not.toContain('days');
  });
});

describe('TP-56 whether a day says anything', () => {
  it('TP-56 treats a card with no words as empty, whatever details it carries', () => {
    // The place and the time describe nothing on their own, so this is a card somebody opened
    // and not a day of the trip.
    expect(
      dayIsEmpty(day({ placeSlug: 'pyramids', startTime: '08:30', length: 3, lengthUnit: 'hours' })),
    ).toBe(true);
  });

  it('TP-56 counts a day written only in Arabic', () => {
    expect(dayIsEmpty(day({ title: { en: '', ar: 'اليوم الأول' } }))).toBe(false);
  });

  it('TP-56 counts a day whose only words are things to do', () => {
    expect(dayIsEmpty(day({ thingsToDo: { en: ['Ride a felucca'], ar: [] } }))).toBe(false);
  });

  it('TP-56 does not count whitespace as words', () => {
    expect(dayIsEmpty(day({ title: { en: '   ', ar: '\n' }, body: { en: ' ', ar: '' } }))).toBe(true);
  });
});

describe('TP-56 what stops a day saving', () => {
  it('TP-56 accepts a day with a title and nothing else', () => {
    expect(dayProblem(day({ title: { en: 'Arrive in Cairo', ar: '' } }))).toBeNull();
  });

  it("TP-56 refuses a paragraph with no heading, which is the prototype's own peErrDayTitle", () => {
    expect(dayProblem(day({ body: { en: 'We drive to Giza.', ar: '' } }))).toBe('body_without_title');
  });

  it('TP-56 asks for the English title only, so a plan can be written before it is translated', () => {
    // D50: English is the language every text in this product has, and Arabic falls back to it.
    const translated = day({
      title: { en: 'Arrive in Cairo', ar: '' },
      body: { en: 'We drive to Giza.', ar: '' },
    });

    expect(dayProblem(translated)).toBeNull();
  });

  it('TP-56 refuses a start time that is not a 24-hour clock', () => {
    expect(dayProblem(day({ title: { en: 'A', ar: '' }, startTime: '8:30 am' }))).toBe('bad_start_time');
    expect(dayProblem(day({ title: { en: 'A', ar: '' }, startTime: '24:00' }))).toBe('bad_start_time');
    expect(dayProblem(day({ title: { en: 'A', ar: '' }, startTime: '08:60' }))).toBe('bad_start_time');
    expect(dayProblem(day({ title: { en: 'A', ar: '' }, startTime: '08:30' }))).toBeNull();
  });

  it('TP-56 refuses half a length', () => {
    const titled = { title: { en: 'A', ar: '' } };

    expect(dayProblem(day({ ...titled, length: 3 }))).toBe('length_without_unit');
    expect(dayProblem(day({ ...titled, lengthUnit: 'hours' }))).toBe('unit_without_length');
    expect(dayProblem(day({ ...titled, length: 0, lengthUnit: 'hours' }))).toBe('length_not_positive');
    expect(dayProblem(day({ ...titled, length: -2, lengthUnit: 'hours' }))).toBe('length_not_positive');
  });

  it('TP-56 names the control the message belongs beside', () => {
    // D51's one shape, and the path is a dotted path into the request body so the form can look
    // the control up by it.
    expect(dayFieldProblem('body_without_title', 2).fields[0]?.path).toBe('days.2.title.en');
    expect(dayFieldProblem('bad_start_time', 0).fields[0]?.path).toBe('days.0.startTime');
    expect(dayFieldProblem('unit_without_length', 4).fields[0]?.path).toBe('days.4.lengthUnit');
    expect(dayFieldProblem('too_many_days', 0).fields[0]?.path).toBe('days');
  });

  it('TP-56 carries the reason by name, so a page can say its own sentence', () => {
    const refusal = dayFieldProblem('bad_start_time', 1);

    expect(refusal.fields[0]?.reason).toBe('bad_start_time');
    expect(refusal.message).toContain('HH:MM');
  });
});

describe('TP-56 the length as the column can hold it', () => {
  it('TP-56 keeps a whole number of hours in hours', () => {
    expect(normalizeLength(4, 'hours')).toEqual({ length: 4, lengthUnit: 'hours' });
  });

  it('TP-56 turns a fraction of an hour into whole minutes', () => {
    // The prototype rounds a length to the half, so 2.5 hours is a value somebody really types,
    // and `length` is an Int.
    expect(normalizeLength(2.5, 'hours')).toEqual({ length: 150, lengthUnit: 'minutes' });
    expect(normalizeLength(0.5, 'hours')).toEqual({ length: 30, lengthUnit: 'minutes' });
  });

  it('TP-56 rounds minutes rather than storing a fraction of one', () => {
    expect(normalizeLength(90.4, 'minutes')).toEqual({ length: 90, lengthUnit: 'minutes' });
  });

  it('TP-56 clears both when either is missing', () => {
    expect(normalizeLength(3, null)).toEqual({ length: null, lengthUnit: null });
    expect(normalizeLength(null, 'hours')).toEqual({ length: null, lengthUnit: null });
  });
});

describe('TP-56 the plan as it will be stored', () => {
  it('TP-56 numbers the days from one', () => {
    const plan = plannedDays([
      day({ title: { en: 'Arrive', ar: '' } }),
      day({ title: { en: 'Giza', ar: '' } }),
      day({ title: { en: 'Fly home', ar: '' } }),
    ]);

    expect(plan.map((entry) => entry.dayNo)).toEqual([1, 2, 3]);
  });

  it('TP-56 renumbers after an empty card in the middle, leaving no gap', () => {
    // The guarantee the unique index needs: a plan that went from day 2 to day 4 would publish a
    // trip with a hole in it.
    const plan = plannedDays([
      day({ title: { en: 'Arrive', ar: '' } }),
      day(),
      day({ title: { en: 'Fly home', ar: '' } }),
    ]);

    expect(plan.map((entry) => [entry.dayNo, entry.title.en])).toEqual([
      [1, 'Arrive'],
      [2, 'Fly home'],
    ]);
  });

  it('TP-56 renumbers a reordered plan, so the position is what decides the day', () => {
    const plan = plannedDays([
      day({ title: { en: 'Giza', ar: '' } }),
      day({ title: { en: 'Arrive', ar: '' } }),
    ]);

    expect(plan.map((entry) => [entry.dayNo, entry.title.en])).toEqual([
      [1, 'Giza'],
      [2, 'Arrive'],
    ]);
  });

  it('TP-56 normalises each length on the way through', () => {
    const plan = plannedDays([day({ title: { en: 'Balloon', ar: '' }, length: 1.5, lengthUnit: 'hours' })]);

    expect(plan[0]).toMatchObject({ length: 90, lengthUnit: 'minutes' });
  });

  it('TP-56 keeps the neutral details on the day they were sent with', () => {
    const plan = plannedDays([
      day({ title: { en: 'Giza', ar: 'الجيزة' }, placeSlug: 'pyramids', startTime: '08:30' }),
    ]);

    expect(plan[0]).toMatchObject({ placeSlug: 'pyramids', startTime: '08:30', title: { ar: 'الجيزة' } });
  });
});

describe('TP-56 the bounds', () => {
  it('TP-56 caps the plan far past the longest trip anybody sells', () => {
    expect(MAX_PLANNED_DAYS).toBeGreaterThan(30);
  });

  it('TP-56 matches a start time against the whole string, not a part of it', () => {
    // An unanchored pattern would accept "at 08:30 sharp", which the column would then store.
    expect(START_TIME.test('x08:30')).toBe(false);
    expect(START_TIME.test('08:30x')).toBe(false);
  });
});

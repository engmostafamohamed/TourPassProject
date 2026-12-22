import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { GenerateDeparturesCommand } from '../../src/modules/availability/index.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `TP-97` — the departures a schedule calls for, and the blackouts that take them off the list.
 *
 * Two things are tested here that no unit test can reach, because both are claims about rows:
 *
 * 1. **The calendar refills itself.** Until this task the only thing that had ever created a
 *    `Departure` was `pnpm db:seed`. The horizon counts forward from today, so a seeded
 *    catalogue loses a date off the far end every midnight and gains nothing — 180 days after
 *    seeding, a package programme has no dates at all, and an empty list looks exactly like a
 *    programme that is fully booked.
 * 2. **A blacked-out date is not offered.** `blackout_periods` has had a table and an index
 *    since `TP-88` and **no reader anywhere**: `scheduledDates` and `isBookable` were both
 *    called with `[]`, so `isBlocked` was tested and never used.
 *
 * It builds its own programme and deletes it again. `backend-ci.yml` migrates an empty database
 * and never seeds it, so an integration test that reads a seeded row is green only on the
 * machine it was written on.
 */

const DEPARTURES = (slug: string): string => `/api/v1/website/programmes/${slug}/departures`;

const DAY_MS = 86_400_000;
const SEATS = 9;
/** Short enough that the whole window can be asserted date by date. */
const HORIZON_DAYS = 10;

const slug = `tp97-generation-${Date.now().toString(36)}`;

let api: TestApi;
let generate: GenerateDeparturesCommand;
let programmeId: string;

/** A calendar day `days` from now, in UTC: a trip date is a date, not an instant (D12). */
function dayFromNow(days: number): Date {
  const day = new Date(Date.now() + days * DAY_MS);

  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
}

const isoOf = (date: Date): string => date.toISOString().slice(0, 10);
const today = dayFromNow(0);

/**
 * The clock every assertion is measured from, and it is **not** `new Date()`.
 *
 * Noon rather than the moment the suite runs: a 12-hour cut-off measured from a real "now" after
 * midday would close tomorrow's departure, and the test would pass or fail by the hour it was
 * started. The date is today's, so the window it generates is the real one.
 */
const noonToday = new Date(`${isoOf(today)}T12:00:00.000Z`);

const datesIn = (from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_unused, step) => isoOf(dayFromNow(from + step)));

async function storedDates(): Promise<string[]> {
  const rows = await api.prisma.departure.findMany({
    where: { programmeId },
    orderBy: { startDate: 'asc' },
    select: { startDate: true },
  });

  return rows.map((row) => isoOf(row.startDate));
}

beforeAll(async () => {
  api = await startApi();
  generate = api.get(GenerateDeparturesCommand);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  // Created with **no departures at all**, which is the state this task exists to fix: a
  // published programme whose schedule says it runs daily, and a calendar with nothing in it.
  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'A trip whose calendar fills itself', ar: 'رحلة تملأ تقويمها' },
      days: 1,
      nights: 0,
      basePriceMinor: 10_000,
      currency: 'USD',
      schedule: {
        create: { mode: 'daily', seatsPerDeparture: SEATS, cutoffHours: 12, horizonDays: HORIZON_DAYS },
      },
    },
    select: { id: true },
  });

  programmeId = programme.id;
});

afterAll(async () => {
  if (programmeId) {
    // Departures first: `departures` is `ON DELETE RESTRICT` from the programme, which this
    // project has now learnt which end cascades from three times.
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.blackoutPeriod.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }

  await api.close();
});

describe('TP-97 a schedule fills its own calendar', () => {
  it('TP-97 creates a departure for every date the schedule calls for', async () => {
    expect(await storedDates()).toEqual([]);

    const result = await generate.run(noonToday, slug);

    // Today plus the horizon: `scheduledDates` includes the day it counts from, which is why a
    // 10-day horizon is 11 dates and not 10.
    expect(result.created).toBe(HORIZON_DAYS + 1);
    expect(await storedDates()).toEqual(datesIn(0, HORIZON_DAYS));
  });

  it('TP-97 creates nothing the second time, because the dates are already there', async () => {
    const result = await generate.run(noonToday, slug);

    expect(result.created).toBe(0);
    expect(await storedDates()).toHaveLength(HORIZON_DAYS + 1);
  });

  it('TP-97 fills the far end as the horizon rolls forward', async () => {
    // One day later. The window has moved by a day, so exactly one new date is wanted — and this
    // is the whole reason the job exists: without it the catalogue only ever gets shorter.
    const tomorrow = new Date(noonToday.getTime() + DAY_MS);
    const result = await generate.run(tomorrow, slug);

    expect(result.created).toBe(1);
    expect(await storedDates()).toEqual(datesIn(0, HORIZON_DAYS + 1));
  });

  it('TP-97 leaves a sold departure exactly as it is', async () => {
    const busy = dayFromNow(2);
    await api.prisma.departure.update({
      where: { programmeId_startDate: { programmeId, startDate: busy } },
      data: { seatsSold: 4, status: 'guaranteed', priceOverrideMinor: 12_345 },
    });

    await generate.run(noonToday, slug);

    const row = await api.prisma.departure.findUniqueOrThrow({
      where: { programmeId_startDate: { programmeId, startDate: busy } },
      select: { seatsSold: true, status: true, priceOverrideMinor: true },
    });

    // It only ever adds. By the time it runs again a row may carry seats somebody paid for, a
    // guide, a price the team set or a status they chose, and none of that is a job's to undo.
    expect(row).toEqual({ seatsSold: 4, status: 'guaranteed', priceOverrideMinor: 12_345 });
  });
});

describe('TP-97 a blackout takes a date off the list', () => {
  const blackoutStart = dayFromNow(5);
  const blackoutEnd = dayFromNow(6);

  beforeAll(async () => {
    await api.prisma.blackoutPeriod.create({
      data: { programmeId, fromDate: blackoutStart, toDate: blackoutEnd, reason: 'TP-97' },
    });
  });

  it('TP-97 generates no new date inside the blackout', async () => {
    // The dates already exist from the first describe, so this is asserted on a fresh programme
    // window: clear them, generate again, and the blacked-out days are simply never created.
    await api.prisma.departure.deleteMany({ where: { programmeId } });

    const result = await generate.run(noonToday, slug);

    const wanted = datesIn(0, HORIZON_DAYS).filter(
      (date) => date !== isoOf(blackoutStart) && date !== isoOf(blackoutEnd),
    );
    expect(await storedDates()).toEqual(wanted);
    expect(result.created).toBe(wanted.length);
  });

  it('TP-97 stops offering a date that was already stored when the blackout arrived', async () => {
    // The row is **not** deleted: it may already carry a booking, and removing a date somebody
    // holds a seat on is an admin action with a customer to answer for. It stops being offered.
    await api.prisma.departure.create({
      data: { programmeId, startDate: blackoutStart, seats: SEATS },
    });

    const reply = await api.browser().call<{ items: { date: string }[] }>(DEPARTURES(slug));

    expect(reply.status).toBe(200);
    expect(await storedDates()).toContain(isoOf(blackoutStart));
    expect(reply.body.items.map((item) => item.date)).not.toContain(isoOf(blackoutStart));
  });
});

describe('TP-97 what it will not generate for', () => {
  it('TP-97 ignores a programme with no schedule row', async () => {
    const type = await api.prisma.programmeType.findUniqueOrThrow({ where: { code: 'day' } });
    const draft = await api.prisma.programme.create({
      data: {
        slug: `${slug}-draft`,
        typeId: type.id,
        status: 'draft',
        title: { en: 'Nobody has said when this runs', ar: 'لم يُحدَّد موعدها' },
        days: 1,
        nights: 0,
        basePriceMinor: 10_000,
        currency: 'USD',
      },
      select: { id: true },
    });

    try {
      // A programme with no schedule still *has* defaults — `scheduleFrom(null, …)` answers —
      // but nobody has said it departs at all, and filling a draft's calendar with 60 dates
      // nobody chose is the admin's decision, not this job's.
      const result = await generate.run(noonToday, `${slug}-draft`);

      expect(result.programmesRead).toBe(0);
      expect(result.created).toBe(0);
      expect(await api.prisma.departure.count({ where: { programmeId: draft.id } })).toBe(0);
    } finally {
      await api.prisma.programme.delete({ where: { id: draft.id } });
    }
  });
});

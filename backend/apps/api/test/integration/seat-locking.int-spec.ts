import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { TakeSeatsCommand } from '../../src/modules/availability/index.js';
import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * Seat locking (`TP-99`).
 *
 * *"Done when: `SELECT … FOR UPDATE` on the departure; an integration test books the last seat
 * twice at once and only one succeeds."* That sentence cannot be honoured by a unit test at all —
 * two transactions racing for one row is the thing being tested, and a fake Prisma has no rows
 * and no locks to race for.
 *
 * **This is the defect the whole stored-`Departure` design exists to prevent.** The prototype
 * computes its dates on every page load (`pxDepartures`) and has no row to lock, so two people
 * can book the last seat at the same moment and both succeed, and nothing notices until a guide
 * counts heads at the airport.
 *
 * The command is reached through `api.get` rather than an endpoint, because `TP-41` is what will
 * wrap it in a booking and there is no `POST /bookings` yet. Everything else is real: the real
 * provider, real transactions, real `FOR UPDATE`, a real PostgreSQL.
 */

const run = Date.now().toString(36);
const slug = `tp99-seats-${run}`;

/** Small on purpose: two travellers wanting two seats each is one too many for three. */
const SEATS = 3;

let api: TestApi;
let takeSeats: TakeSeatsCommand;
let programmeId: string;
let departureId: string;

const DAY_MS = 86_400_000;

beforeAll(async () => {
  api = await startApi();
  takeSeats = api.get(TakeSeatsCommand);

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'day' },
    update: {},
    create: { code: 'day', name: { en: 'Day trip', ar: 'رحلة يوم' } },
  });

  const day = new Date(Date.now() + 10 * DAY_MS);
  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
      days: 1,
      nights: 0,
      basePriceMinor: 10_000,
      currency: 'USD',
      departures: {
        create: {
          startDate: new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())),
          seats: SEATS,
          seatsSold: 0,
        },
      },
    },
    select: { id: true, departures: { select: { id: true } } },
  });

  programmeId = programme.id;
  departureId = programme.departures[0]?.id ?? '';
});

/** Every test starts from an empty coach, whatever the one before it sold. */
beforeEach(async () => {
  await api.prisma.departure.update({
    where: { id: departureId },
    data: { seatsSold: 0, status: 'open' },
  });
});

afterAll(async () => {
  if (programmeId) {
    await api.prisma.departure.deleteMany({ where: { programmeId } });
    await api.prisma.programme.delete({ where: { id: programmeId } });
  }

  await api.close();
});

const seatsSold = async (): Promise<number> =>
  (
    await api.prisma.departure.findUniqueOrThrow({
      where: { id: departureId },
      select: { seatsSold: true },
    })
  ).seatsSold;

/** One booking's worth of work, in its own transaction, exactly as `TP-41` will run it. */
const book = async (seats: number): Promise<void> =>
  api.prisma.$transaction(async (tx) => {
    await takeSeats.run(tx, departureId, seats);
  });

describe('TP-99 taking seats', () => {
  it('TP-99 takes the seats asked for', async () => {
    await book(2);

    expect(await seatsSold()).toBe(2);
  });

  it('TP-99 refuses more seats than the departure has', async () => {
    await expect(book(SEATS + 1)).rejects.toMatchObject({ code: 'DEPARTURE_FULL' });
    expect(await seatsSold()).toBe(0);
  });

  it('TP-99 refuses the seats that are gone, not the ones that are left', async () => {
    await book(2);

    // One seat left and two wanted. The message carries both numbers so a page can say which.
    await expect(book(2)).rejects.toMatchObject({
      code: 'DEPARTURE_FULL',
      details: { seatsLeft: 1, wanted: 2 },
    });
    expect(await seatsSold()).toBe(2);
  });

  it('TP-99 refuses a closed departure before it looks at the seats', async () => {
    await api.prisma.departure.update({ where: { id: departureId }, data: { status: 'closed' } });

    // Not `DEPARTURE_FULL`: a visitor told "full" asks when the next one is, while one told the
    // date is closed knows the trip is not running that day at all.
    await expect(book(1)).rejects.toMatchObject({ code: 'DEPARTURE_CLOSED' });
  });

  it('TP-99 refuses a departure that does not exist', async () => {
    await expect(
      api.prisma.$transaction(async (tx) => {
        await takeSeats.run(tx, '00000000-0000-7000-8000-000000000000', 1);
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('TP-99 refuses a booking for no seats at all', async () => {
    await expect(book(0)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});

describe('TP-99 two people booking the last seat at the same moment', () => {
  it('TP-99 sells it once, and the other is told the departure is full', async () => {
    // The sentence on the issue, made executable — and **run twelve times**, because once is not
    // a test. Checked by deleting `FOR UPDATE`: a single pair of racers passed against the
    // unlocked command on three runs out of three, because the losing interleaving is narrow and
    // `increment` takes a write lock of its own, so the *count* survives even when the *check*
    // does not. Twelve rounds fail every time. The criterion as written would have passed a
    // command with no lock in it at all.
    for (let round = 0; round < 12; round += 1) {
      await api.prisma.departure.update({
        where: { id: departureId },
        data: { seatsSold: SEATS - 1 },
      });

      const results = await Promise.allSettled([book(1), book(1)]);
      const lost = results.filter((result) => result.status === 'rejected');

      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      expect(lost).toHaveLength(1);
      expect((lost[0] as PromiseRejectedResult).reason).toMatchObject({ code: 'DEPARTURE_FULL' });

      // The number that matters: the coach is full, not oversold.
      expect(await seatsSold()).toBe(SEATS);
    }
  });

  it('TP-99 never oversells, however many try at once', async () => {
    // Six bookings of one seat on a coach of three. Without the lock every one of them reads
    // `seatsSold = 0`, every one of them writes 1, and six people are sold three seats.
    const results = await Promise.allSettled([1, 1, 1, 1, 1, 1].map((seats) => book(seats)));

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(SEATS);
    expect(await seatsSold()).toBe(SEATS);
  });

  it('TP-99 lets two groups through when there is room for both', async () => {
    const results = await Promise.allSettled([book(1), book(2)]);

    expect(results.every((result) => result.status === 'fulfilled')).toBe(true);
    expect(await seatsSold()).toBe(SEATS);
  });
});

describe('TP-99 giving seats back', () => {
  it('TP-99 releases the seats a cancelled booking held', async () => {
    await book(2);
    await api.prisma.$transaction(async (tx) => {
      await takeSeats.release(tx, departureId, 2);
    });

    expect(await seatsSold()).toBe(0);
  });

  it('TP-99 never leaves a row saying fewer than none are sold', async () => {
    // Every later `seatsLeft` reads from this column, so a negative is worse than an undercount.
    await book(1);
    await api.prisma.$transaction(async (tx) => {
      await takeSeats.release(tx, departureId, 5);
    });

    expect(await seatsSold()).toBe(0);
  });

  it('TP-99 frees the seat for somebody else', async () => {
    await book(SEATS);
    await expect(book(1)).rejects.toMatchObject({ code: 'DEPARTURE_FULL' });

    await api.prisma.$transaction(async (tx) => {
      await takeSeats.release(tx, departureId, 1);
    });

    await expect(book(1)).resolves.toBeUndefined();
    expect(await seatsSold()).toBe(SEATS);
  });
});

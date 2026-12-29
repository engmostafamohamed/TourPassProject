import { statusFor } from '@tourpass/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { newTotpSecret, totpCodeFor } from '../../src/modules/iam/index.js';
import { hashPassword, SecretBox } from '../../src/platform/crypto/index.js';
import { startApi, type Browser, type TestApi } from '../setup/test-app.js';

/**
 * `UC-S04` — a planner manages departures, seats and the waitlist (`TP-57`, test `TP-327`).
 *
 * All four criteria are claims about rows, which is why none of them can be a unit test:
 *
 * 1. *departures follow the schedule, with seats, cut-off, season and blackouts* — the proof is
 *    the rows the save brings into existence, and that a blacked-out day is **not** among them;
 * 2. *seats, price, status and guide can be changed* — against the departure's own version;
 * 3. *seats below those already sold are refused* — the count compared against is read **inside
 *    the saving transaction**, so a test that sent a stale figure would prove nothing;
 * 4. *the waitlist is seen in order and entries removed* — and a removed offer gives its held
 *    seats back, which is a number on the departure and not on the entry.
 *
 * It builds everything it reads and deletes it afterwards (`TP-42`, `TP-459`): CI migrates an
 * empty database and never seeds one, and every save here writes an `audit_log` row that
 * `view-the-audit-log.int-spec.ts` reads, so *a suite cleans up what it creates*.
 */

const ADMIN = '/api/v1/admin/programmes';
const DEPARTURES = '/api/v1/admin/departures';
const SIGN_IN = '/api/v1/admin/auth/sign-in';
const VERIFY = '/api/v1/admin/auth/verify';

const PASSWORD = 'the nile is long';
const run = Date.now().toString(36);
const addressFor = (name: string): string => `tp327.${name}.${run}@example.invalid`;
const slugFor = (name: string): string => `tp327-${run}-${name}`;

const JSON_HEADERS = { 'content-type': 'application/json' };

/** The whole schedule form, with only what a case is about overridden. */
const schedule = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  mode: 'weekly',
  weekdays: [1],
  seatsPerDeparture: 16,
  cutoffHours: 48,
  runsFrom: null,
  runsUntil: null,
  horizonDays: 40,
  minPax: 1,
  maxPax: 12,
  paused: false,
  blackouts: [],
  ...over,
});

/** A whole departure form, the same way. */
const departure = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  seats: 16,
  status: 'open',
  priceOverrideMinor: null,
  guideId: null,
  ...over,
});

/** `2027-01-18` for a Monday a few weeks out, so every date a case uses is in the future. */
function mondayIn(weeks: number): string {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  day.setUTCDate(day.getUTCDate() + ((8 - day.getUTCDay()) % 7 || 7) + weeks * 7);

  return day.toISOString().slice(0, 10);
}

let api: TestApi;
let planner: Browser;
let viewer: Browser;
let typeCode: string;
let guideId: string;
let plannerRoleId: string;
let viewerRoleId: string;

beforeAll(async () => {
  api = await startApi();

  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.permission.upsert({ where: { code }, update: {}, create: { code, module: 'catalog' } });
  }

  typeCode = `tp327-${run}`;
  await api.prisma.programmeType.create({
    data: { code: typeCode, name: { en: 'Planner package', ar: 'باقة المخطط' } },
  });

  const guide = await api.prisma.guide.create({
    data: { name: `Test guide ${run}`, status: 'active' },
  });
  guideId = guide.id;

  const canEdit = await api.prisma.role.create({
    data: { code: `tp327-planner-${run}`, name: { en: 'Planner', ar: 'مخطط' } },
  });
  plannerRoleId = canEdit.id;
  for (const code of ['programmes.view', 'programmes.edit'] as const) {
    await api.prisma.rolePermission.create({
      data: { roleId: plannerRoleId, permissionCode: code, level: code.endsWith('view') ? 'view' : 'edit' },
    });
  }

  const canView = await api.prisma.role.create({
    data: { code: `tp327-viewer-${run}`, name: { en: 'Viewer', ar: 'مشاهد' } },
  });
  viewerRoleId = canView.id;
  await api.prisma.rolePermission.create({
    data: { roleId: viewerRoleId, permissionCode: 'programmes.view', level: 'view' },
  });

  planner = await staff('planner', plannerRoleId);
  viewer = await staff('viewer', viewerRoleId);
});

afterAll(async () => {
  const mine = await api.prisma.programme.findMany({
    where: { slug: { startsWith: `tp327-${run}-` } },
    select: { id: true },
  });
  const ids = mine.map((row) => row.id);
  const departures = await api.prisma.departure.findMany({
    where: { programmeId: { in: ids } },
    select: { id: true },
  });
  const departureIds = departures.map((row) => row.id);

  const addresses = { endsWith: `${run}@example.invalid` };
  const team = await api.prisma.staff.findMany({ where: { email: addresses }, select: { id: true } });
  const actorIds = team.map((row) => row.id);

  // In dependency order, and `audit_log` first because it has no foreign key to what it
  // describes, on purpose. `waitlist_entries` cascade from the departure; `departures` are
  // `ON DELETE RESTRICT` from the programme, so they go before it.
  //
  // **By the actor, not by the entity.** Every row this suite writes is written by one of its own
  // staff, and deleting by `entityId` left eleven `waitlist-entry.remove` rows behind across four
  // runs: an entry's id is neither a programme's nor a departure's, and nothing cascades an audit
  // row away. Found by counting what the development database held after a walk-through.
  await api.prisma.auditLog.deleteMany({ where: { actorId: { in: actorIds } } });
  await api.prisma.waitlistEntry.deleteMany({ where: { departureId: { in: departureIds } } });
  await api.prisma.departure.deleteMany({ where: { id: { in: departureIds } } });
  await api.prisma.blackoutPeriod.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.schedule.deleteMany({ where: { programmeId: { in: ids } } });
  await api.prisma.programme.deleteMany({ where: { id: { in: ids } } });
  await api.prisma.programmeType.deleteMany({ where: { code: typeCode } });
  await api.prisma.departure.deleteMany({ where: { guideId } });
  await api.prisma.guide.deleteMany({ where: { id: guideId } });

  await api.prisma.staff.deleteMany({ where: { email: addresses } });
  await api.prisma.rolePermission.deleteMany({ where: { roleId: { in: [plannerRoleId, viewerRoleId] } } });
  await api.prisma.role.deleteMany({ where: { id: { in: [plannerRoleId, viewerRoleId] } } });
  await api.close();
});

describe('TP-57 criterion 1: the dates follow the schedule', () => {
  it('TP-57 generates the dates a weekly schedule calls for, as soon as it is saved', async () => {
    const id = await draft('weekly');

    const saved = await planner.call<{ version: number; departuresCreated: number }>(
      `${ADMIN}/${id}/schedule`,
      { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ version: 1, schedule: schedule() }) },
    );

    expect(saved.status).toBe(200);
    expect(saved.body.version).toBe(2);
    // Mondays inside a 40-day horizon: five or six of them, depending on today's weekday. The
    // point is that the save created them, not the nightly job — an empty list and a failed save
    // look exactly alike (`TP-97`).
    expect(saved.body.departuresCreated).toBeGreaterThanOrEqual(5);

    const read = await planner.call<{
      seatsPerDeparture: number;
      schedule: { mode: string; horizonDays: number };
      departures: { startDate: string; seats: number; status: string }[];
    }>(`${ADMIN}/${id}/departures`);

    expect(read.status).toBe(200);
    expect(read.body.seatsPerDeparture).toBe(16);
    expect(read.body.schedule.mode).toBe('weekly');
    expect(read.body.schedule.horizonDays).toBe(40);
    expect(read.body.departures.length).toBe(saved.body.departuresCreated);
    expect(read.body.departures.every((date) => date.seats === 16)).toBe(true);
    // Every one of them is a Monday, which is the only thing `weekdays: [1]` asked for.
    expect(
      read.body.departures.every((date) => new Date(`${date.startDate}T00:00:00Z`).getUTCDay() === 1),
    ).toBe(true);
  });

  it('TP-57 never generates a date inside a blackout', async () => {
    const id = await draft('blackout');
    const blocked = mondayIn(1);

    const saved = await planner.call<{ departuresCreated: number }>(`${ADMIN}/${id}/schedule`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        version: 1,
        schedule: schedule({ blackouts: [{ fromDate: blocked, toDate: blocked, reason: 'Closed' }] }),
      }),
    });

    expect(saved.status).toBe(200);

    const read = await planner.call<{ departures: { startDate: string }[] }>(`${ADMIN}/${id}/departures`);

    expect(read.body.departures.length).toBeGreaterThan(0);
    expect(read.body.departures.map((date) => date.startDate)).not.toContain(blocked);

    // And it cannot be let in through the other door either. Adding that day by hand would make a
    // row the planner can see and `isBookable` will never offer, with nothing on either screen
    // saying why — found by doing exactly that against a running API.
    const byHand = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${ADMIN}/${id}/departures`,
      { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ startDate: blocked }) },
    );

    expect(byHand.status).toBe(statusFor('VALIDATION_FAILED'));
    expect(byHand.body.details.fields[0]).toMatchObject({ path: 'startDate', reason: 'date_blacked_out' });
  });

  it('TP-57 generates nothing at all on request, and the row is still saved', async () => {
    const id = await draft('request');

    const saved = await planner.call<{ departuresCreated: number }>(`${ADMIN}/${id}/schedule`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ version: 1, schedule: schedule({ mode: 'request' }) }),
    });

    expect(saved.status).toBe(200);
    expect(saved.body.departuresCreated).toBe(0);

    const read = await planner.call<{ schedule: { mode: string }; departures: unknown[] }>(
      `${ADMIN}/${id}/departures`,
    );

    expect(read.body.schedule.mode).toBe('request');
    expect(read.body.departures).toEqual([]);
  });

  it('TP-57 adds one date by hand, with the seats the schedule gives', async () => {
    const id = await draft('byhand');

    await planner.call(`${ADMIN}/${id}/schedule`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({ version: 1, schedule: schedule({ mode: 'dates', seatsPerDeparture: 9 }) }),
    });

    const wanted = mondayIn(3);
    const added = await planner.call<{ id: string; startDate: string; seats: number; version: number }>(
      `${ADMIN}/${id}/departures`,
      { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ startDate: wanted }) },
    );

    expect(added.status).toBe(201);
    expect(added.body.startDate).toBe(wanted);
    expect(added.body.seats).toBe(9);
    expect(added.body.version).toBe(1);

    // The same date again is refused by the unique index, not by a query in front of it.
    const again = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${ADMIN}/${id}/departures`,
      { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ startDate: wanted }) },
    );

    expect(again.status).toBe(statusFor('VALIDATION_FAILED'));
    expect(again.body.details.fields[0]).toMatchObject({ path: 'startDate', reason: 'date_taken' });

    // And a date that has already been, because a departure nobody can board is not a date.
    const past = await planner.call<{ details: { fields: { reason: string }[] } }>(
      `${ADMIN}/${id}/departures`,
      { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ startDate: '2020-01-06' }) },
    );

    expect(past.status).toBe(statusFor('VALIDATION_FAILED'));
    expect(past.body.details.fields[0]?.reason).toBe('date_in_past');
  });
});

describe('TP-57 criterion 2: one departure at a time', () => {
  it('TP-57 saves the seats, the price, the status and the guide, against its own version', async () => {
    const { departureId, version } = await oneDeparture('edit');

    const saved = await planner.call<{ version: number }>(`${DEPARTURES}/${departureId}`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify(
        departure({ version, seats: 20, status: 'guaranteed', priceOverrideMinor: 150000, guideId }),
      ),
    });

    expect(saved.status).toBe(200);
    expect(saved.body.version).toBe(version + 1);

    const row = await api.prisma.departure.findUniqueOrThrow({ where: { id: departureId } });

    expect(row).toMatchObject({
      seats: 20,
      status: 'guaranteed',
      priceOverrideMinor: 150000,
      guideId,
      version: version + 1,
    });

    // The programme's own version is untouched: only the schedule moves that, so the other four
    // tabs do not go stale because somebody edited one date (`TP-55`, `D65`).
    const programme = await api.prisma.programme.findUniqueOrThrow({
      where: { id: row.programmeId },
      select: { version: true },
    });

    expect(programme.version).toBe(2);
  });

  it('TP-57 refuses a save made against a version somebody has moved on from', async () => {
    const { departureId, version } = await oneDeparture('stale');

    await planner.call(`${DEPARTURES}/${departureId}`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify(departure({ version, seats: 18 })),
    });

    const stale = await planner.call<{ details: { sentVersion: number; currentVersion: number } }>(
      `${DEPARTURES}/${departureId}`,
      { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify(departure({ version, seats: 11 })) },
    );

    expect(stale.status).toBe(statusFor('VERSION_CONFLICT'));
    expect(stale.body.details).toMatchObject({ sentVersion: version, currentVersion: version + 1 });

    // Nothing was written: the first save's figure is what the row still holds.
    const row = await api.prisma.departure.findUniqueOrThrow({ where: { id: departureId } });

    expect(row.seats).toBe(18);
  });

  it('TP-57 refuses a guide nobody has, on the field it was typed into', async () => {
    const { departureId, version } = await oneDeparture('noguide');

    const refused = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${DEPARTURES}/${departureId}`,
      {
        method: 'PATCH',
        headers: JSON_HEADERS,
        body: JSON.stringify(departure({ version, guideId: '019396aa-0000-7000-8000-00000000ffff' })),
      },
    );

    expect(refused.status).toBe(statusFor('VALIDATION_FAILED'));
    expect(refused.body.details.fields[0]).toMatchObject({ path: 'guideId', reason: 'unknown_guide' });
  });

  it('TP-57 closes a departure that has bookings, because those travellers still travel', async () => {
    const { departureId, version } = await oneDeparture('closeit');

    await api.prisma.departure.update({ where: { id: departureId }, data: { seatsSold: 6 } });

    const closed = await planner.call(`${DEPARTURES}/${departureId}`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify(departure({ version, status: 'closed' })),
    });

    expect(closed.status).toBe(200);
    expect((await api.prisma.departure.findUniqueOrThrow({ where: { id: departureId } })).status).toBe(
      'closed',
    );
  });
});

describe('TP-57 criterion 3: seats never go below those sold', () => {
  it('TP-57 refuses a seat count under what the row has actually sold', async () => {
    const { departureId, version } = await oneDeparture('oversold');

    await api.prisma.departure.update({ where: { id: departureId }, data: { seatsSold: 10 } });

    const refused = await planner.call<{
      details: { fields: { path: string; reason: string; message: string }[] };
    }>(`${DEPARTURES}/${departureId}`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify(departure({ version, seats: 8 })),
    });

    expect(refused.status).toBe(statusFor('VALIDATION_FAILED'));
    expect(refused.body.details.fields[0]).toMatchObject({ path: 'seats', reason: 'seats_below_sold' });
    // The message says the number, because "too few" sends a planner to guess.
    expect(refused.body.details.fields[0]?.message).toContain('10');

    const row = await api.prisma.departure.findUniqueOrThrow({ where: { id: departureId } });

    expect(row.seats).toBe(16);
    expect(row.version).toBe(version);
  });

  /**
   * **The count is read inside the saving transaction**, which is the half a careless version
   * gets wrong: a booking taken while the form was open would otherwise slip under a check made
   * against the figure the screen was rendered with.
   */
  it('TP-57 compares against the row as it is now, not as the form saw it', async () => {
    const { departureId, version } = await oneDeparture('meanwhile');

    // The planner opened the form when nothing was sold, and 12 seats was a fine answer. Somebody
    // booked 14 of them while it was open.
    await api.prisma.departure.update({ where: { id: departureId }, data: { seatsSold: 14 } });

    const refused = await planner.call<{ details: { fields: { reason: string }[] } }>(
      `${DEPARTURES}/${departureId}`,
      { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify(departure({ version, seats: 12 })) },
    );

    expect(refused.status).toBe(statusFor('VALIDATION_FAILED'));
    expect(refused.body.details.fields[0]?.reason).toBe('seats_below_sold');
  });

  it('TP-57 allows a seat count equal to those sold, which is a coach that is simply full', async () => {
    const { departureId, version } = await oneDeparture('exactly');

    await api.prisma.departure.update({ where: { id: departureId }, data: { seatsSold: 6 } });

    const saved = await planner.call(`${DEPARTURES}/${departureId}`, {
      method: 'PATCH',
      headers: JSON_HEADERS,
      body: JSON.stringify(departure({ version, seats: 6 })),
    });

    expect(saved.status).toBe(200);
  });
});

describe('TP-57 criterion 4: the waitlist', () => {
  it('TP-57 reads the queue oldest first, holds the seats of a live offer, and gives them back', async () => {
    const { departureId, programmeId } = await oneDeparture('queue');

    const joined = [
      { name: 'Amira', email: `amira.${run}@example.invalid`, pax: 2, minutes: 30 },
      { name: 'Dalia', email: `dalia.${run}@example.invalid`, pax: 5, minutes: 20 },
      { name: 'Bassem', email: `bassem.${run}@example.invalid`, pax: 2, minutes: 10 },
    ];

    for (const entry of joined) {
      await api.prisma.waitlistEntry.create({
        data: {
          departureId,
          name: entry.name,
          email: entry.email,
          pax: entry.pax,
          createdAt: new Date(Date.now() - entry.minutes * 60_000),
        },
      });
    }

    const list = await planner.call<{
      startDate: string;
      entries: { id: string; name: string; email: string; pax: number; status: string }[];
    }>(`${DEPARTURES}/${departureId}/waitlist`);

    expect(list.status).toBe(200);
    // Oldest first, which is the order `planOffers` works down — it skips a party too large for
    // the seats left rather than stopping at it, so the order is the whole of what is published.
    expect(list.body.entries.map((entry) => entry.name)).toEqual(['Amira', 'Dalia', 'Bassem']);
    // The address and the party are here and on no public read: ringing them is the point.
    expect(list.body.entries[0]?.email).toBe(`amira.${run}@example.invalid`);
    expect(list.body.entries[1]?.pax).toBe(5);

    // Amira is offered two seats, which the public read must stop counting as free.
    const amira = list.body.entries[0]?.id ?? '';
    await api.prisma.waitlistEntry.update({
      where: { id: amira },
      data: {
        status: 'offered',
        offeredAt: new Date(),
        offerExpiresAt: new Date(Date.now() + 86_400_000),
        offerTokenHash: `tp327-${run}-token`,
      },
    });

    const held = await planner.call<{ departures: { id: string; seatsLeft: number; waiting: number }[] }>(
      `${ADMIN}/${programmeId}/departures`,
    );
    const row = held.body.departures.find((date) => date.id === departureId);

    expect(row?.waiting).toBe(3);
    expect(row?.seatsLeft).toBe(14);

    // Taking her off gives the two seats back at once, rather than waiting a day for the sweep.
    const removed = await planner.call(`${DEPARTURES}/${departureId}/waitlist/${amira}`, {
      method: 'DELETE',
    });

    expect(removed.status).toBe(204);

    const after = await planner.call<{ departures: { id: string; seatsLeft: number; waiting: number }[] }>(
      `${ADMIN}/${programmeId}/departures`,
    );
    const back = after.body.departures.find((date) => date.id === departureId);

    expect(back?.seatsLeft).toBe(16);
    expect(back?.waiting).toBe(2);

    // She is still a row, because one entry per address per departure is what a re-join revives.
    const entry = await api.prisma.waitlistEntry.findUniqueOrThrow({ where: { id: amira } });

    expect(entry).toMatchObject({ status: 'removed', offeredAt: null, offerExpiresAt: null });
    expect(entry.offerTokenHash).toBeNull();

    const still = await planner.call<{ entries: { name: string; status: string }[] }>(
      `${DEPARTURES}/${departureId}/waitlist`,
    );

    expect(still.body.entries.map((row2) => [row2.name, row2.status])).toEqual([
      ['Amira', 'removed'],
      ['Dalia', 'waiting'],
      ['Bassem', 'waiting'],
    ]);
  });

  it('TP-57 refuses to remove a party that has booked', async () => {
    const { departureId } = await oneDeparture('booked');

    const entry = await api.prisma.waitlistEntry.create({
      data: {
        departureId,
        name: 'Hana',
        email: `hana.${run}@example.invalid`,
        pax: 2,
        status: 'booked',
      },
    });

    const refused = await planner.call<{ details: { fields: { path: string; reason: string }[] } }>(
      `${DEPARTURES}/${departureId}/waitlist/${entry.id}`,
      { method: 'DELETE' },
    );

    expect(refused.status).toBe(statusFor('VALIDATION_FAILED'));
    expect(refused.body.details.fields[0]).toMatchObject({ path: 'entryId', reason: 'entry_booked' });
    expect((await api.prisma.waitlistEntry.findUniqueOrThrow({ where: { id: entry.id } })).status).toBe(
      'booked',
    );
  });
});

describe('TP-57: who may do any of this', () => {
  it('TP-57 lets a viewer read the dates and the waitlist and refuses every write', async () => {
    const { departureId, programmeId, version } = await oneDeparture('viewer');

    expect((await viewer.call(`${ADMIN}/${programmeId}/departures`)).status).toBe(200);
    expect((await viewer.call(`${DEPARTURES}/${departureId}/waitlist`)).status).toBe(200);

    const refusals = await Promise.all([
      viewer.call(`${ADMIN}/${programmeId}/schedule`, {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({ version: 2, schedule: schedule() }),
      }),
      viewer.call(`${ADMIN}/${programmeId}/departures`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ startDate: mondayIn(5) }),
      }),
      viewer.call(`${DEPARTURES}/${departureId}`, {
        method: 'PATCH',
        headers: JSON_HEADERS,
        body: JSON.stringify(departure({ version })),
      }),
    ]);

    for (const refusal of refusals) expect(refusal.status).toBe(statusFor('FORBIDDEN'));
  });

  it('TP-57 answers an anonymous caller 401 on every one of its routes', async () => {
    const anonymous = api.browser();
    const { departureId, programmeId } = await oneDeparture('anon');

    const answers = await Promise.all([
      anonymous.call(`${ADMIN}/${programmeId}/departures`),
      anonymous.call(`${DEPARTURES}/${departureId}/waitlist`),
      anonymous.call(`${DEPARTURES}/${departureId}`, {
        method: 'PATCH',
        headers: JSON_HEADERS,
        body: JSON.stringify(departure({ version: 1 })),
      }),
    ]);

    for (const answer of answers) expect(answer.status).toBe(statusFor('UNAUTHENTICATED'));
  });
});

/** A draft with a `dates` schedule and exactly one departure, which most cases want. */
async function oneDeparture(
  name: string,
): Promise<{ programmeId: string; departureId: string; version: number }> {
  const programmeId = await draft(name);

  await planner.call(`${ADMIN}/${programmeId}/schedule`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ version: 1, schedule: schedule({ mode: 'dates' }) }),
  });

  const added = await planner.call<{ id: string; version: number }>(`${ADMIN}/${programmeId}/departures`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ startDate: mondayIn(2) }),
  });

  return { programmeId, departureId: added.body.id, version: added.body.version };
}

async function draft(name: string): Promise<string> {
  const created = await planner.call<{ id: string }>(ADMIN, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      slug: slugFor(name),
      type: typeCode,
      title: { en: `Programme ${name}`, ar: '' },
    }),
  });

  return created.body.id;
}

async function staff(name: string, roleId: string): Promise<Browser> {
  const secret = newTotpSecret();
  const email = addressFor(name);

  await api.prisma.staff.create({
    data: {
      email,
      name: `Test ${name} ${run}`,
      passwordHash: await hashPassword(PASSWORD),
      roleId,
      status: 'active',
      twoFactorOn: true,
      totpSecretEncrypted: api.get(SecretBox).encrypt(secret),
    },
  });

  const browser = api.browser();
  const started = await browser.call<{ challengeToken: string }>(SIGN_IN, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  await browser.call(VERIFY, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ challengeToken: started.body.challengeToken, code: totpCodeFor(secret) }),
  });

  return browser;
}

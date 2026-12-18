import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `UC-B03` — choose add-ons (`TP-43`, test `TP-267`).
 *
 * Every one of this story's four acceptance criteria is a claim about stored rows: which units
 * and prices are offered, which links are marked default and locked, which nights still have
 * seats, and what a new quote comes to once the picks change.
 *
 * **It builds its own programme and add-ons, and deletes them again.** `backend-ci.yml` migrates
 * an empty database and never seeds it — the lesson `TP-313` cost a red `main` to learn. It also
 * makes the fixture say what it is testing: the seed has 0 default and 0 locked links (correctly
 * — the prototype has none either), and all 21 of its event nights are in the past, so criteria
 * 2 and 3 are unreachable through it.
 */

const addons = (slug: string): string => `/api/v1/website/programmes/${slug}/addons`;
const quote = (slug: string, query: string): string => `/api/v1/website/programmes/${slug}/quote?${query}`;

const DAY_MS = 86_400_000;
const run = Date.now().toString(36);
const slug = `tp43-addons-${run}`;
const code = (name: string): string => `tp43-${name}-${run}`;

/** Three days and two nights, so a day unit and a night unit cannot be the same number. */
const TRIP_DAYS = 3;
const TRIP_NIGHTS = TRIP_DAYS - 1;
const ADULTS = 2;

let api: TestApi;
let programmeId: string;

/** `2027-03-06` for a day `days` from now, in UTC: a night is a calendar day (D12). */
function dayFromNow(days: number): Date {
  const day = new Date(Date.now() + days * DAY_MS);

  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
}

const futureNight = dayFromNow(10);
const goneNight = dayFromNow(-10);
const iso = (date: Date): string => date.toISOString().slice(0, 10);

beforeAll(async () => {
  api = await startApi();

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    update: {},
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
  });

  const programme = await api.prisma.programme.create({
    data: {
      slug,
      typeId: type.id,
      status: 'published',
      title: { en: 'A trip that exists only for this test', ar: 'رحلة للاختبار' },
      days: TRIP_DAYS,
      nights: TRIP_NIGHTS,
      basePriceMinor: 10_000,
      currency: 'USD',
    },
    select: { id: true },
  });

  programmeId = programme.id;

  // One of each thing a criterion asks about.
  const catalogue = [
    { name: 'insurance', kind: 'activity', unit: 'per_person', priceMinor: 1_500, locked: true },
    { name: 'guide', kind: 'guide', unit: 'per_day', priceMinor: 4_000, selectedByDefault: true },
    { name: 'balloon', kind: 'activity', unit: 'per_person', priceMinor: 12_000 },
    {
      name: 'hotel4',
      kind: 'hotel',
      unit: 'per_person_per_night',
      priceMinor: 3_000,
      stars: 4,
      group: 'bed',
    },
    {
      name: 'hotel5',
      kind: 'hotel',
      unit: 'per_person_per_night',
      priceMinor: 5_000,
      stars: 5,
      group: 'bed',
    },
    { name: 'show', kind: 'activity', unit: 'per_person', priceMinor: 3_000, nights: true },
    { name: 'gone', kind: 'activity', unit: 'per_person', priceMinor: 3_000, nightsAllGone: true },
    { name: 'off', kind: 'activity', unit: 'per_person', priceMinor: 9_900, inactive: true },
  ] as const;

  for (const item of catalogue) {
    const addon = await api.prisma.addon.create({
      data: {
        code: code(item.name),
        kind: item.kind,
        unit: item.unit,
        priceMinor: item.priceMinor,
        costMinor: 0,
        name: { en: item.name, ar: item.name },
        groupName: 'group' in item ? item.group : '',
        stars: 'stars' in item ? item.stars : null,
        active: !('inactive' in item),
        programmes: {
          create: {
            programmeId,
            selectedByDefault: 'selectedByDefault' in item,
            locked: 'locked' in item,
          },
        },
      },
      select: { id: true },
    });

    if ('nights' in item) {
      // One night still to come with seats, one that has been, one that is full.
      await api.prisma.addonEvent.createMany({
        data: [
          { addonId: addon.id, eventDate: futureNight, seats: 40, seatsSold: 31 },
          { addonId: addon.id, eventDate: goneNight, seats: 40, seatsSold: 0 },
          { addonId: addon.id, eventDate: dayFromNow(12), seats: 40, seatsSold: 40 },
        ],
      });
    }

    if ('nightsAllGone' in item) {
      await api.prisma.addonEvent.create({
        data: { addonId: addon.id, eventDate: goneNight, seats: 40, seatsSold: 0 },
      });
    }
  }
});

afterAll(async () => {
  if (programmeId) {
    // The programme first. `ProgrammeAddon` cascades from the *programme* and not from the
    // add-on — only `programme` carries `onDelete: Cascade` — so deleting the add-ons first
    // violates `programme_addons_addon_id_fkey`. Found by watching this very line fail, after a
    // comment here claimed both ends cascaded. `AddonEvent` does cascade from the add-on.
    await api.prisma.programme.delete({ where: { id: programmeId } });
    await api.prisma.addon.deleteMany({ where: { code: { endsWith: `-${run}` } } });
  }

  await api.close();
});

interface Addon {
  code: string;
  kind: string;
  unit: string;
  priceMinor: number;
  stars: number | null;
  selectedByDefault: boolean;
  locked: boolean;
  exclusiveGroup: string | null;
  nights: { date: string; seatsLeft: number }[] | null;
}

interface Quote {
  addons: { code: string; qty: number; days: number; totalMinor: number; costMinor?: number }[];
  addonsMinor: number;
  totalMinor: number;
  tripMinor: number;
  depositMinor: number;
}

describe('TP-43 the extras a programme offers', () => {
  it('TP-43 gives every add-on its unit and its price', async () => {
    const reply = await api.browser().call<Addon[]>(addons(slug));

    expect(reply.status).toBe(200);

    const balloon = reply.body.find((addon) => addon.code === code('balloon'));
    expect(balloon).toMatchObject({ unit: 'per_person', priceMinor: 12_000, kind: 'activity' });

    const hotel = reply.body.find((addon) => addon.code === code('hotel5'));
    // The unit that the seed used to fold onto `per_night`, dropping the per-person factor from
    // 31 of the 116 add-ons (`D43` ruling 1). It is the whole reason the field is in the contract.
    expect(hotel).toMatchObject({ unit: 'per_person_per_night', priceMinor: 5_000, stars: 5 });
  });

  it('TP-43 leaves out an add-on switched off in the admin', async () => {
    const reply = await api.browser().call<Addon[]>(addons(slug));

    expect(reply.body.map((addon) => addon.code)).not.toContain(code('off'));
  });

  it('TP-43 marks the preselected ones, and the one that cannot be removed', async () => {
    const reply = await api.browser().call<Addon[]>(addons(slug));

    const insurance = reply.body.find((addon) => addon.code === code('insurance'));
    const guide = reply.body.find((addon) => addon.code === code('guide'));
    const balloon = reply.body.find((addon) => addon.code === code('balloon'));

    // Locked is returned, not hidden: a visitor is entitled to see what the price includes.
    expect(insurance).toMatchObject({ locked: true });
    expect(guide).toMatchObject({ selectedByDefault: true, locked: false });
    expect(balloon).toMatchObject({ selectedByDefault: false, locked: false });
  });

  it('TP-43 says which add-ons compete with each other', async () => {
    const reply = await api.browser().call<Addon[]>(addons(slug));
    const beds = reply.body.filter((addon) => addon.exclusiveGroup === 'bed');

    expect(beds.map((addon) => addon.code).sort()).toEqual([code('hotel4'), code('hotel5')].sort());
    // '' is what the seed writes for an add-on in no group, and '' is not a group.
    expect(reply.body.find((addon) => addon.code === code('balloon'))?.exclusiveGroup).toBeNull();
  });

  it('TP-43 offers only the nights that still have seats', async () => {
    const reply = await api.browser().call<Addon[]>(addons(slug));
    const show = reply.body.find((addon) => addon.code === code('show'));

    // Three nights exist: one to come with nine seats, one that has been, one that is full.
    expect(show?.nights).toEqual([{ date: iso(futureNight), seatsLeft: 9 }]);
  });

  it('TP-43 tells an add-on not sold by the night from one with no night left', async () => {
    const reply = await api.browser().call<Addon[]>(addons(slug));

    // Null means "not sold by the night at all" — it can be taken for the whole trip.
    expect(reply.body.find((addon) => addon.code === code('balloon'))?.nights).toBeNull();
    // And one whose every night has gone is not offered at all: it cannot be bought, and
    // listing it invites the one question the page cannot answer — when, then?
    expect(reply.body.map((addon) => addon.code)).not.toContain(code('gone'));
  });

  it('TP-43 answers 404 for a programme nobody published', async () => {
    expect((await api.browser().call(addons('no-such-programme'))).status).toBe(404);
  });
});

describe('TP-43 the total once the extras change', () => {
  const group = `adults=${String(ADULTS)}`;

  it('TP-43 adds nothing when nothing is picked', async () => {
    const reply = await api.browser().call<Quote>(quote(slug, `adults=${String(ADULTS)}`));

    expect(reply.body.addons).toEqual([]);
    expect(reply.body.addonsMinor).toBe(0);
    expect(reply.body.totalMinor).toBe(reply.body.tripMinor);
  });

  it('TP-43 multiplies a per-person add-on by the group', async () => {
    const reply = await api.browser().call<Quote>(quote(slug, `${group}&addons=${code('balloon')}`));

    expect(reply.body.addons).toHaveLength(1);
    expect(reply.body.addons[0]).toMatchObject({ qty: ADULTS, days: 1, totalMinor: 12_000 * ADULTS });
    expect(reply.body.addonsMinor).toBe(24_000);
  });

  it('TP-43 multiplies a per-person-per-night add-on by the travellers and the nights', async () => {
    const reply = await api.browser().call<Quote>(quote(slug, `${group}&addons=${code('hotel5')}`));

    // 5,000 x 2 travellers x **2 nights**, not 3 days. This test asserted `TRIP_DAYS` until the
    // review of PR #46 caught it, which is how the off-by-one survived its own test: the quote
    // passed one number and `addonQuote` used it for day units and night units alike.
    expect(reply.body.addons[0]).toMatchObject({ qty: ADULTS, days: TRIP_NIGHTS });
    expect(reply.body.addonsMinor).toBe(5_000 * ADULTS * TRIP_NIGHTS);
  });

  it('TP-43 bills a day unit by the days and a night unit by the nights, on one trip', async () => {
    const reply = await api
      .browser()
      .call<Quote>(quote(slug, `${group}&addons=${code('guide')},${code('hotel5')}`));

    // The pair that makes it impossible to fold the two back onto one number.
    expect(reply.body.addons.find((line) => line.code === code('guide'))?.days).toBe(TRIP_DAYS);
    expect(reply.body.addons.find((line) => line.code === code('hotel5'))?.days).toBe(TRIP_NIGHTS);
  });

  it('TP-43 charges an extra once however many times it is asked for', async () => {
    const reply = await api
      .browser()
      .call<Quote>(quote(slug, `${group}&addons=${code('balloon')},${code('balloon')}`));

    // Two identical lines charged the balloon twice and gave the page two rows with the same key.
    expect(reply.body.addons).toHaveLength(1);
    expect(reply.body.addonsMinor).toBe(12_000 * ADULTS);
  });

  it('TP-43 never reports what an extra costs TourPass', async () => {
    const reply = await api.browser().call<Quote>(quote(slug, `${group}&addons=${code('balloon')}`));

    // This endpoint is public and unauthenticated. The domain's line carries `costMinor` and was
    // returned verbatim, publishing the margin on every extra to anybody who asked.
    expect(reply.body.addons[0]).not.toHaveProperty('costMinor');
  });

  it('TP-43 takes a quantity for fewer travellers than the whole group', async () => {
    const reply = await api.browser().call<Quote>(quote(slug, `${group}&addons=${code('balloon')}:1`));

    expect(reply.body.addons[0]).toMatchObject({ qty: 1, totalMinor: 12_000 });
  });

  it('TP-43 takes only one of two add-ons that compete', async () => {
    const reply = await api
      .browser()
      .call<Quote>(quote(slug, `${group}&addons=${code('hotel4')},${code('hotel5')}`));

    // The first picked wins, and the second is dropped in silence — a visitor cannot sleep in
    // two hotels, and quoting both would charge for a room nobody uses.
    expect(reply.body.addons).toHaveLength(1);
    expect(reply.body.addons[0]?.code).toBe(code('hotel4'));
  });

  it('TP-43 ignores a code this programme does not sell', async () => {
    const reply = await api
      .browser()
      .call<Quote>(quote(slug, `${group}&addons=${code('balloon')},not-a-real-addon`));

    expect(reply.body.addons).toHaveLength(1);
  });

  it('TP-43 charges a deposit on the extras too, because the prototype does', async () => {
    const bare = await api.browser().call<Quote>(quote(slug, group));
    const withExtras = await api.browser().call<Quote>(quote(slug, `${group}&addons=${code('balloon')}`));

    // `total = unit * pax + addons` in `tp-store.js`, and the deposit comes off `total`.
    expect(withExtras.body.totalMinor).toBe(bare.body.totalMinor + 24_000);
    expect(withExtras.body.depositMinor).toBeGreaterThan(bare.body.depositMinor);
  });
});

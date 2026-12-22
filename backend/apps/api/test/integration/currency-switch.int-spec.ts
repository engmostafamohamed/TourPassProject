import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `TP-39` — `UC-W07`, the currency half.
 *
 * The criterion this file exists for is the third one, and it is a claim no unit test can
 * make: *"a second currency is enabled, every price shows at the stored rate, with **no code
 * change and no deploy**."* The only way to show that is to run the real API, insert a row,
 * and ask the same endpoints again — which is what happens below, inside one process that is
 * never restarted.
 *
 * It also pins the second criterion, which is the launch state (`D26`): with the dollar alone
 * enabled, `GET /settings` offers one currency, and one currency is how the website knows to
 * show no switch at all.
 *
 * It builds its own programme, deal and add-on and deletes them again. `backend-ci.yml`
 * migrates an empty database and never seeds it, so an integration test that reads a seeded
 * row is green only on the machine it was written on (`TP-42`).
 */

const SETTINGS = '/api/v1/website/settings';
const PROGRAMMES = '/api/v1/website/programmes';
const DEALS = '/api/v1/website/deals';

/** Unique per run, so a re-run never trips over rows the last one left behind. */
const run = Date.now().toString(36);
const SLUG = `tp39-${run}`;
const ADDON = `tp39-addon-${run}`;

/** $400.00, chosen so every conversion below is a round number worth reading. */
const BASE_USD_MINOR = 40_000;

/**
 * The pound as the prototype quotes it: a rate, and rounded to the nearest ten pounds.
 *
 * Not seeded anywhere — `seed.mts` writes an empty list on purpose, because a rate written in
 * October 2026 is wrong before anybody reads it. This file inserts it, which is the whole point.
 */
const EGP: StoredCurrency = {
  code: 'EGP',
  rate: 48.6,
  roundTo: 10,
  name: { en: 'Egyptian pound', ar: 'جنيه مصري' },
};

/** 40 000 × 48.6 = 1 944 000, already a multiple of 1 000 minor units, so the rounding shows nothing. */
const BASE_EGP_MINOR = 1_944_000;

let api: TestApi;
let programmeId = '';
let addonId = '';

interface Listed {
  items: { slug: string; priceFromMinor: number; currency: string }[];
  total: number;
}

interface Quote {
  totalMinor: number;
  depositMinor: number;
  currency: string;
}

interface Settings {
  currencies: { code: string; name: { en: string; ar: string } }[];
  defaultCurrency: string;
}

/**
 * A row of `money.currencies`, as the Admin will write it.
 *
 * A `type` and not an `interface`, because the column is `jsonb`: Prisma's `InputJsonValue`
 * wants an index signature, which TypeScript infers for a type alias and never for an interface.
 */
type StoredCurrency = {
  code: string;
  rate: number;
  roundTo: number;
  name: { en: string; ar: string };
};

/** Puts the enabled list where the API reads it, exactly as the Admin will. */
async function enable(currencies: StoredCurrency[]): Promise<void> {
  await api.prisma.setting.upsert({
    where: { settingKey: 'money.currencies' },
    create: { settingKey: 'money.currencies', value: currencies },
    update: { value: currencies },
  });
}

beforeAll(async () => {
  api = await startApi();

  const type = await api.prisma.programmeType.upsert({
    where: { code: 'package' },
    create: { code: 'package', name: { en: 'Package', ar: 'باقة' } },
    update: {},
  });

  const programme = await api.prisma.programme.create({
    data: {
      slug: SLUG,
      typeId: type.id,
      // The run marker goes in the *title*, because `search` reads the title and the blurb and
      // never the slug — so `?search=tp39-…` is what narrows the list to this trip alone.
      title: { en: `A trip ${SLUG}`, ar: `رحلة ${SLUG}` },
      blurb: { en: 'For TP-39', ar: 'لـ TP-39' },
      days: 3,
      nights: 2,
      basePriceMinor: BASE_USD_MINOR,
      currency: 'USD',
      status: 'published',
      addons: {
        create: [
          {
            addon: {
              create: {
                code: ADDON,
                kind: 'activity',
                unit: 'per_person',
                name: { en: 'A balloon', ar: 'منطاد' },
                priceMinor: 10_000,
                costMinor: 4_000,
                active: true,
              },
            },
          },
        ],
      },
    },
    select: { id: true, addons: { select: { addonId: true } } },
  });
  programmeId = programme.id;
  addonId = programme.addons[0]?.addonId ?? '';

  await enable([]);
});

afterAll(async () => {
  // Each delete is guarded by its own id. `deleteMany({ where: { id: undefined } })` is not a
  // no-op — it is every row in the table — so a `beforeAll` that threw half way through must
  // not be able to empty the catalogue on its way out.
  //
  // The programme goes first: `ProgrammeAddon` cascades from the *programme*, never from the
  // add-on, so deleting the add-on first violates `programme_addons_addon_id_fkey` (`TP-43`).
  if (programmeId) await api.prisma.programme.delete({ where: { id: programmeId } });
  if (addonId) await api.prisma.addon.delete({ where: { id: addonId } });
  await api.prisma.setting.deleteMany({ where: { settingKey: 'money.currencies' } });
  await api.close();
});

describe('TP-39 the dollar alone, which is the launch state (D26)', () => {
  it('offers one currency, which is how the website knows to show no switch', async () => {
    const reply = await api.browser().call<Settings>(SETTINGS);

    expect(reply.status).toBe(200);
    expect(reply.body.currencies).toEqual([{ code: 'USD', name: { en: 'US dollar', ar: 'دولار أمريكي' } }]);
    expect(reply.body.defaultCurrency).toBe('USD');
  });

  it('publishes no rate, because a browser holding one is a browser deciding a price', async () => {
    const reply = await api.browser().call<Settings>(SETTINGS);

    expect(JSON.stringify(reply.body)).not.toContain('rate');
    expect(JSON.stringify(reply.body)).not.toContain('roundTo');
  });

  it('prices in dollars, and goes on doing so when asked for a currency nobody enabled', async () => {
    const asked = await api.browser().call<Listed>(`${PROGRAMMES}?search=${SLUG}&currency=EGP`);

    // Not a 422: a currency switched off while somebody had it bookmarked must not take the
    // page down. The answer says which currency it actually used.
    expect(asked.status).toBe(200);
    expect(asked.body.items[0]?.priceFromMinor).toBe(BASE_USD_MINOR);
    expect(asked.body.items[0]?.currency).toBe('USD');
  });
});

describe('TP-39 a second currency, by one row and no deploy', () => {
  beforeAll(async () => {
    await enable([EGP]);
  });

  it('offers the switch the moment the row exists, with the dollar still first', async () => {
    const reply = await api.browser().call<Settings>(SETTINGS);

    expect(reply.body.currencies.map((currency) => currency.code)).toEqual(['USD', 'EGP']);
  });

  it('prices the catalogue in it', async () => {
    const reply = await api.browser().call<Listed>(`${PROGRAMMES}?search=${SLUG}&currency=EGP`);

    expect(reply.body.items[0]?.priceFromMinor).toBe(BASE_EGP_MINOR);
    expect(reply.body.items[0]?.currency).toBe('EGP');
  });

  it('still answers dollars when nothing is asked for, because that is the default', async () => {
    const reply = await api.browser().call<Listed>(`${PROGRAMMES}?search=${SLUG}`);

    expect(reply.body.items[0]?.priceFromMinor).toBe(BASE_USD_MINOR);
    expect(reply.body.items[0]?.currency).toBe('USD');
  });

  /**
   * The half that is easy to miss. A visitor reading pounds types a bound in pounds, and
   * `basePriceMinor` is stored in dollars: without converting it back, "up to 10,000" means ten
   * thousand *dollars*, which is every trip we sell and a filter that looks broken.
   */
  it('reads a price filter in the same currency it shows prices in', async () => {
    const below = await api
      .browser()
      .call<Listed>(`${PROGRAMMES}?search=${SLUG}&currency=EGP&maxPrice=10000`);
    const above = await api
      .browser()
      .call<Listed>(`${PROGRAMMES}?search=${SLUG}&currency=EGP&maxPrice=20000`);

    // The trip is 19 440 pounds: outside a 10 000 ceiling and inside a 20 000 one.
    expect(below.body.total).toBe(0);
    expect(above.body.total).toBe(1);
  });

  /**
   * The deposit is where the rounding shows, and it is the half worth asserting by hand.
   *
   * $400 at 48.6 is 19 440 pounds exactly, so the total says nothing. The deposit is 20 % of
   * $400 — $80, which is 3 888 pounds, and `roundTo: 10` carries it to **3 890**. So the shown
   * deposit is deliberately *not* 20 % of the shown total, and nothing is wrong: a price list in
   * pounds is quoted to the ten (`tour-money.js`), and what is actually charged is the dollar
   * figure (`D26`).
   */
  it('prices a quote in it, with the pound rounded the way a price list rounds it', async () => {
    const usd = await api.browser().call<Quote>(`${PROGRAMMES}/${SLUG}/quote?adults=1`);
    const egp = await api.browser().call<Quote>(`${PROGRAMMES}/${SLUG}/quote?adults=1&currency=EGP`);

    expect(usd.body).toMatchObject({ currency: 'USD', totalMinor: 40_000, depositMinor: 8_000 });
    expect(egp.body).toMatchObject({ currency: 'EGP', totalMinor: 1_944_000, depositMinor: 389_000 });
  });

  it('prices the add-ons in it, and says which currency each price is in', async () => {
    const reply = await api
      .browser()
      .call<{ priceMinor: number; currency: string }[]>(`${PROGRAMMES}/${SLUG}/addons?currency=EGP`);

    expect(reply.body[0]?.priceMinor).toBe(10_000 * EGP.rate);
    expect(reply.body[0]?.currency).toBe('EGP');
  });

  it('reads the code whatever case it arrives in', async () => {
    const reply = await api.browser().call<Listed>(`${PROGRAMMES}?search=${SLUG}&currency=egp`);

    expect(reply.body.items[0]?.currency).toBe('EGP');
  });

  it('refuses a code that is not three letters, which is the one thing it will not guess at', async () => {
    const reply = await api.browser().call(`${PROGRAMMES}?search=${SLUG}&currency=dollars`);

    expect(reply.status).toBe(422);
  });

  it('answers the deals in it too, so the home page is not half converted', async () => {
    const reply = await api.browser().call<{ wasMinor: number; currency: string }[]>(`${DEALS}?currency=EGP`);

    expect(reply.status).toBe(200);
    for (const offer of reply.body) expect(offer.currency).toBe('EGP');
  });
});

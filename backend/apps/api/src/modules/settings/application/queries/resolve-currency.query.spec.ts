import { beforeEach, describe, expect, it } from 'vitest';

import { US_DOLLAR, type Currency } from '../../domain/currency.js';
import { CURRENCIES_KEY, DEFAULT_CURRENCY_KEY } from '../../domain/setting-keys.js';
import { EnabledCurrenciesQuery } from './enabled-currencies.query.js';
import { ResolveCurrencyQuery } from './resolve-currency.query.js';

const EGYPTIAN_POUND: Currency = {
  code: 'EGP',
  rate: 48.6,
  roundTo: 10,
  name: { en: 'Egyptian pound', ar: 'جنيه مصري' },
};

/**
 * A `settings` table with two rows in it, shaped the way Prisma hands them back.
 *
 * `EnabledCurrenciesQuery` is used for real rather than faked: it is the thing that turns a
 * stored row into a currency, and a fake of it here would be a test of my idea of that
 * conversion. Only Prisma is stood in for — see `TP-48`, where a hand-made Prisma error of
 * the wrong shape made a green suite out of broken code.
 */
function resolverFor(settings: { currencies?: unknown; default?: unknown }): ResolveCurrencyQuery {
  const rows = [
    { settingKey: CURRENCIES_KEY, value: settings.currencies ?? [] },
    { settingKey: DEFAULT_CURRENCY_KEY, value: settings.default ?? 'USD' },
  ];

  const prisma = { setting: { findMany: () => Promise.resolve(rows) } };

  return new ResolveCurrencyQuery(
    new EnabledCurrenciesQuery(prisma as unknown as ConstructorParameters<typeof EnabledCurrenciesQuery>[0]),
  );
}

describe('TP-39 resolving the currency a page is priced in', () => {
  let bothEnabled: ResolveCurrencyQuery;

  beforeEach(() => {
    bothEnabled = resolverFor({ currencies: [EGYPTIAN_POUND] });
  });

  it('answers the site default when nothing was asked for', async () => {
    await expect(bothEnabled.run()).resolves.toEqual(US_DOLLAR);
  });

  it('answers the currency that was asked for, when it is enabled', async () => {
    await expect(bothEnabled.run('EGP')).resolves.toEqual(EGYPTIAN_POUND);
  });

  // A code reaches us from a URL somebody typed, a shared link and a cookie, and none of
  // those is careful about case.
  it.each(['egp', 'Egp', 'eGP'])('reads %s as the same currency', async (code) => {
    await expect(bothEnabled.run(code)).resolves.toEqual(EGYPTIAN_POUND);
  });

  /**
   * The ruling this query exists for. A currency switched off in the Admin, or a typo in a
   * shared link, must not take the page down with it: the prices are shown in the default and
   * the response says which currency that is.
   */
  it('falls back to the default rather than failing on a currency nobody enabled', async () => {
    await expect(bothEnabled.run('GBP')).resolves.toEqual(US_DOLLAR);
  });

  it('falls back on a code that is not a currency at all', async () => {
    await expect(bothEnabled.run('not-a-code')).resolves.toEqual(US_DOLLAR);
  });

  it('honours a default somebody set, when that currency is enabled', async () => {
    const resolver = resolverFor({ currencies: [EGYPTIAN_POUND], default: 'EGP' });

    await expect(resolver.run()).resolves.toEqual(EGYPTIAN_POUND);
  });

  // The launch state (D26): one currency, so every answer is the dollar and the website shows
  // no switch at all.
  it('answers the dollar to everything while the dollar is all there is', async () => {
    const resolver = resolverFor({});

    await expect(resolver.run()).resolves.toEqual(US_DOLLAR);
    await expect(resolver.run('EGP')).resolves.toEqual(US_DOLLAR);
  });
});

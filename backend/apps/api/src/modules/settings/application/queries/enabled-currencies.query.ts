import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { CURRENCIES_KEY, DEFAULT_CURRENCY_KEY } from '../../domain/setting-keys.js';
import { currenciesFrom, US_DOLLAR, type Currency } from '../../domain/currency.js';

/** The currencies a visitor may be shown prices in, and which one they start in. */
export interface EnabledCurrencies {
  enabled: Currency[];
  /** Always one of `enabled`: a default nobody can pick would leave the site priced in nothing. */
  default: Currency;
}

/**
 * What `settings` says about money, made safe.
 *
 * Two rows and no join, read on the way into any page that shows a price. It is not cached: a
 * rate changed in the Admin has to reach the next page a visitor opens, and a cache with no
 * invalidation is how a site goes on quoting last week's rate.
 */
@Injectable()
export class EnabledCurrenciesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(): Promise<EnabledCurrencies> {
    const rows = await this.prisma.setting.findMany({
      where: { settingKey: { in: [CURRENCIES_KEY, DEFAULT_CURRENCY_KEY] } },
      select: { settingKey: true, value: true },
    });

    const valueOf = (key: string): unknown => rows.find((row) => row.settingKey === key)?.value;
    const enabled = currenciesFrom(valueOf(CURRENCIES_KEY));
    const wanted = valueOf(DEFAULT_CURRENCY_KEY);

    return {
      enabled,
      // A default naming a currency that is not enabled is a typo, not an instruction. The
      // dollar is the one currency `currenciesFrom` guarantees, so it is what is left.
      default: enabled.find((currency) => currency.code === wanted) ?? US_DOLLAR,
    };
  }
}

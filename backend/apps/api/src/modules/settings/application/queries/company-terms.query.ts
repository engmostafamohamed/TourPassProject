import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { BALANCE_DAYS_KEY, DEPOSIT_PCT_KEY, REMINDER_DAYS_KEY } from '../../domain/setting-keys.js';
import { COMPANY_DEFAULT_TERMS, type PaymentTerms } from '../../domain/payment-terms.js';

/**
 * What the company asks for up front, when it asks for the rest, and when it reminds — for every
 * programme that has not set its own (`UC-S05` criterion 3).
 *
 * Three rows and no join. It is not cached, for the reason `EnabledCurrenciesQuery` gives: a
 * figure changed in the Admin has to reach the next quote anybody asks for, and a cache with no
 * invalidation is how a site goes on charging last month's deposit.
 *
 * A row that has never been written, or one holding something that is not a whole number in
 * range, falls back to `COMPANY_DEFAULT_TERMS`. An installation that configures nothing still
 * quotes 20 % and 14 days rather than refusing — the same shape as a default currency naming a
 * currency nobody enabled.
 */
@Injectable()
export class CompanyTermsQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(): Promise<PaymentTerms> {
    const rows = await this.prisma.setting.findMany({
      where: { settingKey: { in: [DEPOSIT_PCT_KEY, BALANCE_DAYS_KEY, REMINDER_DAYS_KEY] } },
      select: { settingKey: true, value: true },
    });

    const numberAt = (key: string, fallback: number, most: number): number => {
      const value = rows.find((row) => row.settingKey === key)?.value;

      return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= most
        ? value
        : fallback;
    };

    return {
      depositPct: numberAt(DEPOSIT_PCT_KEY, COMPANY_DEFAULT_TERMS.depositPct, 100),
      balanceDueDays: numberAt(BALANCE_DAYS_KEY, COMPANY_DEFAULT_TERMS.balanceDueDays, 365),
      reminderDays: numberAt(REMINDER_DAYS_KEY, COMPANY_DEFAULT_TERMS.reminderDays, 365),
    };
  }
}

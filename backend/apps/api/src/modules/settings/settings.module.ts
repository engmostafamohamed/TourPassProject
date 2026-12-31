import { Module } from '@nestjs/common';

import { CompanyTermsQuery } from './application/queries/company-terms.query.js';
import { ContactDetailsQuery } from './application/queries/contact-details.query.js';
import { EnabledCurrenciesQuery } from './application/queries/enabled-currencies.query.js';
import { ResolveCurrencyQuery } from './application/queries/resolve-currency.query.js';

/**
 * Settings: the `settings` and `feature_flags` tables — the values staff change without a deploy.
 *
 * It imports nothing and is imported by anything that has to read one, which is the only
 * direction that cannot make a cycle. Pricing in particular asks it what currencies are enabled,
 * never the other way round.
 *
 * **No secret is ever stored here** (`CLAUDE.md`): a settings row is read by a public endpoint,
 * so a payment key in one would be a payment key on the internet.
 */
@Module({
  providers: [CompanyTermsQuery, ContactDetailsQuery, EnabledCurrenciesQuery, ResolveCurrencyQuery],
  exports: [CompanyTermsQuery, ContactDetailsQuery, EnabledCurrenciesQuery, ResolveCurrencyQuery],
})
export class SettingsModule {}

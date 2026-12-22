import { Injectable } from '@nestjs/common';

import { type Currency } from '../../domain/currency.js';
import { EnabledCurrenciesQuery } from './enabled-currencies.query.js';

/**
 * Which currency to price a page in.
 *
 * Every endpoint that answers with a price asks this first, so there is one answer to "what
 * does `?currency=EGP` mean here" rather than one per controller.
 */
@Injectable()
export class ResolveCurrencyQuery {
  constructor(private readonly enabledCurrencies: EnabledCurrenciesQuery) {}

  /**
   * An unknown or switched-off code falls back to the default instead of failing.
   *
   * A visitor reaches this with a code from a bookmark, a shared link or a cookie set weeks
   * ago, and the list of currencies is a setting somebody can change at any moment. Refusing
   * the page would turn switching a currency off in the Admin into a wall of errors for
   * everyone who happened to be reading prices in it — a page in the wrong currency is a
   * smaller harm than no page, and the response says which currency it used.
   */
  async run(wanted?: string): Promise<Currency> {
    const { enabled, default: fallback } = await this.enabledCurrencies.run();
    if (!wanted) return fallback;

    const code = wanted.toUpperCase();
    return enabled.find((currency) => currency.code === code) ?? fallback;
  }
}

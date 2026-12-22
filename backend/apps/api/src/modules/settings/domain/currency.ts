import { z } from 'zod';

/**
 * What a currency is, and the one place a USD price becomes another currency.
 *
 * **Prices are authored in US dollars and everything else is derived**, which is
 * `design/tour-money.js`'s own first sentence and the reason there is one source of truth per
 * programme. A rate is never written into a price: it is read at the moment a price is shown.
 *
 * The conversion lives on the server because *the frontend never decides money*. A browser that
 * multiplied by a rate it had been handed would be deciding what a trip costs, and two pages
 * would disagree the moment one of them cached the rate.
 *
 * **`D26` enables USD and nothing else at launch**, so none of this converts anything today —
 * `convertMinor` on `USD` is the identity. It is built anyway because `CLAUDE.md` asks for it in
 * those words: adding a currency must be a settings change and not a rewrite.
 *
 * **Not ported, on purpose (`D9`):** the prototype gates EGP behind a confirmed national ID and
 * gives a confirmed resident 35 % off. That is a different price, not a different currency, and
 * the decision says it is not built.
 */

/** Minor units in one major unit. The same two the rest of the backend counts in. */
const MINOR_PER_UNIT = 100;

/** The major-unit steps a price may be rounded to, as the prototype offers them. */
export const ROUNDING_STEPS = [1, 5, 10, 50, 100, 500, 1000] as const;

/** A currency exactly as the `money.currencies` setting holds one. */
export interface Currency {
  /** ISO 4217, upper case: `USD`, `EGP`. */
  code: string;
  /** How many of this currency one US dollar buys. `1` for USD itself. */
  rate: number;
  /**
   * The major units a price is rounded to when it is shown: 1 for dollars and euros, 10 for
   * Egyptian pounds. A trip is quoted at `EGP 9,240`, never at `EGP 9,237`.
   */
  roundTo: number;
  /**
   * What the switch calls it, in each language.
   *
   * There is no symbol here and no side for it to sit on, although the prototype stores both:
   * `formatMoney` asks `Intl.NumberFormat` for a currency's symbol and where it goes, and it is
   * already tested on a currency nobody has enabled. Storing a second answer to a question
   * something else already answers is how two of them come to disagree.
   */
  name: { en: string; ar: string };
}

/** The US dollar, which is enabled at launch and is the currency every price is authored in. */
export const US_DOLLAR: Currency = {
  code: 'USD',
  rate: 1,
  roundTo: 1,
  name: { en: 'US dollar', ar: 'دولار أمريكي' },
};

/**
 * A USD price in minor units, in another currency, rounded the way that currency is quoted.
 *
 * `Math.round` and not a floor: half rounds up, which is what the prototype does and therefore
 * what anyone comparing the two will expect.
 */
export function convertMinor(usdMinor: number, currency: Currency): number {
  const step = currency.roundTo * MINOR_PER_UNIT;
  return Math.round((usdMinor * currency.rate) / step) * step;
}

/**
 * Back to USD minor units, so a figure a visitor typed in their own currency lands on the same
 * filter as the prices they are reading.
 *
 * Without this, somebody shown prices in pounds and typing "up to 10,000" would be asking for
 * trips under ten thousand dollars, which is every trip there is. It is deliberately **not**
 * rounded to the currency's step: a filter bound is a question, not a price.
 */
export function toUsdMinor(amountMinor: number, currency: Currency): number {
  return Math.round(amountMinor / currency.rate);
}

/**
 * What a stored `money.currencies` row has to look like.
 *
 * A settings row is `Json`, so it holds whatever was last written to it. The prototype guards
 * the same way and for the same reason — `added()` in `tour-money.js` drops a currency with a
 * rate that is not a positive number — because a currency nobody can price in is worse than a
 * currency nobody offers: every price on the site becomes `NaN`.
 */
export const currencySchema = z.object({
  code: z
    .string()
    .regex(/^[A-Z]{3}$/, 'An ISO 4217 code: three capital letters, such as USD or EGP.')
    .meta({ description: 'ISO 4217, upper case.', example: 'USD' }),
  rate: z
    .number()
    .positive()
    .finite()
    .meta({ description: 'How many of this currency one US dollar buys.', example: 48.6 }),
  roundTo: z
    .number()
    .refine((step) => (ROUNDING_STEPS as readonly number[]).includes(step), {
      error: `One of ${ROUNDING_STEPS.join(', ')}.`,
    })
    .meta({ description: 'The major units a shown price is rounded to.', example: 10 }),
  name: z
    .object({ en: z.string().min(1).max(40), ar: z.string().min(1).max(40) })
    .meta({ description: 'What the switch calls it, in each language.' }),
});

/**
 * The currencies a stored setting enables, or `[USD]` when it holds nothing usable.
 *
 * **The dollar is always first and is never dropped**, whatever the row says: every price in the
 * database is authored in it (`D26`), so a settings row that left it out would describe a site
 * with no prices at all.
 */
export function currenciesFrom(stored: unknown): Currency[] {
  const parsed = z.array(currencySchema).safeParse(stored);
  const listed = parsed.success ? parsed.data.filter((currency) => currency.code !== US_DOLLAR.code) : [];

  // The first mention of a code wins: it is the one an admin sees at the top of the list, and
  // keeping the last would hide it with nothing said.
  const byCode = new Map<string, Currency>();
  for (const currency of listed) {
    if (!byCode.has(currency.code)) byCode.set(currency.code, currency);
  }

  return [US_DOLLAR, ...byCode.values()];
}

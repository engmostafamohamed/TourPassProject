import { z } from 'zod';

/**
 * `?currency=` — which currency to read prices in.
 *
 * It lives in this feature because settings is what decides which currencies exist, and it is
 * imported by every other feature that answers with a price rather than copied into each of
 * them. Six endpoints carry it; six spellings of the same parameter is how two of them end up
 * accepting different things.
 *
 * Absent means the site default, which is the dollar until somebody enables a second currency
 * (`D26`). An unknown or switched-off code is **not** an error — see `ResolveCurrencyQuery` for
 * why — and the response says which currency it actually used.
 */
export const currencyCodeSchema = z
  .string()
  .regex(/^[A-Za-z]{3}$/, 'A currency code is three letters, as ISO 4217 writes them.')
  .optional()
  .describe(
    'ISO 4217, three letters, case ignored. Omit it for the site default. A code that is not ' +
      'enabled falls back to the default rather than failing, and the response names the ' +
      'currency its amounts are in.',
  )
  .meta({ example: 'EGP' });

/** For an endpoint whose only query parameter is this one. */
export const currencyQuerySchema = z.object({ currency: currencyCodeSchema });

export type CurrencyQueryDto = z.infer<typeof currencyQuerySchema>;

import { z } from 'zod';

import { translated } from '../../../../platform/http/index.js';

/**
 * What `GET /settings` answers with: the things a page has to know before it can draw itself.
 *
 * **A rate is not in here, and that is the design.** `Currency` carries `rate` and `roundTo`
 * because the server converts with them; a browser handed a rate would be deciding what a trip
 * costs, which is the one thing `CLAUDE.md` says the frontend never does. So this file is a
 * narrower shape than the module's and the controller maps onto it — the same reason `TP-452`'s
 * review gave `AddonLine` a public twin rather than publishing the margin.
 *
 * There is no `languages` field either. The website's two locales are in its own routing config,
 * where `next-intl` needs them before a request exists, and inventing a second answer here is how
 * the two come to disagree.
 */
export const publicCurrencySchema = z
  .object({
    code: z
      .string()
      .describe('ISO 4217. What `?currency=` takes, and what the price is then quoted in.')
      .meta({ example: 'USD' }),
    name: translated.describe('What the switch calls it, in each language.'),
  })
  .meta({
    id: 'PublicCurrency',
    example: { code: 'USD', name: { en: 'US dollar', ar: 'دولار أمريكي' } },
  });

export const settingsResponseSchema = z
  .object({
    currencies: z
      .array(publicCurrencySchema)
      .describe(
        'The currencies a visitor may be shown prices in, the dollar first. **One of them means ' +
          'no switch is shown** — adding a second is a settings row, not a deploy (D26).',
      ),
    defaultCurrency: z
      .string()
      .describe('Which one a visitor who has never chosen is shown. Always one of `currencies`.')
      .meta({ example: 'USD' }),
  })
  .meta({
    id: 'PublicSettings',
    example: {
      currencies: [{ code: 'USD', name: { en: 'US dollar', ar: 'دولار أمريكي' } }],
      defaultCurrency: 'USD',
    },
  });

export type SettingsResponseDto = z.infer<typeof settingsResponseSchema>;

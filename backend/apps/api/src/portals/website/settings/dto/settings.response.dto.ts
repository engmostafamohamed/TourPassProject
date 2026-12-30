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

/**
 * How to reach the business, as the contact page prints it (`UC-W08`, `TP-40`).
 *
 * Every field is a plain string and may be empty, and the page omits the row rather than printing
 * a label with nothing under it. Not translated: an address, a number and a street are written
 * once by the business, and a telephone number has no English and Arabic versions.
 *
 * **`contact.enquiryTo` is deliberately not here.** Where the form delivers is a setting that is
 * *used* rather than shown, and publishing it would put the reservations desk's own address on a
 * public endpoint for no reason a page can act on.
 */
export const publicContactSchema = z
  .object({
    email: z.string().describe('The address the page prints. Empty when nobody has set it.').meta({
      example: 'help@tourpass.eg',
    }),
    phone: z.string().describe('As the business writes it, spaces and all.').meta({
      example: '+20 2 2735 0100',
    }),
    address: z.string().describe('Where the office is, in one line.').meta({
      example: '12 Abu El Feda St, Zamalek, Cairo',
    }),
    whatsapp: z.string().describe('Empty when the business has no WhatsApp number.').meta({
      example: '+20 100 735 0100',
    }),
  })
  .meta({
    id: 'PublicContact',
    example: {
      email: 'help@tourpass.eg',
      phone: '+20 2 2735 0100',
      address: '12 Abu El Feda St, Zamalek, Cairo',
      whatsapp: '+20 100 735 0100',
    },
  });

export const settingsResponseSchema = z
  .object({
    contact: publicContactSchema.describe('How to reach the team, for the contact page to print.'),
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
      contact: {
        email: 'help@tourpass.eg',
        phone: '+20 2 2735 0100',
        address: '12 Abu El Feda St, Zamalek, Cairo',
        whatsapp: '+20 100 735 0100',
      },
      currencies: [{ code: 'USD', name: { en: 'US dollar', ar: 'دولار أمريكي' } }],
      defaultCurrency: 'USD',
    },
  });

export type SettingsResponseDto = z.infer<typeof settingsResponseSchema>;

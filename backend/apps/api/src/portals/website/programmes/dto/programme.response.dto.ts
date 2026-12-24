import { z } from 'zod';

import type { ProgrammeDetail, ProgrammeList, ProgrammeListItem } from '../../../../modules/catalog/index.js';
import { translated, translatedOrNull } from '../../../../platform/http/index.js';

/**
 * What the programme endpoints answer with.
 *
 * Written here, beside the routes, and tied to the catalogue's own types by the checks at the
 * bottom: a field added to `ProgrammeListItem` or `ProgrammeDetail` and forgotten here stops
 * the build rather than quietly publishing a contract that no longer matches the body.
 *
 * Money is always minor units with its currency beside it, and never a formatted string: the
 * screen formats, the server decides (`D7`).
 */

const cityRef = z
  .object({ slug: z.string(), name: translated })
  .meta({ id: 'CityRef', example: { slug: 'cairo', name: { en: 'Cairo', ar: 'القاهرة' } } });

/** The fields a card shows, and the ones the page shows on top of them. */
const programmeCore = z.object({
  slug: z.string().describe('The programme in a URL.').meta({ example: 'cairo4' }),
  title: translated,
  blurb: translatedOrNull.describe('One sentence for a card. Null when nobody has written one.'),
  type: z
    .string()
    .describe('A programme type code: `package`, `route` or `day`. A row in `programme_types`, not an enum.')
    .meta({ example: 'package' }),
  typeName: translated.describe(
    'What to call that type on a screen. The code is for filtering, not for reading.',
  ),
  cities: z.array(cityRef).describe('Every city the programme visits, in the order it visits them.'),
  days: z.int().meta({ example: 4 }),
  nights: z.int().meta({ example: 3 }),
  priceFromMinor: z
    .int()
    .describe(
      'The stored base price in minor units — the prototype\'s "price from". **Not a quote:** a ' +
        'quote depends on the date, the travellers and the add-ons, and comes from /quote.',
    )
    .meta({ example: 42000 }),
  currency: z
    .string()
    .describe('ISO 4217. USD is the only one enabled at launch (D26).')
    .meta({ example: 'USD' }),
  featured: z.boolean().describe('Staff have marked it as one to show first.'),
  rating: z
    .number()
    .nullable()
    .describe('Rounded to one decimal, or null when nobody has reviewed it — which a screen shows as "New".')
    .meta({ example: 4.8 }),
  reviewCount: z.int().meta({ example: 37 }),
});

export const programmeListResponseSchema = z
  .object({
    items: z.array(programmeCore.meta({ id: 'ProgrammeListItem' })),
    total: z
      .int()
      .describe('How many match the filters, which is not how many were returned — see `limit`.')
      .meta({ example: 12 }),
  })
  .meta({ id: 'ProgrammeList' });

const programmeDay = z
  .object({
    dayNo: z.int().describe('1 for the first day.').meta({ example: 1 }),
    title: translated,
    body: translatedOrNull,
  })
  .meta({ id: 'ProgrammeDay' });

export const programmeResponseSchema = programmeCore
  .extend({
    highlights: z.array(z.string()).describe('Short lines, in the language the programme was written in.'),
    includes: z.array(z.string()),
    excludes: z
      .array(z.string())
      .describe('Empty for every seeded programme: the prototype\'s data carries no "not included" list.'),
    itinerary: z.array(programmeDay).describe('Day by day, in order.'),
    guide: z
      .object({
        name: z.string(),
        languages: z.array(z.string()).meta({ example: ['en', 'ar'] }),
        rating: z.number().nullable(),
      })
      .nullable()
      .describe('The guide who runs it, or null when none is assigned.'),
    terms: z
      .object({
        depositPct: z.int().describe('Per cent of the total that confirms a booking.').meta({ example: 20 }),
        balanceDueDays: z
          .int()
          .describe(
            'How many days before departure the rest is due. 0 means on the day. 14 unless set (D43).',
          )
          .meta({ example: 14 }),
        freeCancellationHours: z
          .int()
          .describe('Cancel free up to this many hours before.')
          .meta({ example: 24 }),
      })
      .meta({ id: 'BookingTerms' }),
    gallery: z
      .array(z.object({ storageKey: z.string(), alt: translatedOrNull }))
      .describe(
        'Empty for every seeded programme: the seed imports no media at all. `storageKey` is ' +
          "the object key in the bucket; the URL that serves it is the storage layer's, which " +
          'is not built either.',
      ),
    seo: z
      .object({ title: translated, description: translated })
      .describe("What a share card says. Falls back to the programme's own words when SEO is unset."),
  })
  .meta({ id: 'Programme' });

export type ProgrammeListResponseDto = z.infer<typeof programmeListResponseSchema>;
export type ProgrammeResponseDto = z.infer<typeof programmeResponseSchema>;

export const PROGRAMME_LIST_MATCHES_THE_QUERY: (list: ProgrammeList) => ProgrammeListResponseDto = (list) =>
  list;
export const PROGRAMME_ITEM_MATCHES_THE_QUERY: (
  item: ProgrammeListItem,
) => ProgrammeListResponseDto['items'][number] = (item) => item;
export const PROGRAMME_MATCHES_THE_QUERY: (programme: ProgrammeDetail) => ProgrammeResponseDto = (
  programme,
) => programme;

import { z } from 'zod';

import type { ProgrammeAddon } from '../../../../modules/catalog/index.js';
import { translated, translatedOrNull } from '../../../../platform/http/index.js';

/**
 * What `GET /programmes/:slug/addons` answers with.
 *
 * Asked for separately from the programme, like the departures: the nights of an event add-on
 * sell out while somebody reads the page and the itinerary does not change at all.
 */
export const addonsResponseSchema = z.array(
  z
    .object({
      code: z.string().meta({ example: 'soundlight' }),
      name: translated,
      description: translatedOrNull,
      kind: z
        .enum(['ticket', 'activity', 'hotel', 'transfer', 'flight', 'meal', 'guide', 'vehicle'])
        .describe('What sort of extra it is, which is what the page groups them by.'),
      unit: z
        .enum([
          'per_person',
          'per_group',
          'per_day',
          'per_night',
          'per_person_per_day',
          'per_person_per_night',
        ])
        .describe(
          'What the price is per, and the only thing that says how to multiply it. The quote ' +
            'does the multiplying; a page showing a price must show this beside it or the ' +
            'figure means nothing.',
        ),
      priceMinor: z.int().describe('Minor units, in the currency named beside it.').meta({ example: 3000 }),
      currency: z
        .string()
        .describe(
          'ISO 4217: which currency `priceMinor` is in. It follows `?currency=` and falls ' +
            'back to the site default, so a page never has to assume one.',
        )
        .meta({ example: 'USD' }),
      stars: z.int().nullable().describe('Hotel stars, 3 to 5. Null for everything that is not a hotel.'),
      selectedByDefault: z.boolean().describe('Preselected when the form opens.'),
      locked: z
        .boolean()
        .describe(
          'Preselected and **not removable** — a compulsory extra, such as the insurance a ' +
            'programme will not run without. It is still charged: this flag says the traveller ' +
            'cannot take it off, not that the base price already covers it. The prototype has ' +
            'two flags where the schema has one — `it.on` for an item the trip includes and ' +
            '`it.lock` for one that cannot be changed — and `ProgrammeAddon` carries only the ' +
            'second. An add-on that should cost nothing needs a price of 0 until there is a ' +
            'column for "included". Returned rather than hidden either way: a visitor is ' +
            'entitled to see what they are being charged for and cannot decline.',
        ),
      exclusiveGroup: z
        .string()
        .nullable()
        .describe(
          'Add-ons sharing a group are one-of — two Cairo hotels, two ways to reach Abu ' +
            'Simbel. Null for an add-on that competes with nothing.',
        ),
      nights: z
        .array(z.object({ date: z.iso.date().meta({ example: '2027-03-06' }), seatsLeft: z.int() }))
        .nullable()
        .describe(
          'The nights still worth offering, for an add-on sold by the night, and **null** for ' +
            'one that is not. An add-on with nights but none left is not returned at all: it ' +
            'cannot be bought, and listing it invites the one question the page cannot answer.',
        ),
    })
    .meta({ id: 'ProgrammeAddon' }),
);

export type AddonsResponseDto = z.infer<typeof addonsResponseSchema>;
export const ADDONS_RESPONSE_MATCHES_THE_QUERY: (a: ProgrammeAddon[]) => AddonsResponseDto = (a) => a;

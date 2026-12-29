import { z } from 'zod';

import type {
  AdminProgramme,
  AdminProgrammeListItem,
  ProgrammeTypeOption,
} from '../../../../modules/catalog/index.js';
import { translated } from '../../../../platform/http/index.js';

/**
 * A programme as the back office reads it (`UC-S02`).
 *
 * **It names every field it sends.** `AdminProgrammeQuery` already selects columns rather than
 * reading a row, so nothing here is stripping anything — but a DTO schema is documentation and
 * not a serializer, which the `#45` review found out when the public quote published TourPass's
 * cost on every add-on in the catalogue. The two together are what make "no cost is published" a
 * property of the code rather than of somebody's care.
 */

/**
 * A list of strings in both languages: highlights, what is included, what is not.
 *
 * Named and shared with the save body rather than written out in both, which is `TP-72`'s lesson
 * about the contract: an inline object generates one model per use, and the admin document was
 * briefly carrying ninety-one of them for two concepts. One shape, one name, one generated type.
 */
export const bilingualList = z
  .object({
    en: z.array(z.string()).describe('In English.'),
    ar: z.array(z.string()).describe('In Arabic. May be empty while a draft is being written.'),
  })
  .meta({ id: 'BilingualList' });

/** Which bracket a programme is sold in. Shared with the save body, for the reason above. */
export const programmeCategorySchema = z
  .enum(['economy', 'standard', 'luxury'])
  .describe('Which bracket it is sold in, which the site shows as a label.')
  .meta({ id: 'ProgrammeCategory' });

export const programmeStatusSchema = z
  .enum(['draft', 'scheduled', 'published', 'archived'])
  .describe(
    'draft: nobody outside the back office can see it. scheduled: it becomes visible at its ' +
      'publish time. published: live. archived: withdrawn, and its links are dead.',
  )
  .meta({ id: 'ProgrammeStatus' });

const listItem = {
  id: z.uuid().describe('The programme id, which every other programme route takes.'),
  slug: z
    .string()
    .describe('Its web address on the site: `/programs/<slug>`.')
    .meta({ example: 'luxaswan5' }),
  title: translated.describe('What it is called, in both languages.'),
  status: programmeStatusSchema,
  type: z.string().describe('The type code it is sold as.').meta({ example: 'package' }),
  days: z.number().int().describe('How many days it lasts.'),
  nights: z.number().int().describe('How many nights, which is days or days minus one.'),
  basePriceMinor: z
    .number()
    .int()
    .describe('The "from" price per adult, in minor units of `currency`. 0 on a new draft.'),
  currency: z.string().describe('What the price is held in. Set when the programme is created.'),
  featured: z.boolean().describe('Whether the site puts it forward on the home page.'),
  liveOnSite: z
    .boolean()
    .describe(
      'Whether a visitor can see it **right now** — asked of the same rule the website asks, so ' +
        'a scheduled programme whose moment has passed reads as live, which it is.',
    ),
  version: z
    .number()
    .int()
    .describe('What the next save must send back. A save carrying an older one is refused.'),
  updatedAt: z.string().describe('When it was last saved.'),
} as const;

export const programmeListItemSchema = z.object(listItem).meta({
  id: 'AdminProgrammeListItem',
  example: {
    id: '019396aa-0000-7000-8000-000000000001',
    slug: 'luxaswan5',
    title: { en: 'Luxor and Aswan, airport to airport', ar: 'الأقصر وأسوان، من المطار إلى المطار' },
    status: 'published',
    type: 'package',
    days: 5,
    nights: 4,
    basePriceMinor: 69000,
    currency: 'USD',
    featured: true,
    liveOnSite: true,
    version: 3,
    updatedAt: '2026-12-29T09:12:00.000Z',
  },
});

export const programmeListResponseSchema = z
  .object({
    programmes: z
      .array(programmeListItemSchema)
      .describe('Every programme, whatever its status, the most recently saved first.'),
  })
  .meta({ id: 'AdminProgrammeList' });

export const programmeResponseSchema = z
  .object({
    ...listItem,
    category: programmeCategorySchema,
    blurb: translated.nullable().describe('The paragraph under the title. Null until somebody writes one.'),
    highlights: bilingualList.describe('The short selling points.'),
    includes: bilingualList.describe('What the price covers.'),
    excludes: bilingualList.describe('What it does not.'),
    depositPct: z.number().int().describe('What share of the total is taken to confirm a booking.'),
    balanceDueDays: z.number().int().describe('How many days before the start date the rest falls due.'),
    reminderDays: z.number().int().describe('How many days before that the traveller is reminded.'),
    cities: z
      .array(z.string())
      .describe('City slugs, in the order they are visited — which is part of what the trip is.'),
  })
  .meta({ id: 'AdminProgramme' });

export type ProgrammeListResponseDto = z.infer<typeof programmeListResponseSchema>;
export type ProgrammeResponseDto = z.infer<typeof programmeResponseSchema>;

/** Dates are not JSON; everything else already is. */
const listItemBody = (programme: AdminProgrammeListItem): z.infer<typeof programmeListItemSchema> => ({
  ...programme,
  updatedAt: programme.updatedAt.toISOString(),
});

export const programmeListBody = (
  programmes: readonly AdminProgrammeListItem[],
): ProgrammeListResponseDto => ({ programmes: programmes.map(listItemBody) });

export const programmeBody = (programme: AdminProgramme): ProgrammeResponseDto => ({
  ...listItemBody(programme),
  category: programme.category,
  blurb: programme.blurb,
  highlights: programme.highlights,
  includes: programme.includes,
  excludes: programme.excludes,
  depositPct: programme.depositPct,
  balanceDueDays: programme.balanceDueDays,
  reminderDays: programme.reminderDays,
  cities: programme.cities,
});

/**
 * The kinds of programme the editor may choose between.
 *
 * `programme_types` is a table, so the list is a read. The code is what a save sends — it is also
 * what the website's `?type=day` filter has always used — and the name is what the person
 * reading chooses by, which is why both travel.
 */
export const programmeTypesResponseSchema = z
  .object({
    types: z
      .array(
        z
          .object({
            code: z.string().describe('What a save sends for this kind: `package`, `route`, `day`.'),
            name: translated.describe('What it is called, in both languages.'),
          })
          .meta({ id: 'ProgrammeTypeOption' }),
      )
      .describe('Every kind there is, by code.'),
  })
  .meta({ id: 'ProgrammeTypes' });

export type ProgrammeTypesResponseDto = z.infer<typeof programmeTypesResponseSchema>;

export const programmeTypesBody = (types: readonly ProgrammeTypeOption[]): ProgrammeTypesResponseDto => ({
  types: types.map((type) => ({ ...type })),
});

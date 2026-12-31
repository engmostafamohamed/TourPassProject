import { z } from 'zod';

import type {
  AdminProgramme,
  AdminProgrammeListItem,
  ProgrammeTypeOption,
} from '../../../../modules/catalog/index.js';
import { translated } from '../../../../platform/http/index.js';
import { DAY_DESCRIPTION, DAY_EXAMPLE, dayFields } from './itinerary.dto.js';
import { POLICY_DESCRIPTION, POLICY_EXAMPLE, policyFields } from './policies.dto.js';
import { companyTermsSchema, programmeCategorySchema } from './upsert-programme.dto.js';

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
  publishAt: z.iso
    .datetime()
    .nullable()
    .describe(
      'When a scheduled programme goes live, and null for every other status. `liveOnSite` says ' +
        'whether; this says when, which is what the publish panel puts back into its own control.',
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
    publishAt: null,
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

/**
 * One day of the plan, as the editor loads it.
 *
 * The same fields the save sends, under a second id and referencing `Translated` — a named model
 * cannot be shared between a request and a response, and `dayFields` is what stops that being two
 * copies of twelve descriptions. The one field only a read has is the day number, which the
 * server owns: a save sends the days in order and the server numbers them from 1.
 *
 * **`AdminProgrammeDay` and not `ProgrammeDay`, because model ids are global to the API** and the
 * website already answers with one of that name — three fields of a published day, which is a
 * different thing from the twelve an editor writes. Swagger builds one document over every
 * controller and the portals are cut out of it afterwards, so two portals naming one id is caught
 * by the duplicate-id guard whichever portal reads it.
 */
export const programmeDayResponseSchema = z
  .object({
    dayNo: z
      .number()
      .int()
      .describe('Which day it is, from 1. The server assigns it from the order the days were sent in.'),
    ...dayFields(translated, bilingualList),
  })
  .describe(DAY_DESCRIPTION)
  .meta({ id: 'AdminProgrammeDay', example: { dayNo: 1, ...DAY_EXAMPLE } });

/**
 * What the programme promises, as the editor loads it.
 *
 * Read through `policyOf`, so a programme nobody has saved a policy for opens on the default
 * rather than on an empty form — which is also what `bookingTermsOf` has always done with the
 * same column, so the editor and the booking agree about an unwritten policy.
 */
export const programmePolicyResponseSchema = z
  .object(policyFields(translated))
  .describe(POLICY_DESCRIPTION)
  .meta({ id: 'AdminProgrammePolicy', example: POLICY_EXAMPLE });

/** One photograph on the programme, in the order it is shown. */
export const programmePhotoResponseSchema = z
  .object({
    mediaId: z.uuid().describe('The stored asset. This is what a save sends back.'),
    url: z
      .string()
      .nullable()
      .describe(
        'The whole address it is served from, built from `STORAGE_PUBLIC_URL`. **Null when no ' +
          'bucket is configured** — CI runs that way, and the editor has to be able to list a ' +
          'photograph it cannot show rather than failing to load.',
      ),
    alt: translated.nullable().describe('What it shows, written once on the asset itself.'),
    caption: translated.nullable().describe('What to print under it on this programme, or null.'),
    width: z.number().int().nullable().describe('Measured on the stored file, so a page can reserve space.'),
    height: z.number().int().nullable().describe('The same.'),
  })
  .meta({ id: 'AdminProgrammePhoto' });

export const programmeResponseSchema = z
  .object({
    ...listItem,
    category: programmeCategorySchema,
    blurb: translated.nullable().describe('The paragraph under the title. Null until somebody writes one.'),
    highlights: bilingualList.describe('The short selling points.'),
    includes: bilingualList.describe('What the price covers.'),
    excludes: bilingualList.describe('What it does not.'),
    depositPct: z
      .number()
      .int()
      .nullable()
      .describe('What this programme takes to confirm a booking, or null where it follows the company.'),
    balanceDueDays: z
      .number()
      .int()
      .nullable()
      .describe('Days before the start date the rest falls due, or null where it follows the company.'),
    reminderDays: z
      .number()
      .int()
      .nullable()
      .describe('Days before that the traveller is reminded, or null where it follows the company.'),
    companyTerms: companyTermsSchema,
    cities: z
      .array(z.string())
      .describe('City slugs, in the order they are visited — which is part of what the trip is.'),
    itinerary: z
      .array(programmeDayResponseSchema)
      .describe('The plan, day 1 first. Empty on a programme nobody has written one for.'),
    policy: programmePolicyResponseSchema,
    photos: z.array(programmePhotoResponseSchema).describe('The photographs, in the order they are shown.'),
  })
  .describe(
    'The whole of what the editor loads: the basics, the plan, the policy and the photographs. ' +
      '**One read and one version number for all four forms** — the editor has four tabs and the ' +
      'row has one `version`, so a person who edits the basics and then the days is refused the ' +
      'second save unless both tabs were loaded from the same read.',
  )
  .meta({ id: 'AdminProgramme' });

export type ProgrammeListResponseDto = z.infer<typeof programmeListResponseSchema>;
export type ProgrammeResponseDto = z.infer<typeof programmeResponseSchema>;

/** Dates are not JSON; everything else already is. */
const listItemBody = (programme: AdminProgrammeListItem): z.infer<typeof programmeListItemSchema> => ({
  ...programme,
  publishAt: programme.publishAt?.toISOString() ?? null,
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
  companyTerms: programme.companyTerms,
  cities: programme.cities,
  itinerary: programme.itinerary,
  policy: programme.policy,
  photos: programme.photos,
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

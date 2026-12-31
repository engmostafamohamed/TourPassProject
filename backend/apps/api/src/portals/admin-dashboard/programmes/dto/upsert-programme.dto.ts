import { z } from 'zod';

import { SLUG, SLUG_MAX, SLUG_MIN } from '../../../../modules/catalog/index.js';

/**
 * Text in both languages, **as a request carries it**.
 *
 * It is not `Translated`, and the reason is worth writing down: a named schema cannot be shared
 * between a request body and a response, because zod's input and output JSON Schemas for one
 * object are genuinely different — an output says `additionalProperties: false` (those are the
 * only keys we send) and an input does not (`z.object` strips unknown keys rather than refusing
 * them). Sharing one produced two different `$defs.Translated`, and the contract builder's
 * duplicate-id guard said so by name. One pair of names, not one name with two meanings.
 */
export const bilingualText = z
  .object({
    en: z.string().max(2000).describe('In English.'),
    ar: z.string().max(2000).describe('In Arabic. May be empty while the programme is being written.'),
  })
  .meta({ id: 'BilingualText', example: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' } });

/** A list of strings in both languages, as a request carries it. Named for the same reason. */
export const bilingualTextList = z
  .object({
    en: z.array(z.string().max(400)).max(30).describe('In English.'),
    ar: z.array(z.string().max(400)).max(30).describe('In Arabic.'),
  })
  .describe('One list per language, kept apart so a half-translated programme still reads.')
  .meta({ id: 'BilingualTextList' });

/**
 * Which bracket a programme is sold in.
 *
 * **It lives on the request side although the response answers with it too**, and an enum is
 * the one kind of schema that may be shared: it has no `additionalProperties`, so its input and
 * output JSON Schemas are identical and the duplicate-id guard has nothing to object to. The
 * direction matters only for the import graph — a request knows the vocabulary it accepts, and
 * the response echoes it, so the response file reads this one and never the other way round.
 */
/**
 * What a programme's payment terms fall back to — read-only, from `settings` (`D72`).
 *
 * A named model and shared by no request body, because these three are edited on the settings
 * screen and not here: a form that let a planner change the company's deposit from inside one
 * programme would be a company-wide change made where nobody would look for it. The editor shows
 * them as the placeholder in each empty field, which is the prototype's own `pxDepositPh`.
 */
export const companyTermsSchema = z
  .object({
    depositPct: z.number().int().describe('What the company takes to confirm a booking.'),
    balanceDueDays: z.number().int().describe('How many days before departure the rest falls due.'),
    reminderDays: z.number().int().describe('How many days before that the traveller is reminded.'),
  })
  .describe('The figures a programme follows where it sets none of its own.')
  .meta({ id: 'CompanyTerms', example: { depositPct: 20, balanceDueDays: 14, reminderDays: 3 } });

export const programmeCategorySchema = z
  .enum(['economy', 'standard', 'luxury'])
  .describe('Which bracket it is sold in, which the site shows as a label.')
  .meta({ id: 'ProgrammeCategory' });

/**
 * What the new-programme wizard and the editor send (`UC-S02`).
 *
 * **The bounds are here and the rules are in the domain**, and the line between them is one this
 * repository has already been caught on. `D51` found that a DTO bound which repeats a domain rule
 * leaves the domain's half unreachable *and* untested — `assertPasswordAllowed`'s `too_short` has
 * never once fired through `POST /auth/register`. So a schema here checks what one field can be
 * on its own, and `programme-basics.ts` checks what two fields can be together. Neither repeats
 * the other.
 */

/** The shape, checked here; whether it is free is the server's answer (`SLUG_TAKEN`). */
const slug = z
  .string()
  .min(SLUG_MIN)
  .max(SLUG_MAX)
  .regex(SLUG, 'Lower-case letters, numbers and hyphens only.')
  .describe(
    'Its web address on the site: `/programs/<slug>`. Lower-case letters, numbers and single ' +
      'hyphens. It is **not** corrected silently — a slug is in every link anybody has shared.',
  )
  .meta({ example: 'luxor-and-aswan' });

/**
 * What it is called, in both languages.
 *
 * **The English half being required is a rule and not a bound**, so it lives in
 * `programme-basics.ts`, where the wizard and the save both ask it. A `.min(1)` here would shadow
 * it and leave the rule unreachable and untested, which is `D51`'s own finding about
 * `assertPasswordAllowed`.
 */
const title = bilingualText.describe('What it is called, in both languages. The English half is required.');

const type = z
  .string()
  .min(1)
  .max(40)
  .describe('The type code it is sold as, as `programme_types` holds them.')
  .meta({ example: 'package' });

export const newProgrammeBodySchema = z
  .object({ slug, type, title })
  .describe(
    'Everything the wizard asks for, which is deliberately almost nothing: the price, the ' +
      'cities, the itinerary and the Arabic arrive later, from whoever knows them. The ' +
      'programme is created **draft** and the status cannot be asked for.',
  )
  .meta({
    id: 'NewProgramme',
    example: {
      slug: 'luxor-and-aswan',
      type: 'package',
      title: { en: 'Luxor and Aswan, airport to airport', ar: '' },
    },
  });

export type NewProgrammeBodyDto = z.infer<typeof newProgrammeBodySchema>;

export const createdProgrammeResponseSchema = z
  .object({
    id: z.uuid().describe('The new programme, which `GET /programmes/{id}` now answers about.'),
    slug: z.string().describe('Its web address, lower-cased.'),
    version: z.number().int().describe('What the first save must send back. A new programme is 1.'),
  })
  .meta({ id: 'CreatedProgramme' });

export type CreatedProgrammeResponseDto = z.infer<typeof createdProgrammeResponseSchema>;

/**
 * The version the form was loaded at.
 *
 * Exported because every save on this programme carries it — the basics, the plan, the policy and
 * the photographs are four forms over **one** row, and the version belongs to the row. An editor
 * who loaded the basics tab while somebody rewrote the plan has a stale form, and the next save
 * from either tab has to be told so.
 */
export const programmeVersion = z
  .number()
  .int()
  .min(1)
  .describe(
    'The version this form was loaded at. If somebody else has saved since, the request is ' +
      'refused `VERSION_CONFLICT` and **nothing is written** — which is `UC-S02` criterion 2.',
  );

export const saveProgrammeBodySchema = z
  .object({
    version: programmeVersion,
    slug,
    type,
    title,
    blurb: bilingualText
      .nullable()
      .describe('The paragraph under the title. Null while nobody has written one.'),
    highlights: bilingualTextList.describe('The short selling points.'),
    includes: bilingualTextList.describe('What the price covers.'),
    excludes: bilingualTextList.describe('What it does not.'),
    days: z.number().int().min(1).max(365).describe('How many days it lasts.'),
    nights: z
      .number()
      .int()
      .min(0)
      .max(365)
      .describe('How many nights. It must be `days` or `days - 1`; anything else is refused.'),
    basePriceMinor: z
      .number()
      .int()
      .min(0)
      .describe('The "from" price per adult, in minor units of the programme\'s own currency.'),
    depositPct: z
      .number()
      .int()
      .min(0)
      .max(100)
      .nullable()
      .describe(
        'What share of the total confirms a booking, or **null to follow the company** ' +
          '(`deposit.pct` in settings, `D72`). Null is not the same as 0: a programme that ' +
          'takes nothing up front stores 0, and 0 is a figure somebody chose.',
      ),
    balanceDueDays: z
      .number()
      .int()
      .min(0)
      .max(365)
      .nullable()
      .describe('How many days before the start date the rest falls due, or null to follow the company.'),
    reminderDays: z
      .number()
      .int()
      .min(0)
      .max(365)
      .nullable()
      .describe(
        'How many days before that the traveller is reminded, or null to follow the company. ' +
          'Once resolved it cannot exceed the line above.',
      ),
    featured: z.boolean().describe('Whether the site puts it forward on the home page.'),
    category: programmeCategorySchema,
    cities: z
      .array(z.string().min(1).max(80))
      .max(20)
      .describe('City slugs, in the order they are visited. The order is part of what the trip is.'),
  })
  .describe(
    'The whole of the basics, every time. A form and not a patch: sending only what changed ' +
      'would mean deciding what "changed" means against a copy of the row read minutes ago, ' +
      'which is the same stale read the version exists to refuse.',
  )
  .meta({
    id: 'SaveProgramme',
    example: {
      version: 3,
      slug: 'luxaswan5',
      type: 'package',
      title: { en: 'Luxor and Aswan, airport to airport', ar: 'الأقصر وأسوان، من المطار إلى المطار' },
      blurb: { en: 'Five days along the Nile.', ar: 'خمسة أيام على ضفاف النيل.' },
      highlights: { en: ['Karnak at dawn'], ar: ['الكرنك عند الفجر'] },
      includes: { en: ['Four nights'], ar: ['أربع ليالٍ'] },
      excludes: { en: ['Flights'], ar: ['الطيران'] },
      days: 5,
      nights: 4,
      basePriceMinor: 69000,
      depositPct: null,
      balanceDueDays: null,
      reminderDays: 3,
      featured: true,
      category: 'standard',
      cities: ['luxor', 'aswan'],
    },
  });

export type SaveProgrammeBodyDto = z.infer<typeof saveProgrammeBodySchema>;

export const savedProgrammeResponseSchema = z
  .object({
    version: z
      .number()
      .int()
      .describe('The version the row now holds, which the form must send with its next save.'),
  })
  .meta({ id: 'SavedProgramme' });

export type SavedProgrammeResponseDto = z.infer<typeof savedProgrammeResponseSchema>;

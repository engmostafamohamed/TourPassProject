import { z } from 'zod';

import { DAY_LENGTH_UNITS, MAX_PLANNED_DAYS, START_TIME } from '../../../../modules/catalog/index.js';
import { bilingualText, bilingualTextList, programmeVersion } from './upsert-programme.dto.js';

/**
 * The day-by-day plan, sent and answered — `UC-S03`, criterion 1.
 *
 * **The bounds are here and the rules are in `catalog/domain/itinerary.ts`**, the line `TP-55`'s
 * DTO already draws: a schema here says what one field can be on its own, and the domain says
 * what two of them can be together. So the start-time *pattern* is here and *"a paragraph needs a
 * heading"* is there; `.min(1)` is deliberately **not** on the English title, because the rule
 * that the title is required is `dayProblem`'s, and a bound that shadowed it would leave the
 * domain's half unreachable and untested — `D51`'s own finding about `assertPasswordAllowed`.
 */

const dayLengthUnit = z
  .enum(DAY_LENGTH_UNITS)
  .describe(
    'Whether the length is in hours or minutes. **There is no unit for days**: a `ProgrammeDay` ' +
      'is one day, and a stop that spans several of them is a route stop, which has its own ' +
      '`days` and `nights`. A fractional hour is stored as whole minutes.',
  )
  .meta({ id: 'DayLengthUnit' });

/**
 * One day's fields, **parameterised by how the document spells text in two languages**.
 *
 * A request and a response cannot share a named model — zod's input and output JSON Schemas for
 * one object genuinely differ (`upsert-programme.dto.ts` explains it), so the save body carries
 * `BilingualText` and the read carries `Translated`. The *fields* are still written once: this
 * takes the pair it should reference and the two schemas below are the same shape under two ids.
 * Two copies of twelve descriptions is how two sides of one form drift apart.
 */
export const dayFields = <Text extends z.ZodType, List extends z.ZodType>(text: Text, textList: List) => ({
  title: text.describe('What the day is called. The English half is required (`dayProblem`).'),
  body: text.nullable().describe('What happens on it. Null while nobody has written it.'),
  whyWorthIt: text
    .nullable()
    .describe("The site's *why it is worth it* line for this day. Null when there is none."),
  thingsToDo: textList.describe('What a traveller can do on the day, one per line.'),
  placeSlug: z
    .string()
    .min(1)
    .max(80)
    .nullable()
    .describe(
      'The place this day visits, by slug, or null. **A place and not a city** — ' +
        '`programme_days.place_id` has referenced `places` since the schema was written, and a ' +
        'place carries the opening hours, the visit length and the photograph a day wants.',
    )
    .meta({ example: 'karnak' }),
  startTime: z
    .string()
    .regex(START_TIME, 'Write the time as HH:MM on a 24-hour clock.')
    .nullable()
    .describe('When the day starts, on a 24-hour clock, or null. Language-neutral.')
    .meta({ example: '08:30' }),
  length: z
    .number()
    .min(0)
    .max(1440)
    .nullable()
    .describe('How long it lasts, in the unit beside it. Null when nobody has said.'),
  lengthUnit: dayLengthUnit.nullable().describe('The unit of the length beside it, or null.'),
});

export const DAY_DESCRIPTION =
  'One day. The title, the text, why it is worth it and the things to do are **per language**; ' +
  'the place, the start time and the length are facts about the trip and are shared by both. ' +
  "That split is the prototype's own — `peDayDetails` keeps *where, when and how long* on the " +
  'English day — and our columns already express it.';

export const DAY_EXAMPLE = {
  title: { en: 'Karnak at dawn', ar: 'الكرنك عند الفجر' },
  body: { en: 'The temple opens at six.', ar: 'يفتح المعبد في السادسة.' },
  whyWorthIt: { en: 'An hour before the coaches.', ar: 'ساعة قبل وصول الحافلات.' },
  thingsToDo: { en: ['Walk the hypostyle hall'], ar: ['تجوّل في قاعة الأعمدة'] },
  placeSlug: 'karnak',
  startTime: '06:00',
  length: 3,
  lengthUnit: 'hours',
} as const;

export const programmeDaySchema = z
  .object(dayFields(bilingualText, bilingualTextList))
  .describe(DAY_DESCRIPTION)
  .meta({ id: 'ProgrammeDayEdits', example: DAY_EXAMPLE });

export const saveItineraryBodySchema = z
  .object({
    version: programmeVersion,
    days: z
      .array(programmeDaySchema)
      .max(MAX_PLANNED_DAYS)
      .describe(
        'The whole plan, in order, every time. **A day has no number**: its position is its day ' +
          'number, and the server renumbers from 1 — so reordering is sending the same days in a ' +
          'different order, and removing one is sending the list without it. A day with nothing ' +
          'written in it is dropped rather than refused.',
      ),
  })
  .meta({ id: 'SaveItinerary' });

export type SaveItineraryBodyDto = z.infer<typeof saveItineraryBodySchema>;

export const savedItineraryResponseSchema = z
  .object({
    version: z.number().int().describe('The version the row now holds.'),
    days: z
      .number()
      .int()
      .describe('How many days were stored, which can be fewer than were sent: empty days are dropped.'),
  })
  .meta({ id: 'SavedItinerary' });

export type SavedItineraryResponseDto = z.infer<typeof savedItineraryResponseSchema>;

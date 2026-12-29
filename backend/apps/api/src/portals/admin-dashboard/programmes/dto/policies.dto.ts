import { z } from 'zod';

import {
  MAX_FREE_CANCELLATION_HOURS,
  MAX_POLICY_LIST,
  MAX_REFUND_TIERS,
  TRIP_LEVELS,
  TRIP_STYLES,
} from '../../../../modules/catalog/index.js';
import { bilingualText, programmeVersion } from './upsert-programme.dto.js';

/**
 * What a programme promises — `UC-S03`, criterion 3.
 *
 * The field names are **the prototype's own** (`peInfoVals`), and they are not ours to tidy:
 * `freeH` and `rules` are read by `bookingTermsOf`, which snapshots them onto every booking
 * (`D7`), and by `refundOnCancellation`, which computes a refund from that snapshot (`D59`). Both
 * have been shipped and tested since `TP-34` and `TP-52` against a column no screen has ever
 * written, so a policy stored under a nicer spelling would type-check, pass its own tests, and
 * silently refund nobody.
 */

const time = (what: string): z.ZodNullable<z.ZodString> =>
  z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/u, 'Write the time as HH:MM on a 24-hour clock.')
    .nullable()
    .describe(what);

/**
 * One step of the published policy. **It carries no model id and is inlined on purpose.**
 *
 * A named model cannot be shared between a request body and a response (`upsert-programme.dto.ts`
 * explains why), and naming it twice would be two spellings of one concept in one document. It is
 * used in exactly one place on each side, so inlining costs a reader nothing.
 */
const refundTierSchema = z
  .object({
    days: z.number().int().min(0).max(365).describe('At least this many days before departure.'),
    pct: z.number().int().min(0).max(100).describe('Gives this percentage of the trip price back.'),
  })
  .describe("One step of the published policy: the site's own *“{d}+ days before: {p}% back”* line.")
  .meta({ example: { days: 30, pct: 50 } });

/** Where travellers are collected in one city. Inlined, for the reason above. */
const pickupSchema = <Text extends z.ZodType>(text: Text) =>
  z.object({
    citySlug: z
      .string()
      .min(1)
      .max(80)
      .describe('The city this pickup is in. It must be a city the programme visits.'),
    text: text.describe('Where travellers are collected — a hotel lobby, a meeting point.'),
    time: time('When they are collected, on a 24-hour clock, or null.'),
  });

/** One question and its answer. Inlined, for the reason above. */
const faqSchema = <Text extends z.ZodType>(text: Text) =>
  z.object({
    question: text.describe('The question, as a traveller would ask it.'),
    answer: text.describe('The answer. An answer with no question is refused.'),
  });

/**
 * Everything the policies tab holds, **parameterised by how the document spells bilingual text**.
 *
 * The save body references `BilingualText` and the read references `Translated`, for the reason
 * in `upsert-programme.dto.ts`; the twenty-odd fields are still described once here. Writing them
 * twice is how the form a person fills in and the form they reopen stop agreeing.
 */
export const policyFields = <Text extends z.ZodType>(text: Text) => ({
  freeH: z
    .number()
    .int()
    .min(0)
    .max(MAX_FREE_CANCELLATION_HOURS)
    .describe(
      'Cancel free up to this many hours before departure. **0 means no free window at all**, ' +
        'not "free right up to departure" — and it is the setting a programme that sells on ' +
        'refund steps uses, because a window of any length puts every step out of reach (`D59`).',
    ),
  rules: z
    .array(refundTierSchema)
    .max(MAX_REFUND_TIERS)
    .describe(
      'What comes back outside the window. The free window and these steps are **alternatives, ' +
        'not layers**: the window is a cliff, and outside it the highest step still met decides. ' +
        'Two steps at the same number of days are refused, because then the refund would depend ' +
        'on which was typed first.',
    ),
  noteEn: z.string().max(2000).describe('A sentence shown under the policy, in English.'),
  noteAr: z.string().max(2000).describe('The same, in Arabic.'),
  meetEn: z.string().max(2000).describe('Where the trip starts, in English.'),
  meetAr: z.string().max(2000).describe('Where the trip starts, in Arabic.'),
  endEn: z.string().max(2000).describe('Where it ends, in English.'),
  endAr: z.string().max(2000).describe('Where it ends, in Arabic.'),
  accessEn: z.string().max(2000).describe('How accessible it is, in English.'),
  accessAr: z.string().max(2000).describe('How accessible it is, in Arabic.'),
  seasonEn: z.string().max(2000).describe('What the season is like, in English.'),
  seasonAr: z.string().max(2000).describe('What the season is like, in Arabic.'),
  pickup: z.boolean().describe('Whether travellers are collected from where they are staying.'),
  pickups: z
    .array(pickupSchema(text))
    .max(MAX_POLICY_LIST)
    .describe('One per city the programme visits. A city it does not visit is refused.'),
  start: time('The hour the trip itself starts, or null.'),
  style: z.enum(TRIP_STYLES).describe('Whether it runs as a shared group or privately.').meta({
    id: 'TripStyle',
  }),
  level: z.enum(TRIP_LEVELS).describe('How demanding it is.').meta({ id: 'TripLevel' }),
  langs: z
    .array(z.string().min(2).max(8))
    .max(MAX_POLICY_LIST)
    .describe('Language codes the guide speaks. Listed once each.'),
  guideId: z
    .uuid()
    .nullable()
    .describe('The guide shown on the programme page, or null for whoever is free.'),
  groupMax: z.number().int().min(1).max(200).nullable().describe('The largest group, or null.'),
  minAge: z.number().int().min(0).max(120).nullable().describe('The youngest traveller, or null.'),
  bringEn: z
    .array(z.string().max(400))
    .max(MAX_POLICY_LIST)
    .describe('What to bring, in English. Blank lines are dropped.'),
  bringAr: z.array(z.string().max(400)).max(MAX_POLICY_LIST).describe('What to bring, in Arabic.'),
  faq: z.array(faqSchema(text)).max(MAX_POLICY_LIST).describe('Questions and answers, in both languages.'),
});

export const POLICY_DESCRIPTION = 'Everything the policies tab holds, every time. A form and not a patch.';

export const POLICY_EXAMPLE = {
  freeH: 0,
  rules: [
    { days: 30, pct: 50 },
    { days: 14, pct: 25 },
  ],
  noteEn: 'Cancellations are counted from the day the trip starts.',
  noteAr: 'يُحتسب الإلغاء من يوم بداية الرحلة.',
  meetEn: 'Luxor airport, arrivals hall.',
  meetAr: 'مطار الأقصر، صالة الوصول.',
  endEn: 'Aswan airport.',
  endAr: 'مطار أسوان.',
  accessEn: 'Two of the temples have steps and no ramp.',
  accessAr: 'يوجد درج بلا منحدر في معبدين.',
  seasonEn: 'Hot from June to September.',
  seasonAr: 'حار من يونيو إلى سبتمبر.',
  pickup: true,
  pickups: [{ citySlug: 'luxor', text: { en: 'Hotel lobby', ar: 'بهو الفندق' }, time: '07:15' }],
  start: '08:00',
  style: 'shared',
  level: 'easy',
  langs: ['en', 'ar'],
  guideId: null,
  groupMax: 16,
  minAge: 6,
  bringEn: ['A sunhat', 'Comfortable shoes'],
  bringAr: ['قبعة للشمس', 'حذاء مريح'],
  faq: [
    {
      question: { en: 'Is lunch included?', ar: 'هل الغداء مشمول؟' },
      answer: { en: 'On three of the five days.', ar: 'في ثلاثة من الأيام الخمسة.' },
    },
  ],
} as const;

export const programmePolicySchema = z
  .object(policyFields(bilingualText))
  .describe(POLICY_DESCRIPTION)
  .meta({ id: 'ProgrammePolicyEdits', example: POLICY_EXAMPLE });

export const savePoliciesBodySchema = z
  .object({ version: programmeVersion, policy: programmePolicySchema })
  .meta({ id: 'SavePolicies' });

export type SavePoliciesBodyDto = z.infer<typeof savePoliciesBodySchema>;

export const savedPoliciesResponseSchema = z
  .object({ version: z.number().int().describe('The version the row now holds.') })
  .meta({ id: 'SavedPolicies' });

export type SavedPoliciesResponseDto = z.infer<typeof savedPoliciesResponseSchema>;

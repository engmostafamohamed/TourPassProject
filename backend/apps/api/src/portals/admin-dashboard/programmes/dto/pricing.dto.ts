import { z } from 'zod';

import {
  CHILD_PCT,
  MAX_CHILD_AGE,
  MAX_SEASONS,
  MAX_TIERS,
  SEASON_PCT,
  TIER_PCT,
} from '../../../../modules/pricing/index.js';
import { MAX_OFF_PCT, MAX_SEAT_LIMIT } from '../../../../modules/promotions/index.js';
import { TERM_LIMITS } from '../../../../modules/settings/index.js';
import { companyTermsSchema, programmeVersion } from './upsert-programme.dto.js';

/**
 * What a programme charges — `UC-S05`.
 *
 * The groups and their order are the prototype's pricing tab (`design/tourpass-admin.html`,
 * `px-child` through `px-pay`), and the bounds are the ones `peErrors` already enforces. The
 * amounts are **minor units** rather than the prototype's dollars (`CLAUDE.md`).
 *
 * **The fields are written once and the schema is built twice**, for the reason
 * `upsert-programme.dto.ts` gives: an input schema and an output schema of the same object are
 * genuinely different documents — zod drops `additionalProperties: false` on the way in — so one
 * `id` cannot carry both, and writing the twenty-odd descriptions twice is how the form a planner
 * fills in and the form they reopen stop agreeing.
 */

const money = (what: string) => z.number().int().min(0).max(100_000_000).describe(what);

const pricingFields = () => ({
  child: z
    .object({
      on: z.boolean().describe('Whether a child is charged a reduced price at all.'),
      ageFrom: z
        .number()
        .int()
        .min(0)
        .max(MAX_CHILD_AGE)
        .describe('The youngest age charged as a child. Below it a traveller is an infant and free.'),
      ageTo: z.number().int().min(0).max(MAX_CHILD_AGE).describe('The oldest age charged as a child.'),
      pct: z
        .number()
        .int()
        .min(CHILD_PCT.min)
        .max(CHILD_PCT.max)
        .describe('What share of the adult price a child pays, as a percentage.'),
    })
    .describe('What a child pays. **A child takes a seat whether they are charged or not** (`D48`).'),
  single: z
    .object({
      on: z.boolean().describe('Whether a room to yourself is offered. Never on a day trip.'),
      amountMinor: money('The supplement for a room to yourself, in minor units.'),
    })
    .describe('The single-room supplement. Added after every discount, because it is a room and not a seat.'),
  seasons: z
    .array(
      z.object({
        from: z.iso.date().describe('The first day of the season, `2027-07-01`.'),
        to: z.iso.date().nullable().describe('The last day, or null for a season one day long.'),
        pct: z
          .number()
          .int()
          .min(SEASON_PCT.min)
          .max(SEASON_PCT.max)
          .describe(
            'What it does to the price, as a percentage. **It may be negative**: a quiet-season ' +
              'discount is a season as much as a peak surcharge. 0 is refused, because a season ' +
              'that changes nothing is a row nobody meant to add.',
          ),
      }),
    )
    .max(MAX_SEASONS)
    .describe('Dates that cost more, or less. The first one a departure falls inside decides.'),
  tiers: z
    .array(
      z.object({
        minPax: z.number().int().min(2).max(200).describe('The rule applies from this many travellers up.'),
        pct: z
          .number()
          .int()
          .min(TIER_PCT.min)
          .max(TIER_PCT.max)
          .describe('How much comes off, as a percentage.'),
      }),
    )
    .max(MAX_TIERS)
    .describe('Group discounts. The largest one a party reaches decides; two at the same size are refused.'),
  vehicle: z
    .object({
      on: z.boolean().describe('Whether the trip is sold by the vehicle rather than by the seat.'),
      amountMinor: money('What one vehicle costs, in minor units.'),
      capacity: z.number().int().min(1).max(60).describe('How many travellers one vehicle seats.'),
    })
    .describe('A private vehicle. It **replaces** the per-seat price and skips the group tier.'),
});

const termFields = () => ({
  depositPct: z
    .number()
    .int()
    .min(TERM_LIMITS.depositPct.min)
    .max(TERM_LIMITS.depositPct.max)
    .nullable()
    .describe(
      'What confirms a booking, or **null to follow the company** (`D72`). 0 is a figure; null is not.',
    ),
  balanceDueDays: z
    .number()
    .int()
    .min(TERM_LIMITS.balanceDueDays.min)
    .max(TERM_LIMITS.balanceDueDays.max)
    .nullable()
    .describe('How many days before departure the rest falls due, or null to follow the company.'),
  reminderDays: z
    .number()
    .int()
    .min(TERM_LIMITS.reminderDays.min)
    .max(TERM_LIMITS.reminderDays.max)
    .nullable()
    .describe('How many days before that the traveller is reminded, or null to follow the company.'),
});

const dealFields = () => ({
  offPct: z
    .number()
    .min(0)
    .max(MAX_OFF_PCT)
    .describe(
      'What comes off, as a percentage. Half-percentages are allowed; 0 with `active` off is no deal.',
    ),
  endsAt: z.iso
    .datetime()
    .nullable()
    .describe('When the price goes back up, or null for a deal with no end. Ignored while `rolling`.'),
  rolling: z
    .boolean()
    .describe(
      'Whether the countdown restarts instead of running out. **A rolling deal publishes no end ' +
        'time to a visitor**: a clock that never reaches zero is a lie about scarcity (`deal.ts`). ' +
        'The planner still reads back the time they set.',
    ),
  seatLimit: z
    .number()
    .int()
    .min(1)
    .max(MAX_SEAT_LIMIT)
    .nullable()
    .describe('How many seats may be sold at this price, or null for no limit.'),
  active: z.boolean().describe('Whether it is running at all.'),
});

const PRICING_EXAMPLE = {
  child: { on: true, ageFrom: 2, ageTo: 11, pct: 70 },
  single: { on: true, amountMinor: 18_000 },
  seasons: [{ from: '2027-07-01', to: '2027-08-31', pct: 30 }],
  tiers: [{ minPax: 4, pct: 10 }],
  vehicle: { on: false, amountMinor: 0, capacity: 4 },
} as const;

const DEAL_EXAMPLE = {
  offPct: 15,
  endsAt: '2027-02-01T21:59:00.000Z',
  rolling: false,
  seatLimit: 20,
  active: true,
} as const;

const TERMS_EXAMPLE = { depositPct: null, balanceDueDays: null, reminderDays: 3 } as const;

/* ---------- the save ---------- */

export const savePricingBodySchema = z
  .object({
    version: programmeVersion,
    pricing: z
      .object(pricingFields())
      .describe('Every pricing rule, every time. A form and not a patch (`D65`).')
      .meta({
        id: 'PricingEdits',
        example: PRICING_EXAMPLE,
      }),
    deal: z.object(dealFields()).describe('The one discount a visitor sees before entering anything.').meta({
      id: 'DealEdits',
      example: DEAL_EXAMPLE,
    }),
    terms: z
      .object(termFields())
      .describe('What this programme asks for up front, or null on each to follow the company.')
      .meta({ id: 'PaymentTermEdits', example: TERMS_EXAMPLE }),
  })
  .meta({ id: 'SavePricing' });

export type SavePricingBodyDto = z.infer<typeof savePricingBodySchema>;

export const savedPricingResponseSchema = z
  .object({ version: z.number().int().describe('The version the row now holds.') })
  .meta({ id: 'SavedPricing' });

export type SavedPricingResponseDto = z.infer<typeof savedPricingResponseSchema>;

/* ---------- the read ---------- */

export const programmePricingResponseSchema = z
  .object({
    version: z.number().int().describe('Send this back with the save, or it is refused (`D65`).'),
    programmeType: z
      .string()
      .describe('`package`, `route` or `day`. A day trip has no single room to offer.'),
    basePriceMinor: z.number().int().describe('The rack rate the rules are applied to.'),
    currency: z.string().length(3).describe('The currency every amount here is in.'),
    pricing: z.object(pricingFields()).meta({ id: 'ProgrammePricing', example: PRICING_EXAMPLE }),
    deal: z.object(dealFields()).meta({ id: 'ProgrammeDeal', example: DEAL_EXAMPLE }),
    terms: z.object(termFields()).meta({ id: 'ProgrammeTerms', example: TERMS_EXAMPLE }),
    companyTerms: companyTermsSchema,
  })
  .describe('Everything the pricing tab opens on, from one read of one version.')
  .meta({ id: 'ProgrammePricingSheet' });

export type ProgrammePricingResponseDto = z.infer<typeof programmePricingResponseSchema>;

/* ---------- the preview ---------- */

export const previewPricingBodySchema = z
  .object({
    pricing: z.object(pricingFields()).meta({ id: 'PreviewPricing', example: PRICING_EXAMPLE }),
    dealOffPct: z
      .number()
      .min(0)
      .max(MAX_OFF_PCT)
      .describe('What the deal on the form takes off. 0 shows the rules on their own.'),
    terms: z.object(termFields()).meta({ id: 'PreviewTerms', example: TERMS_EXAMPLE }),
    adults: z.number().int().min(1).max(200).describe('How many adults the preview is for.'),
    children: z.number().int().min(0).max(200).describe('How many children, in the age range above.'),
    singleRooms: z
      .number()
      .int()
      .min(0)
      .max(200)
      .describe('How many of the adults want a room to themselves.'),
    date: z.iso
      .date()
      .nullable()
      .describe(
        'The departure day to price, or null for the standard price. A day the programme does ' +
          'not run is priced at the base price rather than refused: asking what August costs ' +
          "before August's dates exist is a reasonable question.",
      ),
  })
  .describe('A rule set that has not been saved, and the party to price it for.')
  .meta({
    id: 'PreviewPricingRequest',
    example: {
      pricing: PRICING_EXAMPLE,
      dealOffPct: 0,
      terms: TERMS_EXAMPLE,
      adults: 2,
      children: 1,
      singleRooms: 0,
      date: '2027-07-15',
    },
  });

export type PreviewPricingBodyDto = z.infer<typeof previewPricingBodySchema>;

export const quotePreviewResponseSchema = z
  .object({
    currency: z.string().length(3).describe('What every amount below is in.'),
    listPriceMinor: z.number().int().describe('The rack rate for one adult, before any rule touched it.'),
    adultFullMinor: z.number().int().describe('One adult after the season and the tier, before the deal.'),
    adultMinor: z.number().int().describe('What one adult actually pays.'),
    childMinor: z.number().int().describe('What one child actually pays. 0 with no child rule.'),
    seasonPct: z.number().describe('What the season did, as a percentage. 0 for none.'),
    tierPct: z.number().describe('What the group tier took off. 0 for none.'),
    dealOffPct: z.number().describe('What the deal took off.'),
    perVehicle: z
      .boolean()
      .describe('True when the trip is sold by the vehicle, so `adultMinor` is a share.'),
    vehicles: z.number().int().describe('How many vehicles this party needs. 0 when it is sold by the seat.'),
    tripMinor: z.number().int().describe('The seats, or the vehicles, after every rule.'),
    singleSupplementMinor: z.number().int().describe('What the single rooms add.'),
    totalMinor: z.number().int().describe('What this party pays for the trip.'),
    depositMinor: z.number().int().describe('What confirms the booking.'),
    balanceMinor: z.number().int().describe('What is left after the deposit.'),
    balanceDueOn: z.iso.date().nullable().describe('The day the rest falls due, or null without a date.'),
    depositPct: z.number().int().describe('The percentage used, resolved from the programme or the company.'),
    balanceDueDays: z.number().int().describe('The window used, resolved the same way.'),
  })
  .describe('What this party would pay under the rules as they stand. **Nothing is saved.**')
  .meta({ id: 'QuotePreview' });

export type QuotePreviewResponseDto = z.infer<typeof quotePreviewResponseSchema>;

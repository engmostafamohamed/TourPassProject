import { z } from 'zod';

import {
  BOOKING_STATUSES,
  CANCELLABLE_STATUSES,
  REFUND_REASONS,
  type CancellationPreview,
} from '../../../../modules/booking/index.js';
import { translated } from '../../../../platform/http/index.js';

/** Why a cancellation is refused, as the page spells it. The list is the domain's. */
export const CANCELLATION_PROBLEMS = ['already_cancelled', 'trip_started', 'not_cancellable'] as const;

/**
 * What cancelling this trip would do — `UC-B13`, criterion 1.
 *
 * Every figure is the server's. A page that worked the refund out for itself would be the
 * frontend deciding money, and would have to carry a copy of the policy to do it.
 */
export const cancellationPreviewSchema = z
  .object({
    ref: z.string().meta({ example: 'TP-EG11-3201' }),
    status: z
      .enum(BOOKING_STATUSES)
      .describe(`The booking as it stands. Cancellable from: ${CANCELLABLE_STATUSES.join(', ')}.`)
      .meta({ example: 'confirmed' }),
    programmeTitle: translated.describe('What the programme is called.'),
    startDate: z
      .string()
      .describe('The day the trip leaves, as a Cairo calendar day.')
      .meta({ example: '2027-01-02' }),
    currency: z.string().meta({ example: 'USD' }),
    totalMinor: z.int().describe('The whole trip price.').meta({ example: 138_000 }),
    paidMinor: z.int().describe('What has been paid so far.').meta({ example: 27_600 }),
    refundMinor: z
      .int()
      .describe('What the policy gives back if the trip is cancelled now. 0 is a real answer.')
      .meta({ example: 27_600 }),
    pctBack: z
      .int()
      .describe('The percentage of the trip price that refund is, 0-100.')
      .meta({ example: 100 }),
    reason: z
      .enum(REFUND_REASONS)
      .describe(
        'Why the refund came to what it did. `free_window` is inside the free-cancellation ' +
          'window, `tier` is a `{ days, pct }` step of the policy, `nothing_paid` is a booking ' +
          'that has paid nothing yet, and `window_closed` is too late for either.',
      )
      .meta({ example: 'free_window' }),
    tier: z
      .object({
        days: z.int().describe('Days before departure this step applies from.').meta({ example: 30 }),
        pct: z.int().describe('Percentage of the trip price it gives back.').meta({ example: 50 }),
      })
      .nullable()
      .describe('The step that decided it, so the page can name the threshold. Null when none did.'),
    problem: z
      .enum(CANCELLATION_PROBLEMS)
      .nullable()
      .describe(
        'Null when the trip can be cancelled. Otherwise why it cannot — a trip that has already ' +
          'started is not cancellable here, and one already cancelled needs nothing.',
      ),
    freeCancellationHours: z
      .int()
      .describe('The free-cancellation window this booking agreed to, in hours. 0 means none.')
      .meta({ example: 24 }),
  })
  .meta({ id: 'CancellationPreview' });

export type CancellationPreviewDto = z.infer<typeof cancellationPreviewSchema>;

/** Checked by the compiler rather than trusted: a field renamed in the query fails here. */
export const CANCELLATION_PREVIEW_FROM: (p: CancellationPreview) => CancellationPreviewDto = (p) => ({
  ref: p.ref,
  status: p.status,
  programmeTitle: p.programmeTitle,
  startDate: p.startDate,
  currency: p.currency,
  totalMinor: p.totalMinor,
  paidMinor: p.paidMinor,
  refundMinor: p.refundMinor,
  pctBack: p.pctBack,
  reason: p.reason,
  tier: p.tier === null ? null : { days: p.tier.days, pct: p.tier.pct },
  problem: p.problem,
  freeCancellationHours: p.freeCancellationHours,
});

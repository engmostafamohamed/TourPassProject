import { z } from 'zod';

import { normaliseVoucherCode } from '../../../../modules/promotions/index.js';

/**
 * A voucher code, as a visitor types it.
 *
 * One definition for all three endpoints that take one — the quote a page reads, the quote a
 * visitor commits to, and the booking itself — because a stored quote and the booking made
 * against it are **compared** (`TP-369`), and two spellings of the same code would be a mismatch
 * that refuses a booking nobody changed.
 *
 * It normalises rather than validates a shape. Codes are issued by TourPass in marketing and
 * nothing says they look like `TP-SOMETHING`, so refusing a pattern here would refuse a code the
 * admin screen will happily create. An unknown code is answered by the quote, with a reason.
 */
const MAX_CODE = 40;

export const voucherCodeSchema = z
  .string()
  .max(MAX_CODE)
  .transform(normaliseVoucherCode)
  .describe(
    'A voucher code. Trimmed and upper-cased, so a code is matched however it was typed. An ' +
      'unknown, expired, used-up, inactive or out-of-scope code is reported on the quote with ' +
      'the reason rather than refused, so the price always comes back (UC-B06).',
  )
  .meta({ example: 'TP-WELCOME10' });

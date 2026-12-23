import { Injectable } from '@nestjs/common';
import { cairoDay, DomainError, fieldProblem } from '@tourpass/shared';

import type { PrismaTransaction } from '../../../../platform/database/transaction.js';
import { normaliseVoucherCode } from '../../domain/voucher-code.js';
import { voucherProblem, type VoucherProblem } from '../../domain/voucher.js';

/**
 * Spends one use of a voucher on a booking.
 *
 * **It takes the transaction rather than opening one**, for the reason `TakeSeatsCommand` gives:
 * the use and the booking row have to move together. A use spent on a booking that was never
 * written is a discount nobody received and a code somebody else cannot have.
 *
 * **The voucher is checked again here, under a lock, and not trusted from the quote.** A quote
 * lives half an hour (`TP-369`) and a voucher can run out inside it -- "first 100 bookings only"
 * is a promise with money behind it, and the hundred-and-first booking must not get the discount
 * because the hundredth had not been made when its quote was read.
 */
@Injectable()
export class RedeemVoucherCommand {
  /**
   * Records the redemption and spends the use, or throws.
   *
   * @throws `VALIDATION_FAILED` naming `voucher` when the code is no longer usable. A booking is
   *   refused rather than quietly charged the undiscounted price: the visitor agreed to a total
   *   and charging another one is what `D7` and `TP-369` exist to prevent.
   */
  async run(
    tx: PrismaTransaction,
    input: { code: string; bookingId: string; programmeId: string; discountMinor: number },
    now: Date = new Date(),
  ): Promise<void> {
    const code = normaliseVoucherCode(input.code);

    // `FOR UPDATE` holds the row until this transaction ends, so two bookings racing for the last
    // use of a limited code queue up and the second one reads the truth. `$queryRaw` because
    // Prisma has no `FOR UPDATE`; the code is bound as `$1` and cannot carry SQL with it.
    //
    // By code, not by id: `vouchers.code` is unique, and the quote reports the code rather than
    // the id -- a public response has no business carrying a primary key, and looking the id up
    // first would be a read of the same row the lock is about to take anyway.
    const rows = await tx.$queryRaw<
      {
        code: string;
        kind: string;
        value: number;
        scope: string;
        programme_id: string | null;
        expires_on: Date | null;
        usage_limit: number | null;
        used_count: number;
        active: boolean;
        id: string;
      }[]
    >`SELECT id, code, kind, value, scope, programme_id, expires_on, usage_limit, used_count, active
        FROM vouchers WHERE code = ${code} FOR UPDATE`;

    const row = rows[0];
    if (!row) throw refusal('not_found', code);

    const problem = voucherProblem(
      {
        code: row.code,
        kind: row.kind as 'percent' | 'fixed',
        value: row.value,
        scope: row.scope as 'all' | 'programme' | 'customer',
        programmeId: row.programme_id,
        expiresOn: row.expires_on ? row.expires_on.toISOString().slice(0, 10) : null,
        usageLimit: row.usage_limit,
        usedCount: row.used_count,
        active: row.active,
      },
      { today: cairoDay(now), programmeId: input.programmeId },
    );

    if (problem) throw refusal(problem, row.code);

    await tx.voucherRedemption.create({
      data: {
        voucherId: row.id,
        bookingId: input.bookingId,
        discountMinor: input.discountMinor,
      },
    });

    await tx.voucher.update({
      where: { id: row.id },
      data: { usedCount: { increment: 1 } },
    });
  }
}

/**
 * The one shape for "which input was wrong" (`D51`). The voucher code is something the visitor
 * typed, so a refusal names the field they can change and the reason they can read.
 */
function refusal(reason: VoucherProblem | 'not_found', code: string): DomainError {
  const message = `The voucher ${code} cannot be used on this booking.`;

  return new DomainError('VALIDATION_FAILED', message, fieldProblem('voucher', reason, message));
}

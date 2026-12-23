import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/**
 * Gives back the use a cancelled booking had taken (`UC-B06`, third criterion).
 *
 * **Deleting the redemption is what makes this idempotent**, which a job handler has to be:
 * pg-boss delivers at least once, so the same `BookingCancelled` can arrive twice. The row is the
 * record that a use is outstanding, so removing it and decrementing together means a second
 * delivery finds nothing and changes nothing. Keeping the row and only decrementing would let the
 * count fall once per delivery, and the two numbers would then disagree about the same voucher.
 *
 * The history is not lost: `Booking.priceSnapshot` records the discount that was agreed, and that
 * is where a cancelled booking's money belongs.
 */
@Injectable()
export class ReleaseVoucherCommand {
  constructor(private readonly prisma: PrismaService) {}

  /** @returns how many uses were given back: 0 when the booking had no voucher. */
  async run(bookingId: string): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      // One row at most: `@@unique([voucherId, bookingId])`, and a booking carries one code.
      const redemption = await tx.voucherRedemption.findFirst({
        where: { bookingId },
        select: { id: true, voucherId: true },
      });

      if (!redemption) return 0;

      await tx.voucherRedemption.delete({ where: { id: redemption.id } });

      // Never below zero. `used_count` is also written by the seed, from the prototype's own demo
      // figures, so it is not guaranteed to equal the number of redemption rows -- and a negative
      // count would make a limited voucher usable for ever.
      const voucher = await tx.voucher.findUnique({
        where: { id: redemption.voucherId },
        select: { usedCount: true },
      });

      await tx.voucher.update({
        where: { id: redemption.voucherId },
        data: { usedCount: Math.max((voucher?.usedCount ?? 1) - 1, 0) },
      });

      return 1;
    });
  }
}

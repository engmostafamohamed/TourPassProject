import { Injectable } from '@nestjs/common';
import { cairoDay } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { normaliseVoucherCode } from '../../domain/voucher-code.js';
import { VOUCHER_PROBLEMS, voucherProblem, type VoucherKind } from '../../domain/voucher.js';

/**
 * Why a code did not work. `not_found` is the query's own answer; the rest are the domain's.
 *
 * A list rather than a union, because the contract publishes it: the response schema reads this
 * array, so a reason added here appears in the OpenAPI document and in every generated client
 * without anybody copying it. A hand-written enum beside it is the drift this repository has
 * recorded five times.
 */
export const VOUCHER_REFUSALS = [...VOUCHER_PROBLEMS, 'not_found'] as const;

export type VoucherRefusal = (typeof VOUCHER_REFUSALS)[number];

export type VoucherCheck =
  | { usable: true; voucherId: string; code: string; kind: VoucherKind; value: number }
  | { usable: false; code: string; refusal: VoucherRefusal };

/**
 * Whether a code may be used on a booking of this programme, and what it offers.
 *
 * **It answers rather than throws**, because a quote with a bad code still has a price to report:
 * a visitor who mistypes a code must see the trip's real total *and* be told what went wrong, and
 * a 422 would leave the page with neither (`UC-B06`).
 *
 * **`not_found` and `inactive` are told apart on purpose.** A voucher is not an account -- the
 * codes are printed in marketing -- so there is nothing to protect by blurring them, and the
 * acceptance criterion asks for an inactive code to be explained.
 */
@Injectable()
export class ValidateVoucherQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(rawCode: string, programmeId: string, now: Date = new Date()): Promise<VoucherCheck> {
    const code = normaliseVoucherCode(rawCode);

    const voucher = await this.prisma.voucher.findUnique({
      where: { code },
      select: {
        id: true,
        code: true,
        kind: true,
        value: true,
        scope: true,
        programmeId: true,
        expiresOn: true,
        usageLimit: true,
        usedCount: true,
        active: true,
      },
    });

    if (!voucher) return { usable: false, code, refusal: 'not_found' };

    const problem = voucherProblem(
      {
        ...voucher,
        // The column is a `date`, so the instant is midnight UTC of the day it names and the day
        // is what the rule compares. Today is Cairo's day, never the server's (`D12`).
        expiresOn: voucher.expiresOn ? voucher.expiresOn.toISOString().slice(0, 10) : null,
      },
      { today: cairoDay(now), programmeId },
    );

    if (problem) return { usable: false, code: voucher.code, refusal: problem };

    return {
      usable: true,
      voucherId: voucher.id,
      code: voucher.code,
      kind: voucher.kind,
      value: voucher.value,
    };
  }
}

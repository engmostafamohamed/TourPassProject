import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { dealEditsOf, type DealEdits } from '../../../promotions/index.js';
import { CompanyTermsQuery, type PaymentTerms, type ProgrammePaymentTerms } from '../../../settings/index.js';
import { editsFrom, type PricingEdits } from '../../domain/rule-edits.js';
import { asRuleRows } from '../../domain/rule-rows.js';

/** Everything the pricing tab opens on, in one read. */
export interface ProgrammePricingSheet {
  /** The programme's own version, which the save is checked against (`D65`). */
  version: number;
  /** `package`, `route` or `day`: a day trip has no single room to offer. */
  programmeType: string;
  /** The rack rate the rules are applied to, so the preview can be read against something. */
  basePriceMinor: number;
  currency: string;
  pricing: PricingEdits;
  deal: DealEdits;
  terms: ProgrammePaymentTerms;
  /** What each empty term falls back to, shown as the placeholder in the form (`D72`). */
  companyTerms: PaymentTerms;
}

/**
 * The five pricing rules, the deal and the payment terms of one programme, as the admin edits them.
 *
 * One read for the whole tab, the arrangement `TP-56` settled for the editor: a save is checked
 * against one version, so every field on the form has to have come from one read of it.
 *
 * It reads three modules' tables through two of them — `pricing_rules` is its own, the deal comes
 * from promotions and the company's figures from settings — because the form is one form. The
 * alternative, three requests the browser joins, would let a planner save a version that no
 * single read ever held.
 */
@Injectable()
export class ProgrammePricingQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly companyTerms: CompanyTermsQuery,
  ) {}

  async run(programmeId: string): Promise<ProgrammePricingSheet> {
    const row = await this.prisma.programme.findUnique({
      where: { id: programmeId },
      select: {
        version: true,
        basePriceMinor: true,
        currency: true,
        depositPct: true,
        balanceDueDays: true,
        reminderDays: true,
        type: { select: { code: true } },
        pricingRules: {
          select: {
            kind: true,
            fromDate: true,
            toDate: true,
            minPax: true,
            childAgeFrom: true,
            childAgeTo: true,
            pct: true,
            amountMinor: true,
            vehicleCapacity: true,
          },
          // The order a planner typed them in. `seasonRule` sorts by start date when it reads
          // them for a price, so which season a date falls inside does not depend on this.
          orderBy: { createdAt: 'asc' },
        },
        deals: {
          where: { active: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { offPct: true, endsAt: true, rolling: true, seatLimit: true, active: true },
        },
      },
    });

    if (!row) throw new DomainError('NOT_FOUND', 'No programme with that id.');

    return {
      version: row.version,
      programmeType: row.type.code,
      basePriceMinor: row.basePriceMinor,
      currency: row.currency,
      pricing: editsFrom(asRuleRows(row.pricingRules)),
      deal: dealEditsOf(row.deals[0] ?? null),
      terms: {
        depositPct: row.depositPct,
        balanceDueDays: row.balanceDueDays,
        reminderDays: row.reminderDays,
      },
      companyTerms: await this.companyTerms.run(),
    };
  }
}

import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { versionConflict } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { RecordAuditCommand } from '../../../audit/index.js';
import { assertProgrammeEditable, type ProgrammeStatus } from '../../../catalog/index.js';
import { dealEditsProblem, SaveDealCommand, type DealEdits } from '../../../promotions/index.js';
import {
  CompanyTermsQuery,
  paymentTermsOf,
  paymentTermsProblem,
  type ProgrammePaymentTerms,
} from '../../../settings/index.js';
import { pricingEditsProblem, rulesFrom, type PricingEdits } from '../../domain/rule-edits.js';

export interface PricingEditsInput {
  pricing: PricingEdits;
  deal: DealEdits;
  terms: ProgrammePaymentTerms;
}

export interface SavedPricing {
  version: number;
}

/**
 * The five pricing rules, the deal and the payment terms of one programme — `UC-S05`.
 *
 * ## The rules are replaced, not diffed
 *
 * A season has no identity a form can send back: two seasons over the same dates **are** the
 * same season, and a planner who deletes the second row and adds a third has not renamed
 * anything. So the programme's `pricing_rules` rows are deleted and written again, which is the
 * argument `TP-57` already made for `blackout_periods` and `TP-56` for the gallery's order.
 *
 * Nothing is lost by it. A rule carries no state of its own — no count, no history, nothing a
 * booking points at — which is exactly what makes the deal the opposite case: `deals.seats_sold`
 * is a count of real bookings, so `SaveDealCommand` updates that row in place.
 *
 * ## One transaction, three tables, two other modules
 *
 * `pricing_rules` is this module's; `programmes` is the catalogue's and `deals` is promotions'.
 * The form is one form, so the save is one transaction, and this is the only module that imports
 * all three — the arrangement `TP-76` settled when a job needed to see two halves at once.
 */
@Injectable()
export class SavePricingCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: RecordAuditCommand,
    private readonly saveDeal: SaveDealCommand,
    private readonly companyTerms: CompanyTermsQuery,
  ) {}

  async run(
    programmeId: string,
    version: number,
    input: PricingEditsInput,
    actor: { id: string; ip?: string | null },
    now: Date = new Date(),
  ): Promise<SavedPricing> {
    const rules = under('pricing', pricingEditsProblem(input.pricing));

    if (rules) throw new DomainError('VALIDATION_FAILED', firstMessage(rules), rules);

    const deal = under('deal', dealEditsProblem(input.deal, now));

    if (deal) throw new DomainError('VALIDATION_FAILED', firstMessage(deal), deal);

    // Resolved before it is checked: a programme may follow the company for either window, and
    // a check made on the stored nulls would pass a form that reminds a fortnight too early.
    const company = await this.companyTerms.run();
    const terms = under('terms', paymentTermsProblem(paymentTermsOf(input.terms, company)));

    if (terms) throw new DomainError('VALIDATION_FAILED', firstMessage(terms), terms);

    const rows = rulesFrom(input.pricing);

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.programme.findUnique({
        where: { id: programmeId },
        select: {
          status: true,
          version: true,
          depositPct: true,
          balanceDueDays: true,
          reminderDays: true,
          pricingRules: { select: { kind: true, pct: true, amountMinor: true, minPax: true } },
          deals: {
            where: { active: true },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { offPct: true, endsAt: true, rolling: true, seatLimit: true },
          },
        },
      });

      if (!before) throw new DomainError('NOT_FOUND', 'No programme with that id.');

      assertProgrammeEditable(before.status as ProgrammeStatus);

      // The version first, so a refused save writes nothing at all — including the rules, which
      // are deleted before they are written and would otherwise leave the programme priced at
      // its base price for the moment the transaction was open.
      const saved = await tx.programme.updateMany({
        where: { id: programmeId, version },
        data: {
          depositPct: input.terms.depositPct,
          balanceDueDays: input.terms.balanceDueDays,
          reminderDays: input.terms.reminderDays,
          version: { increment: 1 },
        },
      });

      if (saved.count === 0) throw versionConflict('programme', version, before.version);

      await tx.pricingRule.deleteMany({ where: { programmeId } });

      if (rows.length > 0) {
        await tx.pricingRule.createMany({
          data: rows.map((row) => ({
            programmeId,
            kind: row.kind,
            fromDate: row.fromDate === null ? null : new Date(`${row.fromDate}T00:00:00.000Z`),
            toDate: row.toDate === null ? null : new Date(`${row.toDate}T00:00:00.000Z`),
            minPax: row.minPax,
            childAgeFrom: row.childAgeFrom,
            childAgeTo: row.childAgeTo,
            pct: row.pct,
            amountMinor: row.amountMinor,
            vehicleCapacity: row.vehicleCapacity,
          })),
        });
      }

      await this.saveDeal.run(tx, programmeId, input.deal);

      await this.audit.run(tx, {
        actor: { type: 'staff', id: actor.id },
        action: 'programme.save-pricing',
        entity: 'programme',
        entityId: programmeId,
        before: {
          rules: before.pricingRules.map((row) => ({
            kind: row.kind,
            pct: row.pct === null ? null : Number(row.pct),
            amountMinor: row.amountMinor,
            minPax: row.minPax,
          })),
          deal: before.deals[0] ? { ...before.deals[0], offPct: Number(before.deals[0].offPct) } : null,
          terms: {
            depositPct: before.depositPct,
            balanceDueDays: before.balanceDueDays,
            reminderDays: before.reminderDays,
          },
        },
        after: {
          rules: rows.map((row) => ({
            kind: row.kind,
            pct: row.pct,
            amountMinor: row.amountMinor,
            minPax: row.minPax,
          })),
          deal: input.deal.active
            ? { ...input.deal, endsAt: input.deal.endsAt?.toISOString() ?? null }
            : null,
          terms: input.terms,
        },
        ip: actor.ip ?? null,
      });

      return { version: version + 1 };
    });
  }
}

function firstMessage(problem: { fields: { message: string }[] }): string {
  return problem.fields[0]?.message ?? 'That cannot be saved.';
}

/**
 * The same field problem, named from the root of the body.
 *
 * Each domain names the field inside its own group — `seasons.1.pct`, `offPct`, `reminderDays` —
 * because none of them knows it is one group of three on one form. The request nests them, and
 * `ZodValidationPipe` already reports `pricing.seasons.1.pct` when the schema refuses the same
 * value. **One field refused by two layers has to carry one path**, or a form looks up a control
 * that is not there and says nothing at all (`D51`). Found by the integration test comparing the
 * two, which is the only place both answers are visible at once.
 */
function under<T extends { fields: { path: string }[] }>(group: string, problem: T | null): T | null {
  if (!problem) return null;

  return {
    ...problem,
    fields: problem.fields.map((field) => ({ ...field, path: `${group}.${field.path}` })),
  };
}

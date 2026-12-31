import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { CompanyTermsQuery, paymentTermsOf, type ProgrammePaymentTerms } from '../../../settings/index.js';
import { amountsDue } from '../../domain/deposit.js';
import { pricingRulesOf } from '../../domain/pricing-rules.js';
import { quote, type Travellers } from '../../domain/quote.js';
import { rulesFrom, type PricingEdits } from '../../domain/rule-edits.js';

/** What the planner is asking: these rules, this party, this date. */
export interface QuotePreviewRequest {
  pricing: PricingEdits;
  /** What the deal on the form takes off. 0 for none, so the preview shows the rules alone. */
  dealOffPct: number;
  terms: ProgrammePaymentTerms;
  travellers: Travellers;
  /** A departure day, or null for the programme's standard price. */
  date: string | null;
}

/** The figures the preview panel shows. */
export interface QuotePreview {
  currency: string;
  listPriceMinor: number;
  adultFullMinor: number;
  adultMinor: number;
  childMinor: number;
  seasonPct: number;
  tierPct: number;
  dealOffPct: number;
  perVehicle: boolean;
  vehicles: number;
  tripMinor: number;
  singleSupplementMinor: number;
  totalMinor: number;
  depositMinor: number;
  balanceMinor: number;
  balanceDueOn: string | null;
  /** The resolved deposit percentage, so the panel can say where the figure came from. */
  depositPct: number;
  balanceDueDays: number;
}

/**
 * Prices a rule set that has not been saved — `UC-S05` criterion 1.
 *
 * ## Why this exists at all
 *
 * *"A quote preview shows the effect before saving"* cannot be answered by the public quote
 * endpoint, which reads the rules out of the database: a planner typing a 30 % summer season has
 * nothing stored yet. And it cannot be answered in the browser either, because the frontend never
 * decides money (`CLAUDE.md`). So the rules travel in the request and the server prices them.
 *
 * ## It is the same arithmetic, not a copy of it
 *
 * `rulesFrom` → `pricingRulesOf` → `quote` → `amountsDue` is exactly the chain
 * `GetQuoteQuery` runs, which is the whole reason the rules were made to read rows rather than a
 * programme (`TP-98`) and the mapping was given one home (`rule-edits.ts`). A preview written as
 * its own arithmetic would be a second opinion about a price, and the two would agree until the
 * day somebody changed one.
 *
 * What it deliberately leaves out is add-ons, vouchers and currency conversion. None of them is
 * a pricing *rule*, the tab cannot edit any of them, and a preview cluttered with a traveller's
 * optional balloon ride answers a question nobody asked. The integration test asserts the
 * preview and the public quote agree on a saved rule set, which is what keeps that honest.
 */
@Injectable()
export class PreviewQuoteQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly companyTerms: CompanyTermsQuery,
  ) {}

  async run(
    programmeId: string,
    request: QuotePreviewRequest,
    now: Date = new Date(),
  ): Promise<QuotePreview> {
    const programme = await this.prisma.programme.findUnique({
      where: { id: programmeId },
      select: { basePriceMinor: true, currency: true, type: { select: { code: true } } },
    });

    if (!programme) throw new DomainError('NOT_FOUND', 'No programme with that id.');

    // A date the programme does not run is priced at the base price rather than refused: the
    // preview is a question about the rules, and a planner checking what August costs before
    // they have generated August's dates is asking a reasonable question.
    const departure = request.date
      ? await this.prisma.departure.findFirst({
          where: { programmeId, startDate: new Date(`${request.date}T00:00:00.000Z`) },
          select: { priceOverrideMinor: true },
        })
      : null;

    const priced = quote(
      request.travellers,
      {
        listPriceMinor: departure?.priceOverrideMinor ?? programme.basePriceMinor,
        pricing: pricingRulesOf(rulesFrom(request.pricing), programme.type.code),
        dealOffPct: request.dealOffPct,
      },
      request.date,
    );

    const terms = paymentTermsOf(request.terms, await this.companyTerms.run());
    const due = amountsDue(priced.totalMinor, terms.depositPct, terms.balanceDueDays, request.date, now);

    return {
      currency: programme.currency,
      listPriceMinor: priced.listPriceMinor,
      adultFullMinor: priced.adultFullMinor,
      adultMinor: priced.adultMinor,
      childMinor: priced.childMinor,
      seasonPct: priced.seasonPct,
      tierPct: priced.tierPct,
      dealOffPct: priced.dealOffPct,
      perVehicle: priced.perVehicle,
      vehicles: priced.vehicles,
      tripMinor: priced.tripMinor,
      singleSupplementMinor: priced.singleSupplementMinor,
      totalMinor: priced.totalMinor,
      depositMinor: due.depositMinor,
      balanceMinor: due.balanceMinor,
      balanceDueOn: due.balanceDueOn,
      depositPct: terms.depositPct,
      balanceDueDays: terms.balanceDueDays,
    };
  }
}

import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { seatsLeft, startOfUtcDay } from '../../../availability/index.js';
import { bookingTermsOf, visibleToVisitorsWhere } from '../../../catalog/index.js';
import { ActiveDealQuery, ValidateVoucherQuery, type VoucherRefusal } from '../../../promotions/index.js';
import { addonQuote, type AddonPick, type AddonUnit } from '../../domain/addon-quote.js';
import { convertMinor, US_DOLLAR, type Currency } from '../../../settings/index.js';
import { amountsDue } from '../../domain/deposit.js';
import { pricingRulesOf, type PricingRuleRow } from '../../domain/pricing-rules.js';
import { voucherDiscountMinor } from '../../domain/voucher-discount.js';
import { quote, type Travellers } from '../../domain/quote.js';

/** What a page shows: every number, and enough of the reasons to explain them. */
export interface ProgrammeQuote {
  /** The departure asked about, or null for the programme's standard price. */
  date: string | null;
  /** The currency charged, and the rate the amounts were priced at. Only USD today (D26). */
  currency: string;
  rate: number;

  adults: number;
  /** Children charged. 0 on a programme with no child rule, whatever was asked for (D43). */
  children: number;
  infants: number;
  singleRooms: number;
  pax: number;

  listPriceMinor: number;
  adultFullMinor: number;
  adultMinor: number;
  childFullMinor: number;
  childMinor: number;
  /**
   * The ages a child falls between, inclusive, and null on a programme that charges no child
   * price. A page cannot ask for a child's age without knowing which ages make a child here,
   * and below `from` a traveller is an infant who travels free.
   */
  childAges: { from: number; to: number } | null;

  seasonPct: number;
  tierPct: number;
  dealOffPct: number;
  perVehicle: boolean;
  vehicles: number;

  tripMinor: number;
  singleSupplementMinor: number;
  beforeDiscountMinor: number;
  /**
   * The extras picked, priced line by line, and what they come to.
   *
   * **The deal does not come off them.** The prototype computes
   * `total = unit * pax + addons - credit`, so the per-head price has already had the season,
   * the tier and the deal applied and the add-ons are added after: a discount is on the trip,
   * not on somebody's hotel room. Read out of `tp-store.js`, not guessed.
   *
   * **`costMinor` is deliberately absent.** `AddonLine` carries what an extra costs TourPass, and
   * this endpoint is public and unauthenticated — returning the domain's line verbatim published
   * the margin on every extra to anybody who asked. The field's own description said "Never shown
   * to a traveller" while the endpoint showed it.
   */
  addons: PublicAddonLine[];
  addonsMinor: number;
  /**
   * The code asked about and what became of it, or null when none was (`UC-B06`).
   *
   * **A code that cannot be used is reported here, not thrown.** A visitor who mistypes one must
   * still see the trip's real total, and a 422 would leave the page with neither a price nor a
   * reason. `discountMinor` is 0 whenever `refusal` is set, so a page can read the total without
   * checking which it got.
   */
  voucher: QuotedVoucher | null;
  /** Everything: the extras added and the voucher taken off. What the deposit is of. */
  totalMinor: number;

  depositPct: number;
  depositMinor: number;
  balanceMinor: number;
  /** The day the rest is due, or null until a departure is chosen. */
  balanceDueOn: string | null;
  /** The departure is nearer than the balance window, so the rest is due straight away. */
  balanceDueNow: boolean;

  /** Null when no deal is running. `endsAt` is null on one that has no end date. */
  deal: { offPct: number; endsAt: string | null; seatsLeft: number | null } | null;
  /** Null when no date was asked about. */
  departure: { seatsLeft: number; guaranteed: boolean } | null;
}

/** What a code did to this quote. */
export interface QuotedVoucher {
  /** The code as it is stored, so a page can show it the way it was issued. */
  code: string;
  applied: boolean;
  /** Why it was not applied, or null when it was. */
  refusal: VoucherRefusal | null;
  /** What it takes off the trip, in the currency asked for. 0 when it was refused. */
  discountMinor: number;
}

/** One priced extra, as a visitor may see it: everything but what it cost TourPass. */
export interface PublicAddonLine {
  code: string;
  /** The database's own enum, so the contract's hand-written list cannot drift from it. */
  unit: AddonUnit;
  qty: number;
  days: number;
  totalMinor: number;
}

/** What a quote may be asked for, before the DTO has had its say. */
export interface QuoteRequest extends Travellers {
  date: string | null;
  /**
   * The extras picked. A code the programme does not sell is dropped in silence, as the
   * prototype drops one that is inactive — whoever built the list has already decided what may
   * be offered.
   *
   * Not the *night* an event add-on was picked for: the night does not change the price, and
   * the booking is what has to record it (`BookingAddon.onDate`, `TP-41`).
   */
  addons?: readonly AddonPick[];
  /**
   * A voucher code typed by the visitor, or null.
   *
   * Unlike an unknown add-on code, an unknown voucher is **not** dropped in silence: somebody
   * typed this one and is waiting to be told whether it worked (`UC-B06`).
   */
  voucher?: string | null;
}

/**
 * What a trip costs, for these travellers, on this date.
 *
 * The browser never computes this and never sends a total (D7): it asks, and every number below
 * comes from the programme's own rows. Nothing is stored — a quote read on a page is not a
 * promise, and the booking transaction prices again from the same rules. `TP-369` adds the
 * stored quote a booking is made against.
 *
 * The arithmetic is in `domain/`, checked row by row against the prototype's own answers
 * (`test/golden/prototype-quotes.json`, D17). This is only the part that reads the database.
 */
@Injectable()
export class GetQuoteQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activeDeal: ActiveDealQuery,
    private readonly validateVoucher: ValidateVoucherQuery,
  ) {}

  /**
   * `currency` is what the amounts come back in; the arithmetic below is all in dollars.
   *
   * Computing in the base and converting once at the end is the order that matters. A
   * deposit taken as a percentage of an already-rounded pound figure drifts from the
   * percentage of the dollars we actually charge, and the two would disagree by a few
   * pounds on the one screen a traveller reads most carefully.
   */
  async run(
    slug: string,
    request: QuoteRequest,
    now: Date = new Date(),
    currency: Currency = US_DOLLAR,
  ): Promise<ProgrammeQuote> {
    const programme = await this.prisma.programme.findFirst({
      where: { slug, ...visibleToVisitorsWhere(now) },
      select: {
        id: true,
        basePriceMinor: true,
        currency: true,
        depositPct: true,
        balanceDueDays: true,
        policy: true,
        days: true,
        nights: true,
        type: { select: { code: true } },
        addons: {
          where: { addon: { active: true } },
          select: {
            addon: {
              select: { code: true, priceMinor: true, costMinor: true, unit: true, groupName: true },
            },
          },
        },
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
        },
      },
    });

    // The same 404 the programme page gives: a draft slug must not be distinguishable from one
    // that never existed.
    if (!programme) throw new DomainError('NOT_FOUND', 'No such programme.', { slug });

    // Reachable only by a programme priced in a currency nobody has enabled, which is our
    // configuration mistake and not the caller's: `INTERNAL` logs the detail and tells them
    // nothing they could act on. Refusing beats quoting an amount no gateway will take.
    if (programme.currency !== US_DOLLAR.code) {
      throw new DomainError(
        'INTERNAL',
        `Programme ${slug} is priced in ${programme.currency}, and every rate is against ${US_DOLLAR.code}.`,
        {
          currency: programme.currency,
        },
      );
    }

    const departure = request.date ? await this.departureOn(programme.id, request.date, now) : null;

    const deal = await this.activeDeal.run(programme.id, now);
    const terms = bookingTermsOf(programme);
    const pricing = pricingRulesOf(asRows(programme.pricingRules), programme.type.code);

    const priced = quote(
      request,
      {
        listPriceMinor: departure?.priceOverrideMinor ?? programme.basePriceMinor,
        pricing,
        dealOffPct: deal.offPct,
      },
      request.date,
    );

    const extras = addonQuote(
      request.addons ?? [],
      programme.addons.map((link) => ({
        code: link.addon.code,
        priceMinor: link.addon.priceMinor,
        costMinor: link.addon.costMinor,
        unit: link.addon.unit,
        exclusiveGroup: link.addon.groupName === '' ? null : link.addon.groupName,
      })),
      priced.pax,
      // Both: a hotel is charged by the night and a guide by the day, and they are not the same
      // number. Passing `days` for everything billed every night-priced extra one night too many.
      { days: programme.days, nights: programme.nights },
    );

    // The voucher comes off the trip and never off the extras (`D52`), so it is taken from
    // `priced.totalMinor` -- the seats and the rooms -- and the extras are added at full price.
    // The deposit is then a percentage of what is actually charged, which is what the prototype
    // does: `deposit = total * depPct` with the voucher already subtracted.
    const voucher = await this.voucherOn(programme.id, request.voucher ?? null, priced.totalMinor, now);

    // Dollars, every one of them, down to `due`. Only the return below leaves the base.
    const totalUsdMinor = priced.totalMinor + extras.totalMinor - voucher.discountUsdMinor;
    const due = amountsDue(totalUsdMinor, terms.depositPct, terms.balanceDueDays, request.date, now);

    const shown = (usdMinor: number): number => convertMinor(usdMinor, currency);

    return {
      date: request.date,
      currency: currency.code,
      rate: currency.rate,

      adults: priced.adults,
      children: priced.children,
      infants: priced.infants,
      singleRooms: priced.singleRooms,
      pax: priced.pax,

      listPriceMinor: shown(priced.listPriceMinor),
      adultFullMinor: shown(priced.adultFullMinor),
      adultMinor: shown(priced.adultMinor),
      childFullMinor: shown(priced.childFullMinor),
      childMinor: shown(priced.childMinor),
      childAges: pricing.child ? { from: pricing.child.ageFrom, to: pricing.child.ageTo } : null,

      seasonPct: priced.seasonPct,
      tierPct: priced.tierPct,
      dealOffPct: priced.dealOffPct,
      perVehicle: priced.perVehicle,
      vehicles: priced.vehicles,

      tripMinor: shown(priced.tripMinor),
      singleSupplementMinor: shown(priced.singleSupplementMinor),
      beforeDiscountMinor: shown(priced.beforeDiscountMinor),
      addons: extras.lines.map(({ code, unit, qty, days, totalMinor }) => ({
        code,
        unit,
        qty,
        days,
        totalMinor: shown(totalMinor),
      })),
      addonsMinor: shown(extras.totalMinor),
      voucher: voucher.quoted ? { ...voucher.quoted, discountMinor: shown(voucher.discountUsdMinor) } : null,
      totalMinor: shown(totalUsdMinor),

      depositPct: terms.depositPct,
      depositMinor: shown(due.depositMinor),
      balanceMinor: shown(due.balanceMinor),
      balanceDueOn: due.balanceDueOn,
      balanceDueNow: due.balanceDueNow,

      deal:
        deal.offPct > 0
          ? {
              offPct: deal.offPct,
              endsAt: deal.endsAt?.toISOString() ?? null,
              seatsLeft: deal.seatsLeft,
            }
          : null,
      departure: departure ? { seatsLeft: departure.seatsLeft, guaranteed: departure.guaranteed } : null,
    };
  }

  /**
   * What a typed code does to this quote, in dollars.
   *
   * Separated from `run` because it answers two things at once -- the amount the arithmetic needs
   * and the verdict the page needs -- and reading them inline made the one line that computes the
   * total impossible to see.
   */
  private async voucherOn(
    programmeId: string,
    code: string | null,
    tripUsdMinor: number,
    now: Date,
  ): Promise<{ quoted: Omit<QuotedVoucher, 'discountMinor'> | null; discountUsdMinor: number }> {
    if (code === null || code.trim() === '') return { quoted: null, discountUsdMinor: 0 };

    const check = await this.validateVoucher.run(code, programmeId, now);

    if (!check.usable) {
      return {
        quoted: { code: check.code, applied: false, refusal: check.refusal },
        discountUsdMinor: 0,
      };
    }

    return {
      quoted: { code: check.code, applied: true, refusal: null },
      discountUsdMinor: voucherDiscountMinor(check, tripUsdMinor),
    };
  }

  /**
   * The departure being quoted.
   *
   * A date with no open departure is refused rather than quoted at the standard price: the
   * prototype falls back silently, which shows a visitor a price for a day they cannot travel.
   *
   * **It asks `seatsLeft` rather than doing the arithmetic.** It had its own
   * `Math.max(seats - seatsSold, 0)` until `TP-78`, which is the fault this repository keeps
   * writing down: the day a third thing came to count against a seat — a live waitlist offer —
   * the one definition learned about it and this copy did not, and nothing would have failed.
   * The compiler could not help, because a copy of a rule is not typed against it.
   */
  private async departureOn(programmeId: string, date: string, now: Date) {
    const row = await this.prisma.departure.findFirst({
      where: {
        programmeId,
        startDate: new Date(`${date}T00:00:00.000Z`),
        status: { not: 'closed' },
      },
      select: {
        id: true,
        seats: true,
        seatsSold: true,
        status: true,
        priceOverrideMinor: true,
        startDate: true,
      },
    });

    if (!row || row.startDate < startOfUtcDay(now)) {
      throw new DomainError('NOT_FOUND', 'There is no departure on that date.', { date });
    }

    const held = await this.prisma.waitlistEntry.aggregate({
      where: { departureId: row.id, status: 'offered', offerExpiresAt: { gt: now } },
      _sum: { pax: true },
    });

    return {
      priceOverrideMinor: row.priceOverrideMinor,
      seatsLeft: seatsLeft({ ...row, seatsOffered: held._sum.pax ?? 0 }),
      guaranteed: row.status === 'guaranteed',
    };
  }
}

/** Prisma hands `pct` over as a `Decimal`; the domain counts in plain numbers. */
function asRows(
  rows: readonly {
    kind: string;
    pct: unknown;
    fromDate: Date | null;
    toDate: Date | null;
    minPax: number | null;
    childAgeFrom: number | null;
    childAgeTo: number | null;
    amountMinor: number | null;
    vehicleCapacity: number | null;
  }[],
): PricingRuleRow[] {
  return rows.map((row) => ({
    kind: row.kind as PricingRuleRow['kind'],
    fromDate: row.fromDate ? row.fromDate.toISOString().slice(0, 10) : null,
    toDate: row.toDate ? row.toDate.toISOString().slice(0, 10) : null,
    minPax: row.minPax,
    childAgeFrom: row.childAgeFrom,
    childAgeTo: row.childAgeTo,
    pct: row.pct === null || row.pct === undefined ? null : Number(row.pct),
    amountMinor: row.amountMinor,
    vehicleCapacity: row.vehicleCapacity,
  }));
}

import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import {
  isUniqueViolation,
  uniqueIndexOf,
  type PrismaTransaction,
} from '../../../../platform/database/index.js';
import {
  ClaimWaitlistOfferCommand,
  TakeSeatsCommand,
  groupFieldProblem,
  groupLimitsOf,
  groupSizeProblem,
} from '../../../availability/index.js';
import { bookingTermsOf, visibleToVisitorsWhere, type BookingTerms } from '../../../catalog/index.js';
import { FindCustomerByContactQuery, normalizePhone } from '../../../customers/index.js';
import { AgreedQuoteQuery, type ProgrammeQuote } from '../../../pricing/index.js';
import { RedeemVoucherCommand } from '../../../promotions/index.js';
import { CompanyTermsQuery } from '../../../settings/index.js';
import { bookingRefFor } from '../../domain/booking-ref.js';
import {
  leadTravellerProblem,
  partyProblem,
  seatsFor,
  travellerFieldProblem,
  type LeadTraveller,
  type Traveller,
} from '../../domain/travellers.js';

/** What a visitor asks for. **No price, no total, no discount** — the server works those out (`D7`). */
export interface NewBooking {
  programmeSlug: string;
  /**
   * The quote the visitor agreed to (`D31 §1`, `TP-369`).
   *
   * Required, because an optional guard is no guard. A request with no quote id is a request
   * from somebody who was never shown a price, and there is no such visitor: the booking form
   * stores a quote at its last step and sends the id back. `D7` already stops a *wrong* total
   * being sent; this stops a *stale* one being charged.
   */
  quoteId: string;
  /** The departure day, `2027-03-06`. Null only for a programme whose dates are arranged by hand. */
  date: string | null;
  adults: number;
  children: number;
  infants: number;
  singleRooms: number;
  /** Extras, as codes with an optional quantity. The same shape the quote takes. */
  addons: { code: string; qty?: number }[];
  /**
   * The voucher code the quote was agreed with, or null (`UC-B06`).
   *
   * It is part of what was quoted, so it is compared like everything else: a booking that sends a
   * code the quote was not priced with is refused, not quietly discounted.
   */
  voucher: string | null;
  /**
   * The waitlist offer this booking is claiming, or null (`UC-J03`, `TP-78`).
   *
   * The token out of the booking link in a "a seat is free on your date" email. Those seats are
   * held — `seatsLeft` subtracts a live offer — so without it the party holding one would be
   * refused by their own hold, and with it the hold is spent and the seats are theirs.
   */
  offerToken: string | null;
  lead: LeadTraveller;
  travellers: Traveller[];
}

export interface CreatedBooking {
  ref: string;
  status: string;
  totalMinor: number;
  depositMinor: number;
  currency: string;
  /** When the seats go back if nobody pays. */
  heldUntil: string | null;
}

/** A reference collides about once in nine thousand; three throws is plenty and bounds the loop. */
const REF_ATTEMPTS = 3;

/**
 * Creates a booking and holds its seats.
 *
 * **One transaction**, and the order inside it is the point: the seats are locked and taken
 * first, so a booking row never exists for seats somebody else got. Everything the visitor sent
 * is re-checked and every number is recomputed — the browser sends who is travelling and when,
 * and never a price (`D7`).
 *
 * The booking is created **`held`**, not confirmed. `D31 §2` is explicit that a held booking
 * becomes confirmed only through a payment event, so `TP-45` and `TP-101` are what move it on;
 * `heldUntil` is set from the schedule so `UC-J01` can put the seats back if nobody pays.
 *
 * It does not ask for a password. `D38` puts that at the end of booking and `TP-424` built it:
 * a visitor who has never booked gets a customer row with no usable hash, exactly as the seed
 * writes for all 25 of its customers, and turns it into an account afterwards if they want one.
 */
@Injectable()
export class CreateBookingCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly takeSeats: TakeSeatsCommand,
    private readonly claimOffer: ClaimWaitlistOfferCommand,
    private readonly agreedQuote: AgreedQuoteQuery,
    private readonly findCustomer: FindCustomerByContactQuery,
    private readonly redeemVoucher: RedeemVoucherCommand,
    private readonly companyTerms: CompanyTermsQuery,
  ) {}

  async run(request: NewBooking, now: Date = new Date()): Promise<CreatedBooking> {
    const lead = leadTravellerProblem(request.lead);
    if (lead) {
      throw new DomainError('VALIDATION_FAILED', 'The lead traveller is incomplete.', {
        fields: [travellerFieldProblem(lead)],
      });
    }

    const party = partyProblem(request.travellers, {
      adults: request.adults,
      children: request.children,
      infants: request.infants,
    });
    if (party) {
      throw new DomainError('VALIDATION_FAILED', 'The travellers do not match the booking.', {
        fields: [travellerFieldProblem(party)],
      });
    }

    const programme = await this.prisma.programme.findFirst({
      where: { slug: request.programmeSlug, ...visibleToVisitorsWhere(now) },
      select: {
        id: true,
        days: true,
        policy: true,
        depositPct: true,
        balanceDueDays: true,
        schedule: { select: { holdHours: true, minPax: true, maxPax: true } },
        // Code to id and price, so a `BookingAddon` row can name the real add-on and keep the
        // price it was sold at. The quote's lines carry the code; the row needs the id.
        addons: { select: { addon: { select: { id: true, code: true, priceMinor: true } } } },
      },
    });

    if (!programme) throw new DomainError('NOT_FOUND', 'No such programme.', { slug: request.programmeSlug });

    // The quote the visitor agreed to is honoured, or the booking is refused (`TP-369`). This
    // re-prices and compares: an unknown id, one that has run out, one that prices a different
    // party, or a price that has moved each get their own refusal, and the last two carry a fresh
    // quote id so accepting the new price is booking again rather than a flag that says "charge
    // me anything" (`D31 §1`).
    //
    // Priced before the transaction opens, and **snapshotted** onto the row inside it. The lock
    // protects the one thing that races — the seats — while a price is a function of rows that do
    // not change in the milliseconds between. Criterion 3 is met by the snapshot, not by the
    // reading: once written, the booking's price does not move when the programme does.
    const { quote } = await this.agreedQuote.run(
      request.quoteId,
      request.programmeSlug,
      {
        date: request.date,
        adults: request.adults,
        children: request.children,
        infants: request.infants,
        singleRooms: request.singleRooms,
        addons: request.addons,
        voucher: request.voucher,
      },
      now,
    );

    const departure = request.date
      ? await this.prisma.departure.findFirst({
          where: { programmeId: programme.id, startDate: new Date(`${request.date}T00:00:00.000Z`) },
          select: { id: true },
        })
      : null;

    if (request.date && !departure) {
      throw new DomainError('NOT_FOUND', 'No departure on that date.', { date: request.date });
    }

    // The seats this party takes, and the only figure allowed to leave a departure. `quote.pax`
    // is the *charged* heads and is a different question (`D48`, `TP-453`).
    const seats = seatsFor(request);

    // Nothing checked this before `TP-453`: `GET /programmes/:slug/departures` answered
    // `groupProblem` and the booking endpoint accepted whatever it was sent, so a party of
    // twenty was told it did not fit and could book anyway. The frontend never decides a limit
    // (`CLAUDE.md`), so the limit has to be refused here as well as reported there.
    const limits = groupLimitsOf(programme.schedule);
    const group = groupSizeProblem(limits, seats);
    if (group) {
      throw new DomainError('VALIDATION_FAILED', 'That number of travellers cannot be booked.', {
        fields: [groupFieldProblem(group, limits)],
        // Not a field problem: `seats` is what the server worked out, not something the request
        // got wrong, and a form has no control to put it beside (`D51`).
        seats,
      });
    }

    const customerId = await this.customerFor(request.lead);
    // The company's figures are read here and snapshotted onto the booking, so a deposit
    // changed in the Admin tomorrow does not change what this traveller agreed to (`D7`, `D72`).
    const terms = bookingTermsOf(programme, await this.companyTerms.run());
    const holdHours = programme.schedule?.holdHours ?? 24;

    return this.prisma.$transaction(async (tx) => {
      // Before the seats are counted, and that order is the whole of it: a live waitlist offer
      // counts against `seatsLeft`, so a party claiming their own offer would be refused by the
      // seats being kept for them unless the hold is spent first (`TP-78`).
      if (request.offerToken !== null && departure) {
        await this.claimOffer.run(tx, { token: request.offerToken, departureId: departure.id }, now);
      }

      // First, always. A booking row for seats somebody else took is worse than no booking.
      if (departure) await this.takeSeats.run(tx, departure.id, seats);

      const booking = await this.writeBooking(tx, {
        request,
        quote,
        catalogue: new Map(
          programme.addons.map((link) => [
            link.addon.code,
            { id: link.addon.id, priceMinor: link.addon.priceMinor },
          ]),
        ),
        customerId,
        programmeId: programme.id,
        departureId: departure?.id ?? null,
        days: programme.days,
        terms,
        heldUntil: new Date(now.getTime() + holdHours * 3_600_000),
      });

      // The use is spent in the same transaction as the booking it discounts (`UC-B06`), and the
      // voucher is read again under a lock in there: a quote lives half an hour (`TP-369`) and the
      // last use of a limited code can go inside that. A code that has run out since refuses the
      // booking rather than charging the undiscounted price, which is what `D7` is for.
      if (quote.voucher?.applied) {
        await this.redeemVoucher.run(
          tx,
          {
            code: quote.voucher.code,
            bookingId: booking.id,
            programmeId: programme.id,
            discountMinor: quote.voucher.discountMinor,
          },
          now,
        );
      }

      return {
        ref: booking.ref,
        status: 'held',
        totalMinor: quote.totalMinor,
        depositMinor: quote.depositMinor,
        currency: quote.currency,
        heldUntil: new Date(now.getTime() + holdHours * 3_600_000).toISOString(),
      };
    });
  }

  /**
   * The customer this booking belongs to.
   *
   * An email or phone that matches an existing customer attaches the booking to them and creates
   * no duplicate (`UC-B04`'s third criterion). Outside the transaction on purpose: a visitor who
   * books twice should land on the same row, and holding a customer row locked for the length of
   * a booking would serialise every booking that person ever makes.
   */
  private async customerFor(lead: LeadTraveller): Promise<string> {
    const match = await this.findCustomer.run({ email: lead.email, phone: lead.phone });
    if (match) return match.id;

    const [firstName, ...rest] = lead.fullName.trim().split(/\s+/);
    const created = await this.prisma.customer.create({
      data: {
        email: lead.email.trim().toLowerCase(),
        firstName: firstName ?? lead.fullName.trim(),
        lastName: rest.join(' '),
        phone: normalizePhone(lead.phone),
        // Not a hash of anything: argon2 output never looks like this, so nothing can match it.
        // `D38` gives a password at the *end* of booking and `TP-424` is what sets one.
        passwordHash: '!',
      },
      select: { id: true },
    });

    return created.id;
  }

  /**
   * Writes the booking, its travellers and its extras, retrying only a reference collision.
   *
   * Answers the id as well as the reference: the reference is what a traveller is told, and the id
   * is what the voucher redemption and everything else inside the transaction has to point at.
   */
  private async writeBooking(
    tx: PrismaTransaction,
    input: {
      request: NewBooking;
      quote: ProgrammeQuote;
      /** The programme's own add-ons, by code: what the quote priced, with its id and list price. */
      catalogue: Map<string, { id: string; priceMinor: number }>;
      customerId: string;
      programmeId: string;
      departureId: string | null;
      days: number;
      terms: BookingTerms;
      heldUntil: Date;
    },
  ): Promise<{ id: string; ref: string }> {
    const { request, quote } = input;
    const start = new Date(`${request.date ?? quote.date ?? todayIso(input.heldUntil)}T00:00:00.000Z`);
    const end = new Date(start.getTime() + Math.max(input.days - 1, 0) * 86_400_000);

    for (let attempt = 0; attempt < REF_ATTEMPTS; attempt += 1) {
      const ref = bookingRefFor(request.programmeSlug);

      try {
        const created = await tx.booking.create({
          data: {
            ref,
            customerId: input.customerId,
            programmeId: input.programmeId,
            departureId: input.departureId,
            startDate: start,
            endDate: end,
            // The party that **travels**, not the party that was charged. `quote.children` is
            // zero on a programme with no child rule (`D43`), so storing it left the row saying
            // nobody brought a child while `booking_travellers` listed two of them, and
            // `seatsHeldBy` then gave back fewer seats than were taken. What was charged is not
            // lost: the whole quote is in `priceSnapshot` below.
            adults: request.adults,
            children: request.children,
            infants: request.infants,
            singleRooms: request.singleRooms,
            status: 'held',
            paymentStatus: 'awaiting',
            totalMinor: quote.totalMinor,
            currency: quote.currency,
            balanceDueOn: quote.balanceDueOn ? new Date(`${quote.balanceDueOn}T00:00:00.000Z`) : null,
            // Criterion 3. The whole quote, as agreed, so a later change to the programme's
            // pricing rules cannot rewrite what this traveller was charged.
            priceSnapshot: quote as unknown as object,
            policySnapshot: input.terms,
            heldUntil: input.heldUntil,
            travellers: {
              create: request.travellers.map((traveller) => ({
                fullName: traveller.fullName.trim(),
                ageGroup: traveller.ageGroup,
              })),
            },
            addons: {
              // The quote only prices what the programme sells, so every code should be in the
              // map — but a line with no entry is **dropped**, not written with a blank id. The
              // first draft fell back to `addonId: ''`, which is not a UUID: PostgreSQL would
              // have refused the insert and taken the whole booking down with it, long after the
              // seats were locked. A missing row is a reconciliation job's problem; a failed
              // booking is the traveller's.
              //
              // `unitPriceMinor` is the catalogue's own figure rather than the total divided back
              // out: dividing would turn a per-group price into a fraction of itself.
              create: quote.addons.flatMap((line) => {
                const addon = input.catalogue.get(line.code);
                if (!addon) return [];

                return [
                  {
                    addonId: addon.id,
                    qty: line.qty,
                    unitPriceMinor: addon.priceMinor,
                    totalMinor: line.totalMinor,
                  },
                ];
              }),
            },
          },
          select: { id: true },
        });

        return { id: created.id, ref };
      } catch (error) {
        if (!isRefCollision(error)) throw error;
      }
    }

    // Nine thousand references and three throws: reaching here means a programme is far enough
    // along that four digits is no longer enough, which `REFS_PER_PROGRAMME` warns about.
    throw new DomainError('INTERNAL', 'Could not find an unused booking reference.', {
      slug: request.programmeSlug,
    });
  }
}

/** `2027-03-06` out of an instant, for a programme with no departure to take a date from. */
const todayIso = (moment: Date): string => moment.toISOString().slice(0, 10);

/**
 * A unique violation on `bookings.ref`.
 *
 * An index the adapter did not name counts as one, which is the opposite of what
 * `violatedIndexMentions` answers and is deliberate: a reference collision is the one failure here
 * that a retry fixes, and `bookings` has no other unique constraint to confuse it with. Retrying a
 * write that failed for some other reason costs one wasted attempt; not retrying a real collision
 * costs the visitor their booking.
 */
function isRefCollision(error: unknown): boolean {
  if (!isUniqueViolation(error)) return false;

  return uniqueIndexOf(error)?.includes('ref') ?? true;
}

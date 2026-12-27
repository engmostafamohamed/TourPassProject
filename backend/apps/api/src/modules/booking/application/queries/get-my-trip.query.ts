import { Injectable } from '@nestjs/common';

import { cairoDay, DomainError, translatedOf, type Translated } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { outstandingMinor } from '../../domain/balance.js';
import { cancellationProblem } from '../../domain/cancellation-policy.js';
import type { BookingStatus } from '../../domain/booking.js';
import type { AgeGroup } from '../../domain/travellers.js';

/** One person on the booking, in the order the party was entered — the lead traveller first. */
export interface MyTripTraveller {
  fullName: string;
  ageGroup: AgeGroup;
}

/**
 * One extra the traveller bought, as it was charged.
 *
 * **No `costMinor`.** `booking_addons` keeps what the add-on costs TourPass beside what it was
 * sold for, and the public quote published that field for a fortnight before the `#45` review
 * caught it (every margin in the catalogue, readable by anybody). A customer is no more entitled
 * to it than a stranger, so the field is absent from the shape rather than stripped by a caller.
 */
export interface MyTripAddon {
  code: string;
  name: Translated;
  qty: number;
  totalMinor: number;
  /** The night it is for, `YYYY-MM-DD`, or null for an extra that is not sold by the night. */
  onDate: string | null;
}

/** A customer's own booking, as their trip page shows it. */
export interface MyTrip {
  ref: string;
  status: BookingStatus;
  /** `awaiting`, `deposit_paid`, `paid` or `refunded`, as `booking_payment_status` spells it. */
  paymentStatus: string;
  programmeSlug: string;
  programmeTitle: Translated;
  /** Cairo days, `YYYY-MM-DD` (`D12`). */
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  infants: number;
  singleRooms: number;
  travellers: MyTripTraveller[];
  addons: MyTripAddon[];
  currency: string;
  totalMinor: number;
  paidMinor: number;
  /** What is still owed, from `outstandingMinor` — never subtracted again here. */
  outstandingMinor: number;
  /** The day the rest falls due, or null for a booking that owes nothing by a date. */
  balanceDueOn: string | null;
  /**
   * Whether this trip may be cancelled here — `UC-B13`, criterion 4 (`TP-52`).
   *
   * **The server answers it so the page does not have to work it out.** A trip page that
   * compared its own start date to today would be a second copy of a rule `cancellation-policy`
   * owns, and the two workspaces share no code by design — which is how a rule ends up in two
   * places and one of them wrong. One field instead, and the cancellation route refuses it
   * again anyway: hiding the link is the courtesy, never the control.
   */
  canCancel: boolean;
}

/**
 * A customer's own trip, by its reference (`UC-B10`, `TP-49`).
 *
 * **The customer is part of the lookup, not a check after it.** `findFirst` is given both the
 * reference and the signed-in customer's id, so criterion 3 — *"given another customer's
 * reference, then access is refused"* — is the query having nothing to answer with rather than a
 * comparison somebody could forget to write. There is no code path here that reads a booking and
 * then decides whether to return it.
 *
 * **And the refusal is `NOT_FOUND`, not `403`.** A 403 says *that reference exists and is not
 * yours*, which is a reference checker: `TP-41` makes the number random for a reason — the
 * prototype's `3200 + bookings.length` told anybody who booked how many bookings TourPass had
 * ever taken — and answering 403 would hand back the guessing game the random reference closed.
 * The same reasoning as `TP-44`'s refusal to say whether an address has an account.
 *
 * It takes the customer's id as an argument. The controller reads it from the session actor and
 * never from the request, which is `MeQuery`'s rule and the only safe one: a reference *and* a
 * customer id both coming from the client is one request away from being somebody else's trip.
 */
@Injectable()
export class GetMyTripQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(customerId: string, ref: string): Promise<MyTrip> {
    const booking = await this.prisma.booking.findFirst({
      where: { ref, customerId },
      select: {
        ref: true,
        status: true,
        paymentStatus: true,
        startDate: true,
        endDate: true,
        adults: true,
        children: true,
        infants: true,
        singleRooms: true,
        currency: true,
        totalMinor: true,
        paidMinor: true,
        balanceDueOn: true,
        programme: { select: { slug: true, title: true } },
        // `id: 'asc'` is insertion order, because the ids are uuid(7) and sort by the moment they
        // were made. So the party reads back the way it was typed on step three, lead first —
        // which is the order a guide meeting fourteen people at an airport expects, and the only
        // one that does not need a rule of its own.
        travellers: { select: { fullName: true, ageGroup: true }, orderBy: { id: 'asc' } },
        addons: {
          select: {
            qty: true,
            totalMinor: true,
            onDate: true,
            addon: { select: { code: true, name: true } },
          },
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!booking) throw new DomainError('NOT_FOUND', 'No such trip.', { ref });

    const startDate = booking.startDate.toISOString().slice(0, 10);

    return {
      ref: booking.ref,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      programmeSlug: booking.programme.slug,
      programmeTitle: translatedOf(booking.programme.title),
      // A `date` column comes back as midnight UTC, so the ISO day is the day that was stored
      // and no timezone enters into it. Going through a local `Date` is what dated a balance a
      // day early for part of every Cairo evening (`TP-36`); this is the idiom every other query
      // in the repository reads a `date` with.
      startDate,
      endDate: booking.endDate.toISOString().slice(0, 10),
      adults: booking.adults,
      children: booking.children,
      infants: booking.infants,
      singleRooms: booking.singleRooms,
      travellers: booking.travellers,
      addons: booking.addons.map((line) => ({
        code: line.addon.code,
        name: translatedOf(line.addon.name),
        qty: line.qty,
        totalMinor: line.totalMinor,
        onDate: line.onDate?.toISOString().slice(0, 10) ?? null,
      })),
      currency: booking.currency,
      totalMinor: booking.totalMinor,
      paidMinor: booking.paidMinor,
      // The one place that decides what is still owed (`modules/booking/domain/balance.ts`).
      // Subtracting it again here would be the second copy of a rule, which this repository has
      // paid for six times.
      outstandingMinor: outstandingMinor(booking),
      balanceDueOn: booking.balanceDueOn?.toISOString().slice(0, 10) ?? null,
      // Asked of the rule that owns it, so the page draws the link on the server's ruling rather
      // than on a date comparison of its own (`UC-B13`, criterion 4).
      canCancel: cancellationProblem({ status: booking.status, startDate }, cairoDay()) === null,
    };
  }
}

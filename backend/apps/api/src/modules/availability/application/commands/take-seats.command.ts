import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { seatsLeft } from '../../domain/seat-capacity.js';

/**
 * Takes seats on a departure, under a row lock.
 *
 * **This is the one place a seat is spoken for**, and the reason the whole product stores
 * `Departure` rows rather than computing dates the way the prototype does. The prototype has no
 * row to lock: `pxDepartures` works the dates out on every page load, so two people can book the
 * last seat at the same moment and both succeed, and nothing anywhere notices (`CLAUDE.md`).
 *
 * `SELECT … FOR UPDATE` and not the `version` column, although `Departure` has one. Optimistic
 * locking answers "did this change under me" by failing the loser, which is right for an editor
 * saving a form and wrong for a checkout: the second booker would be told to try again at the
 * exact moment the seat they wanted went. A lock makes the second transaction **wait** and then
 * read the truth — either there is room, or there is not and it is told so.
 *
 * It takes the transaction rather than opening one. Seats and the booking row have to move
 * together: a lock released before the booking is written is a seat sold to nobody, and
 * `TP-41` is what wraps both.
 *
 * **A live waitlist offer counts against the seats too** (`TP-78`). The offer email says
 * *"Seats held for you"*, so they are held here, where every sale goes through. A party
 * claiming their own offer is not blocked by it: `ClaimWaitlistOfferCommand` marks the entry
 * `booked` earlier in the same transaction, which is what takes it out of the count that this
 * command then reads.
 */
@Injectable()
export class TakeSeatsCommand {
  /**
   * Reserves `seats` on the departure, or throws.
   *
   * @throws `NOT_FOUND` when there is no such departure.
   * @throws `DEPARTURE_CLOSED` when it is closed for booking.
   * @throws `DEPARTURE_FULL` when the seats are not there — including the case where they were
   *   there when the quote was read and gone by now, which is the whole point of the lock.
   */
  async run(tx: PrismaTransaction, departureId: string, seats: number): Promise<void> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new DomainError('VALIDATION_FAILED', 'A booking takes at least one seat.', { seats });
    }

    // `FOR UPDATE` holds the row until this transaction ends. A second transaction asking for the
    // same row blocks here rather than reading a figure that is about to change — which is
    // exactly what `findUnique` would do, and why it cannot be used.
    //
    // `$queryRaw` because Prisma has no `FOR UPDATE`. The parameter is bound, not interpolated:
    // the tagged template sends `$1`, so a departure id cannot carry SQL with it.
    const rows = await tx.$queryRaw<
      { seats: number; seats_sold: number; status: string }[]
    >`SELECT seats, seats_sold, status FROM departures WHERE id = ${departureId}::uuid FOR UPDATE`;

    const row = rows[0];
    if (!row) throw new DomainError('NOT_FOUND', 'No such departure.', { departureId });

    if (row.status === 'closed') {
      throw new DomainError('DEPARTURE_CLOSED', 'That departure is closed for booking.', {
        departureId,
      });
    }

    // Read after the lock, never before it. A live waitlist offer holds the seats it names
    // (`TP-78`), and the offering job takes this same row lock first — so with the row held,
    // the figure cannot change under us. A count taken before the lock could be a count from
    // before an offer was made, and the seat would be sold twice over.
    const seatsOffered = await offeredSeatsOn(tx, departureId);

    const left = seatsLeft({
      seats: row.seats,
      seatsSold: row.seats_sold,
      seatsOffered,
      // The status is checked above; `availabilityOf` would fold `closed` into "full" and lose
      // the difference, and a visitor told "full" about a cancelled departure will ask when the
      // next one is rather than that it is running at all.
      status: 'open',
    });

    if (left < seats) {
      throw new DomainError('DEPARTURE_FULL', 'There are not enough seats left on that departure.', {
        departureId,
        seatsLeft: left,
        wanted: seats,
      });
    }

    // Written as an increment, not as `seatsSold = read + seats`. The row is locked either way,
    // but an increment is still the right thing to write: it says what happened rather than what
    // the total was believed to be, and it cannot be wrong if the lock ever is.
    await tx.departure.update({
      where: { id: departureId },
      data: { seatsSold: { increment: seats }, version: { increment: 1 } },
    });
  }

  /**
   * Gives seats back, under the same lock.
   *
   * A cancelled booking and an expired hold both end here. Clamped at zero: a row that says
   * "-2 sold" is worse than one that undercounts, because every later `seatsLeft` reads from it.
   */
  async release(tx: PrismaTransaction, departureId: string, seats: number): Promise<void> {
    if (!Number.isInteger(seats) || seats < 1) return;

    const rows = await tx.$queryRaw<
      { seats_sold: number }[]
    >`SELECT seats_sold FROM departures WHERE id = ${departureId}::uuid FOR UPDATE`;

    const row = rows[0];
    if (!row) throw new DomainError('NOT_FOUND', 'No such departure.', { departureId });

    await tx.departure.update({
      where: { id: departureId },
      data: { seatsSold: Math.max(row.seats_sold - seats, 0), version: { increment: 1 } },
    });
  }
}

/**
 * How many seats live waitlist offers are holding on this departure.
 *
 * `offered` alone is not enough: an entry keeps that status until the sweep lapses it, so an
 * offer whose day has passed would go on blocking the seat for up to five minutes. The expiry is
 * read here as well, which makes the seat available again the moment it is really free rather
 * than when a job gets round to saying so.
 */
export async function offeredSeatsOn(tx: PrismaTransaction, departureId: string): Promise<number> {
  const rows = await tx.$queryRaw<{ held: bigint }[]>`
    SELECT COALESCE(SUM(pax), 0) AS held
      FROM waitlist_entries
     WHERE departure_id = ${departureId}::uuid
       AND status = 'offered'
       AND offer_expires_at > now()`;

  return Number(rows[0]?.held ?? 0);
}

import { apiBase } from '../../core/lib/api';
import type { Group } from './group';
import type { Lead, Traveller } from './travellers';

/**
 * The booking feature's own request. Its first: everything before this step reads the
 * programme's endpoints, which `features/programmes` already asks.
 */

export interface CreatedBooking {
  ref: string;
  status: string;
  totalMinor: number;
  depositMinor: number;
  currency: string;
  /** When the seats go back if nobody pays. */
  heldUntil: string | null;
}

/** What went wrong, as the API says it. The `code` is stable; the `title` is for a human. */
export interface BookingProblem {
  code: string;
  title: string;
}

/**
 * Makes the booking.
 *
 * **It sends no price.** Who is travelling, when, and which extras — the server works out the
 * total, the deposit and the day the balance falls due, and answers with them (`D7`). A browser
 * that could send a total would be a browser that could choose one.
 *
 * `Idempotency-Key` is made once per attempt and sent again on every retry of it, so pressing
 * "Pay" twice returns the first booking instead of taking more seats. It is the caller's to make
 * — a key the server invented could not match the retry of a request the server never saw.
 */
export async function createBooking(
  slug: string,
  input: { date: string; group: Group; addons: string[]; lead: Lead; travellers: Traveller[] },
  idempotencyKey: string,
): Promise<CreatedBooking | BookingProblem> {
  const response = await fetch(`${apiBase()}/bookings`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      'idempotency-key': idempotencyKey,
    },
    body: JSON.stringify({
      programme: slug,
      date: input.date || null,
      adults: input.group.adults,
      children: input.group.children,
      infants: input.group.infants,
      singleRooms: input.group.singleRooms,
      addons: input.addons.map((pick) => {
        const [code, qty] = pick.split(':', 2);
        const parsed = Number(qty);

        return Number.isInteger(parsed) && parsed > 0 ? { code, qty: parsed } : { code };
      }),
      lead: input.lead,
      travellers: input.travellers.map((traveller) => ({
        fullName: traveller.fullName.trim(),
        ageGroup: traveller.ageGroup,
      })),
    }),
  });

  const payload: unknown = await response.json();

  // A refusal is an answer, not a failure: the seats going while somebody filled in the form is
  // a thing that happens, and the page has to say which thing it was.
  return response.ok ? (payload as CreatedBooking) : (payload as BookingProblem);
}

/** Why the booking was refused, in words a traveller can act on. */
export function bookingMessage(problem: BookingProblem): string {
  switch (problem.code) {
    case 'DEPARTURE_FULL':
      return 'Those seats went while you were filling this in. Go back and pick another date.';
    case 'DEPARTURE_CLOSED':
      return 'That departure has closed for booking. Go back and pick another date.';
    case 'VERSION_CONFLICT':
      return 'That booking is still going through. Give it a moment and try again.';
    case 'NOT_FOUND':
      return 'That trip or date is no longer available. Go back and pick another one.';
    default:
      return 'The booking could not be made just now. Nothing has been charged — try again in a moment.';
  }
}

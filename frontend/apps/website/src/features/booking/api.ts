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

/** Where to send the visitor to pay, and what they are about to be charged. */
export interface StartedPayment {
  checkoutUrl: string;
  amountMinor: number;
  currency: string;
  kind: string;
  reference: string;
}

/** What the **webhook** has made true. The browser's own redirect is not evidence. */
export interface PaymentStatus {
  ref: string;
  status: string;
  paymentStatus: string;
  totalMinor: number;
  paidMinor: number;
  outstandingMinor: number;
  currency: string;
  lastAttempt: string | null;
}

/**
 * Starts a payment and answers with the provider page to send the visitor to.
 *
 * **It sends no amount** — `deposit` or `full`, and the server reads what that comes to from
 * the booking's own snapshot (`D7`).
 */
export async function startPayment(
  ref: string,
  choice: 'deposit' | 'full',
): Promise<StartedPayment | BookingProblem> {
  const response = await fetch(`${apiBase()}/bookings/${encodeURIComponent(ref)}/payments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ choice }),
  });

  const payload: unknown = await response.json();

  return response.ok ? (payload as StartedPayment) : (payload as BookingProblem);
}

/**
 * What has actually been paid.
 *
 * The return page asks this rather than believing the query string Paymob sent the browser back
 * with. Paymob's own documentation says so: *"Don't use the transaction response callback to
 * update your order status."* Anybody can call that URL with anything.
 */
export async function fetchPaymentStatus(ref: string): Promise<PaymentStatus | null> {
  const response = await fetch(`${apiBase()}/bookings/${encodeURIComponent(ref)}/payments`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  return response.ok ? ((await response.json()) as PaymentStatus) : null;
}

/** Why a payment could not be started, in words a traveller can act on. */
export function paymentMessage(problem: BookingProblem): string {
  switch (problem.code) {
    case 'BOOKING_STATE_INVALID':
      return problem.title;
    case 'NOT_FOUND':
      return 'We cannot find that booking. Check the reference on your confirmation.';
    default:
      return 'The payment could not be started just now. Nothing has been charged — try again in a moment.';
  }
}

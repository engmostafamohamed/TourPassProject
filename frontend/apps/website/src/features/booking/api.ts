import { apiBase } from '../../core/lib/api';
import type { Group } from './group';
import type { Lead, Traveller } from './travellers';

/**
 * The booking feature's own requests: agreeing a price, and making the booking.
 *
 * Everything before this step reads the programme's endpoints, which `features/programmes`
 * already asks.
 */

/** The extras, as the API takes them: a code and, where it was asked for, a count of travellers. */
function addonPicks(addons: string[]): { code: string; qty?: number }[] {
  return addons.map((pick) => {
    // `split` never returns an empty array, but `noUncheckedIndexedAccess` cannot know that, and
    // the fallback is the honest one rather than a `!`: a pick with no colon *is* its own code.
    //
    // One deliberate difference from the `split(':', 2)` this replaces: `balloon:2:3` used to be
    // read as a quantity of 2, taking the middle of a string it had not understood. It is now the
    // whole group, which is the conservative reading — the UI makes `code` or `code:n` and
    // nothing else, so neither case arises, and inventing a number from a malformed pick is the
    // worse of the two ways to be wrong about money.
    const colon = pick.indexOf(':');
    const code = colon === -1 ? pick : pick.slice(0, colon);
    const parsed = colon === -1 ? Number.NaN : Number(pick.slice(colon + 1));

    return Number.isInteger(parsed) && parsed > 0 ? { code, qty: parsed } : { code };
  });
}

/**
 * The part of a booking a quote is a price for.
 *
 * Built once and sent to both endpoints, because `POST /quotes` and `POST /bookings` must agree
 * about what is being priced or the server refuses the pair — which is the check that makes the
 * price comparison mean anything (`TP-369`). Two places building this is one place too many.
 */
function pricedRequest(
  slug: string,
  input: { date: string; group: Group; addons: string[]; voucher: string },
): Record<string, unknown> {
  return {
    programme: slug,
    date: input.date || null,
    adults: input.group.adults,
    children: input.group.children,
    infants: input.group.infants,
    singleRooms: input.group.singleRooms,
    addons: addonPicks(input.addons),
    // Null and not an empty string: the stored quote records what was asked, and the booking has
    // to send the same thing or it is a different ask (`TP-369`, `UC-B06`).
    voucher: input.voucher.trim() === '' ? null : input.voucher.trim(),
  };
}

/** A price, written down, with the id the booking carries and the moment it stops standing. */
export interface AgreedQuote {
  quoteId: string;
  expiresAt: string;
  quote: { totalMinor: number; depositMinor: number; currency: string };
}

/**
 * Agrees the price the visitor is about to commit to (`D31 §1`, `TP-369`).
 *
 * The figures on the page come from `GET /programmes/:slug/quote`, called on every change while
 * the visitor is still choosing. **This is the last step**: the same arithmetic, written down with
 * an id, so the booking that follows is checked against what they were actually shown rather than
 * priced afresh and called agreed. A deal ending between the two is then a refusal they can see
 * and accept, not a different number on their card.
 */
export async function agreeQuote(
  slug: string,
  input: { date: string; group: Group; addons: string[]; voucher: string },
): Promise<AgreedQuote | BookingProblem> {
  const response = await fetch(`${apiBase()}/quotes`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(pricedRequest(slug, input)),
  });

  const payload: unknown = await response.json();

  return response.ok ? (payload as AgreedQuote) : (payload as BookingProblem);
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

/** What went wrong, as the API says it. The `code` is stable; the `title` is for a human. */
export interface BookingProblem {
  code: string;
  title: string;
  /**
   * `QUOTE_EXPIRED` and `QUOTE_CHANGED` carry a **fresh quote to book against** here, because
   * `D31 §1` says the difference is returned *to accept* — and accepting is booking again at the
   * new price, which needs its id. Every other refusal leaves it out.
   */
  details?: { quoteId?: string; totalMinor?: number; differenceMinor?: number };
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
  input: {
    date: string;
    group: Group;
    addons: string[];
    /** The code the quote was agreed with, or empty. The same one, or the pair is refused. */
    voucher: string;
    lead: Lead;
    travellers: Traveller[];
    /** The quote from `agreeQuote`. The server prices again and compares against it (`TP-369`). */
    quoteId: string;
    /**
     * The waitlist offer being spent, or null (`UC-J03`).
     *
     * The seats on an offered date are held, so for the party holding the offer this is what
     * lets them have them: the server marks the entry booked and takes the seats in the same
     * transaction. For everybody else it is null, which is the ordinary case.
     */
    offerToken: string | null;
  },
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
      ...pricedRequest(slug, input),
      quoteId: input.quoteId,
      offerToken: input.offerToken,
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
    case 'QUOTE_EXPIRED':
      return 'This price has expired. Check the total and press Book again to continue.';
    case 'QUOTE_CHANGED':
      return 'The price changed while you were filling this in. Check the new total and press Book again.';
    // The last use of a limited voucher went between the quote and the booking, so the code the
    // price was agreed with can no longer be used. The seats were never taken — the whole booking
    // is one transaction — so going back and removing the code is all there is to do.
    case 'VALIDATION_FAILED':
      return 'Something on this booking was refused. Check the details and the voucher code, then try again.';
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
export function paymentMessage(problem: BookingProblem): { key: string } | { title: string } {
  switch (problem.code) {
    // The server's own sentence, which says which move was refused and in which language it
    // asked for. Nothing here can improve on it, and a key would have to guess at the reason.
    case 'BOOKING_STATE_INVALID':
      return { title: problem.title };
    case 'NOT_FOUND':
      return { key: 'bookingNotFound' };
    default:
      return { key: 'payStartFailed' };
  }
}

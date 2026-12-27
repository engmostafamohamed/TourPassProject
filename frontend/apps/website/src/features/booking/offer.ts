import { apiBase } from '../../core/lib/api';
import type { Departures } from '../programmes';
import type { BookingProblem } from './api';
import type { Group } from './group';

/**
 * The seats a waitlist offer is holding, read from the token in an email's link (`UC-J03`).
 *
 * Its own file rather than another export in `api.ts`, for the same reason `waitlist.ts` is one:
 * none of it is about a price. It is about **whether these seats are this visitor's at all** —
 * the date reads full to everybody else, because the offer is holding it (`TP-78`).
 */

export interface WaitlistOffer {
  programmeSlug: string;
  programmeTitle: { en: string; ar: string };
  /** The departure, as `YYYY-MM-DD`. */
  date: string;
  /** How many seats are held: the party that joined the list. */
  seats: number;
  /** When the hold lapses, as an ISO instant. */
  expiresAt: string;
  /** The token itself, carried back so the booking can spend it. Never rendered. */
  token: string;
}

/**
 * Asks what the link is worth.
 *
 * Called on the server, when the page is rendered, so the date and the party are right on the
 * first paint — the alternative is a form that opens on "pick a date", finds the offered one
 * full, and then corrects itself once JavaScript has run.
 */
export async function fetchWaitlistOffer(token: string): Promise<WaitlistOffer | BookingProblem> {
  const response = await fetch(`${apiBase()}/waitlist/offers/${encodeURIComponent(token)}`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  const payload: unknown = await response.json();

  return response.ok ? { ...(payload as Omit<WaitlistOffer, 'token'>), token } : (payload as BookingProblem);
}

/**
 * Which message to show when a link does not open an offer, by the API's own code.
 *
 * `OFFER_EXPIRED` is the one worth saying out loud: those seats really were theirs and the day
 * has passed, so the honest answer names what happened and sends them back to the dates — where
 * the waitlist panel will take them again (`TP-47`). A `404` covers a mistyped link and one that
 * has already been used, which the API answers identically on purpose (`D55`), so the message
 * has to cover both without guessing which.
 *
 * Keyed on the code and never on the server's English, which is for a developer reading a log
 * (`D51`).
 */
export const OFFER_MESSAGE_KEYS = {
  OFFER_EXPIRED: 'offerExpired',
  NOT_FOUND: 'offerNotOpen',
} as const;

/** The message key for a refusal, or one true sentence for a code this build has not heard of. */
export function offerMessageKey(code: string): string {
  return OFFER_MESSAGE_KEYS[code as keyof typeof OFFER_MESSAGE_KEYS] ?? 'offerNotOpen';
}

/**
 * The party the form opens on when a link carries an offer: the one that joined the list.
 *
 * Adults, because the waitlist asks for a number of travellers and nothing else — `TP-47` stores
 * one `pax` and no ages, so "four waiting" cannot be split into two adults and two children
 * without inventing it. The visitor can change it on the step, and if they do the seats being
 * held stop matching, which is why `offerTokenFor` checks before sending the token.
 *
 * Held to the trip's own limits, so a party stored before a programme's maximum came down does
 * not open the form on a group it refuses.
 */
export function groupForOffer(seats: number, limits: { minPax: number; maxPax: number }): Group {
  const adults = Math.min(Math.max(seats, limits.minPax), limits.maxPax);

  return { adults, children: 0, infants: 0, singleRooms: 0 };
}

/**
 * The token to send with a booking, or null.
 *
 * Only for the date the offer is actually for. A visitor who follows the link and then picks a
 * different date is an ordinary visitor again: the seats held for them are on the date they have
 * just left, and sending the token would earn a refusal naming a date they are no longer looking
 * at. **This decides nothing the server does not decide again** — `ClaimWaitlistOfferCommand`
 * refuses a token for another departure whatever the browser sends (`TP-78`).
 */
export function offerTokenFor(offer: WaitlistOffer | null, date: string): string | null {
  return offer !== null && offer.date === date ? offer.token : null;
}

/**
 * The dates as this visitor may book them: the offered one is theirs, however full it reads.
 *
 * `GET /departures` is public and anonymous, so it cannot know who is asking — and the offer is
 * **holding** those seats, which is exactly why they are missing from `seatsLeft` (`TP-78`). So
 * the date the email was about comes back `full`, `fitsGroup: false`, and the step renders it as
 * a dead date offering the waitlist again, which is the panel this visitor already came from.
 *
 * Joining the two answers is this page's job, because the page is the only thing holding both.
 * **It decides nothing on its own**: both halves are the server's, and the booking is refused by
 * `ClaimWaitlistOfferCommand` whatever the browser believes. `seatsLeft` becomes the seats held
 * for this party, so the step says how many rather than "Full", and `waitlistOpen` goes false —
 * being offered a seat and queueing for one are not two things anybody does at once.
 */
export function withOfferedDate(departures: Departures, offer: WaitlistOffer | null): Departures {
  if (offer === null) return departures;

  return {
    ...departures,
    items: departures.items.map((item) =>
      item.date === offer.date
        ? {
            ...item,
            seatsLeft: offer.seats,
            full: false,
            bookable: true,
            fitsGroup: true,
            waitlistOpen: false,
          }
        : item,
    ),
  };
}

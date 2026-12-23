import { apiBase } from '../../core/lib/api';
import type { BookingProblem } from './api';

/**
 * Joining the waitlist of a date this party cannot book (`UC-B07`).
 *
 * Its own file rather than another export in `api.ts`, because none of it is about a price: the
 * waitlist is the one thing on this page that costs nothing and commits to nothing, which is
 * also what the panel says out loud.
 */

export interface WaitlistJoin {
  programme: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  travellers: number;
  locale: string;
}

export interface JoinedWaitlist {
  entryId: string;
  date: string;
  travellers: number;
  /** True when this address was already on that date, in which case nothing was written. */
  alreadyWaiting: boolean;
}

/**
 * Puts somebody on the list, or answers why not.
 *
 * The phone is sent as `null` rather than `''` when it is blank: the column is nullable and an
 * empty string is a number nobody can ring.
 */
export async function joinWaitlist(input: WaitlistJoin): Promise<JoinedWaitlist | BookingProblem> {
  const response = await fetch(`${apiBase()}/waitlist`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      programme: input.programme,
      date: input.date,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim() === '' ? null : input.phone.trim(),
      travellers: input.travellers,
      locale: input.locale,
    }),
  });

  const payload: unknown = await response.json();

  return response.ok ? (payload as JoinedWaitlist) : (payload as BookingProblem);
}

/**
 * Which message to show for a refusal, by the API's own error code.
 *
 * **The prototype has one** — `wlErr: 'Add your name and a phone number or e-mail.'` — and it
 * covers only a form filled in wrongly. Each of these is a different thing to do next, and the
 * most important is the good news: `WAITLIST_NOT_NEEDED` means seats appeared while they were
 * reading, so the answer is to go and book rather than to wait for one.
 *
 * Keyed on the code and never on the server's English, which is for a developer reading a log
 * (`D51`).
 */
export const WAITLIST_MESSAGE_KEYS = {
  WAITLIST_NOT_NEEDED: 'waitlistNotNeeded',
  DEPARTURE_CLOSED: 'waitlistDateClosed',
  NOT_FOUND: 'waitlistNoDeparture',
  RATE_LIMITED: 'waitlistTooMany',
  VALIDATION_FAILED: 'waitlistCheckDetails',
} as const;

/**
 * The message key for a refusal, or one true sentence for a code this build has never heard of.
 *
 * The fallback covers a 500 and a dropped connection as well as a newer API: the server is
 * deployed separately, and printing a raw code at a traveller is worse than "that did not work,
 * please try again".
 */
export function waitlistMessageKey(code: string): string {
  return WAITLIST_MESSAGE_KEYS[code as keyof typeof WAITLIST_MESSAGE_KEYS] ?? 'waitlistFailed';
}

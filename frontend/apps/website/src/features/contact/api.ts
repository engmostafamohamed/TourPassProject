import { apiBase, getJson } from '../../core/lib/api';

/**
 * Sending the team a message (`UC-W08`), and reading how else to reach them.
 *
 * The send happens **in the browser**, which is why `apiBase()` falls back to the public address
 * here: the form has state a visitor is typing into, so it cannot be a server action without
 * losing what they wrote on every keystroke.
 */

export interface Enquiry {
  name: string;
  email: string;
  message: string;
  /** The programme's slug, or empty when they did not name one. */
  programme: string;
  locale: string;
}

export interface SentEnquiry {
  enquiryId: string;
}

/** What a refusal looks like. The same shape every endpoint in this API answers with (`D51`). */
export interface EnquiryProblem {
  code: string;
  details?: { fields?: { path: string; reason: string }[]; retryAfterSeconds?: number };
}

/** How to reach the team, as `GET /settings` publishes it. Any field may be empty. */
export interface ContactDetails {
  email: string;
  phone: string;
  address: string;
  whatsapp: string;
}

/**
 * Sends the message, or answers why not.
 *
 * It does not throw on a refusal: every one of them is something the form has to say in the
 * visitor's language beside the right control, and an exception would make the page lose the
 * words they typed. A dropped connection still throws, and the form says so.
 */
export async function sendEnquiry(input: Enquiry): Promise<SentEnquiry | EnquiryProblem> {
  const response = await fetch(`${apiBase()}/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      name: input.name.trim(),
      email: input.email.trim(),
      message: input.message.trim(),
      // Null and not an empty string: the column is nullable and the API reads an empty slug as
      // "they named no trip" either way, but one of the two says it.
      programme: input.programme === '' ? null : input.programme,
      locale: input.locale,
    }),
  });

  const payload: unknown = await response.json();

  return response.ok ? (payload as SentEnquiry) : (payload as EnquiryProblem);
}

/** The ways to reach the team, read on the server when the contact page renders. */
export async function fetchContactDetails(): Promise<ContactDetails> {
  const settings = await getJson<{ contact: ContactDetails }>('/settings', 'The contact details');

  return settings.contact;
}

/**
 * Which message to show for a refusal, by the API's own error code and the field it named.
 *
 * Keyed on the field the refusal named, never on the server's English, which is written for a
 * developer reading a log (`D51`). Three of the four sentences are the prototype's own —
 * `errName`, `errEmailBad` and `errMsg` — so a visitor reads what the design wrote.
 */
const FIELD_MESSAGE_KEYS: Record<string, string> = {
  name: 'errName',
  // The prototype has two addresses errors and the server has one. `errEmailRequired` is reachable
  // only by the check in the browser, which knows the box was empty; by the time the server sees
  // it there is an address in it and the only thing left to say is that it is not one.
  email: 'errEmailInvalid',
  message: 'errMessage',
  programme: 'errProgramme',
};

/** The message key for a field a refusal named, or none when it named nothing this form has. */
export function fieldMessageKey(path: string): string | null {
  return FIELD_MESSAGE_KEYS[path] ?? null;
}

/**
 * The one sentence a refusal gets when it is not about a field.
 *
 * The fallback covers a 500, a dropped connection and a newer API as well: printing a raw code
 * at a visitor is worse than "that did not work, please try again".
 */
export function enquiryMessageKey(code: string): string {
  return code === 'RATE_LIMITED' ? 'errTooMany' : 'errFailed';
}

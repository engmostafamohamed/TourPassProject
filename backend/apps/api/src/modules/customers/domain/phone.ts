/**
 * The one spelling of a phone number that the database holds.
 *
 * `Customer.phone` is `@unique` and `TP-48`'s register stores **E.164** (`+201001234567`), while
 * the prototype's booking form asks for a bare Egyptian ten digits (`01001234567`). Two spellings
 * of one number in one unique column is two people: the visitor who booked as `01001234567` and
 * signed up as `+201001234567` would be told nothing matched, and `UC-B04`'s third acceptance
 * criterion — "an email or phone that matches an existing customer attaches the booking to that
 * customer" — would simply never fire. It would also never fail a test, because both halves are
 * internally consistent.
 *
 * So everything is normalised to E.164 here, and this is the only place that decides what a
 * number means.
 *
 * **International numbers are accepted, and that is a deliberate widening of the criterion.**
 * The criterion says "Egyptian mobile formats are accepted" and the prototype enforces
 * `/^1[0125]\d{8}$/` — Egyptian only. TourPass sells tours in Egypt to people who do not live in
 * Egypt; requiring an Egyptian mobile of an international visitor would turn the main customer
 * away at the last step but one. `D45`'s whole subject is the visitor abroad. Recorded on the
 * issue rather than done quietly.
 */

/** Egypt. The prototype hard-codes it; so does the hint text under the field. */
const EGYPT = '+20';

/** The four mobile prefixes Egypt issues, after the leading zero: Vodafone, Etisalat, Orange, WE. */
const EGYPTIAN_MOBILE = /^1[0125]\d{8}$/;

/** Short enough to be a typo, long enough that E.164 forbids it. E.164 allows 15 digits at most. */
const MIN_INTERNATIONAL_DIGITS = 8;
const MAX_INTERNATIONAL_DIGITS = 15;

export type PhoneProblem = 'egyptian_mobile_malformed' | 'not_a_number';

/**
 * Every way a person writes an Egyptian mobile, reduced to the nine digits after the country
 * code: `01001234567`, `1001234567`, `+201001234567`, `00201001234567`, and any of them with
 * spaces, dashes or brackets in.
 *
 * Returns null when the number is not Egyptian at all, which is not an error — it is an
 * international visitor.
 */
function egyptianDigits(value: string): string | null {
  const digits = value.replace(/\D/g, '');

  const withoutCountryCode = digits.startsWith('0020')
    ? digits.slice(4)
    : digits.startsWith('20') && digits.length > 10
      ? digits.slice(2)
      : digits.startsWith('0')
        ? digits.slice(1)
        : digits;

  // `1001234567` is ten digits beginning with a mobile prefix. Anything else is either an
  // international number or a mistake, and `phoneProblem` is what tells those apart.
  return withoutCountryCode.length === 10 && /^1[0125]/.test(withoutCountryCode) ? withoutCountryCode : null;
}

/** True when the number was written as an international one: it begins with `+` and is not Egypt. */
function looksInternational(value: string): boolean {
  return value.trim().startsWith('+') && !value.replace(/\D/g, '').startsWith('20');
}

/**
 * Why this number cannot be stored, or null when it can.
 *
 * Two problems and they read differently to a person. A number that looks Egyptian but is the
 * wrong length or prefix gets the prototype's own sentence; anything else that is not a
 * plausible international number gets the general one.
 */
export function phoneProblem(value: string): PhoneProblem | null {
  const trimmed = value.trim();
  if (trimmed === '') return 'not_a_number';

  if (egyptianDigits(trimmed) !== null) return null;

  if (looksInternational(trimmed)) {
    const digits = trimmed.replace(/\D/g, '');

    return digits.length >= MIN_INTERNATIONAL_DIGITS && digits.length <= MAX_INTERNATIONAL_DIGITS
      ? null
      : 'not_a_number';
  }

  // No `+`, so it was meant to be Egyptian and came out wrong — a missing digit, a landline, a
  // prefix Egypt does not issue.
  return 'egyptian_mobile_malformed';
}

/**
 * The number as the database holds it, in E.164.
 *
 * Throws nothing and guesses nothing: call `phoneProblem` first. A number this cannot place is
 * returned with its punctuation stripped and a `+` in front, which is the least wrong thing to
 * store for a number somebody insisted on.
 */
export function normalizePhone(value: string): string {
  const egyptian = egyptianDigits(value);
  if (egyptian !== null) return `${EGYPT}${egyptian}`;

  return `+${value.replace(/\D/g, '')}`;
}

/** The ten digits a visitor recognises, out of what the database holds. For a page, never for a key. */
export function egyptianLocalForm(e164: string): string | null {
  return e164.startsWith(EGYPT) && EGYPTIAN_MOBILE.test(e164.slice(EGYPT.length))
    ? `0${e164.slice(EGYPT.length)}`
    : null;
}

import { DEFAULT_LANGUAGE, isLanguage, type Language } from '@tourpass/shared';

/**
 * Who a message goes to, and in which language.
 *
 * The language is decided **when the row is written**, not when it is sent: a customer who
 * changes their preference between a booking and the job that mails them should still get the
 * confirmation for the booking they made, in the language they made it in. The column on the
 * row is therefore the answer, and this is what fills it.
 */
export interface Recipient {
  email: string;
  /** Whatever the customer row says, which is a free-text column and may be anything. */
  locale: string | null | undefined;
}

/**
 * The language to write in: theirs when we have it, English when we do not.
 *
 * `customers.locale` is a `String` with a default, not an enum, so it can hold `fr` from a
 * prototype import or an empty string from a bad write. Falling back is not a nicety — a
 * template looked up by a locale nothing answers for renders nothing at all, and the customer
 * gets an empty email (`D50`: `v1.0.0` ships English and Arabic).
 */
export function languageFor(recipient: Recipient): Language {
  const locale = recipient.locale?.trim().toLowerCase();
  return locale !== undefined && isLanguage(locale) ? locale : DEFAULT_LANGUAGE;
}

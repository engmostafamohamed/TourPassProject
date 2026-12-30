/**
 * How to reach the business: the four details the contact page prints, and the address the form
 * delivers to.
 *
 * Every field is a plain string because every one of them is written by a person and read by a
 * person: a telephone number is `+20 2 2735 0100` with the spaces the business chose, and
 * normalising it to E.164 would publish a number nobody wrote. The one that is used rather than
 * shown — the delivery address — is the exception, and the query normalises that one.
 */
export interface ContactDetails {
  /** The address the page prints. Empty when nobody has set it, and the page then omits the row. */
  email: string;
  phone: string;
  /** Where the office is, in one line. */
  address: string;
  /** Empty when the business has no WhatsApp, which is why the prototype draws that row last. */
  whatsapp: string;
}

/** A settings value that should be a line of text, or an empty string for anything else. */
export function oneLine(value: unknown, most = 200): string {
  if (typeof value !== 'string') return '';
  // A newline in any of these reaches an email header and a page's markup. Collapsed rather than
  // refused: a trailing newline in a settings row is a slip, not an instruction.
  return value.replace(/\s+/g, ' ').trim().slice(0, most);
}

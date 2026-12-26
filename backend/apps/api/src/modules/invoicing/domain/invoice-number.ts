/**
 * What an invoice is called, and the one series it is drawn from.
 *
 * The scheme is the prototype's own — `TPI-<year>-<sequence>`, from `invoice-kit.js` — and its
 * arithmetic is deliberately not. The prototype takes `Math.max(...numbers already used) + 1`,
 * which is the same mistake as its `3200 + db.bookings.length` booking reference: two invoices
 * issued at the same moment read the same maximum and take the same number. `D31 §3` says so in
 * those words, which is why `InvoiceCounter` exists.
 */

/**
 * The only series in use today.
 *
 * A legal sales-invoice sequence may not have holes in it, so there is one series for the whole
 * company rather than one per programme or per year of trading. `TP-51` may add a second for
 * credit notes if `D11` turns out to require it, which is why the counter is keyed by series.
 */
export const INVOICE_SERIES = 'TPI';

/**
 * How many digits the sequence is padded to.
 *
 * Cosmetic, and only cosmetic: the four-thousandth invoice of a year is `TPI-2026-4000` and the
 * ten-thousandth is `TPI-2026-10000`. Padding stops aligning and nothing breaks — unlike the
 * booking reference, whose four digits really are a ceiling of 9,000 per programme.
 */
const DIGITS = 4;

/** `TPI-2026-0001`. The year is the year it is issued in, so the sequence restarts each January. */
export function invoiceNumber(series: string, year: number, sequence: number): string {
  return `${series}-${String(year)}-${String(sequence).padStart(DIGITS, '0')}`;
}

/**
 * What a document number looks like, for a route that is handed one.
 *
 * It is here, beside the function that mints one, for the reason `BOOKING_REF` is in the booking
 * module: a controller with its own idea of the shape is a controller that can refuse numbers
 * invoicing happily issues. Both series match, because `GET /invoices/:number` answers for an
 * invoice and for a credit note alike.
 *
 * The sequence is `{4,}` and not `{4}`: `DIGITS` is padding and not a ceiling, so the
 * ten-thousandth document of a year is `TPI-2026-10000` and this must still accept it.
 */
export const INVOICE_NUMBER = /^TP[IC]-\d{4}-\d{4,}$/;

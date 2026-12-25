import type { Translated } from '@tourpass/shared';

/**
 * What a booking's invoice says, worked out from the booking's own columns.
 *
 * **Not from `priceSnapshot`.** That column holds the whole agreed quote as `jsonb`, which is
 * exactly the kind of untyped blob this repository has been caught by four times — a type that
 * does not declare the data stops the compiler helping (`TP-33`, `TP-440`, `TP-43`, `TP-46`).
 * `totalMinor` and the `booking_addons` rows are typed columns that say the same thing, so the
 * invoice is built from those and cannot drift from what the booking charged.
 */

/** One line of the document, in the shape `invoice_lines` stores. */
export interface InvoiceFigureLine {
  description: Translated;
  qty: number;
  unitMinor: number;
  totalMinor: number;
}

/** Everything the invoice row and its lines need, and nothing else. */
export interface InvoiceFigures {
  lines: InvoiceFigureLine[];
  subtotalMinor: number;
  vatMinor: number;
  totalMinor: number;
}

/** As much of a booking as an invoice is made of. */
export interface InvoiceableBooking {
  /** What the booking was charged, in minor units. The invoice may not disagree with it. */
  totalMinor: number;
  programmeTitle: Translated;
  addons: { name: Translated; qty: number; unitPriceMinor: number; totalMinor: number }[];
}

/**
 * Turns a booking into the figures on its invoice.
 *
 * **The trip line is the remainder, and that is the design.** A voucher and a deal both come off
 * the trip price and never off the extras (`TP-43`, `TP-46`), so after a discount the trip is no
 * longer a round price per head — dividing it back out would print a unit price nobody was
 * charged. Taking it as "the total, less what the extras came to" makes the lines add up to the
 * booking's own total by construction, which is the one property an invoice must have.
 */
export function invoiceFiguresFor(booking: InvoiceableBooking): InvoiceFigures {
  const extras = booking.addons.map((addon) => ({
    description: addon.name,
    qty: addon.qty,
    unitMinor: addon.unitPriceMinor,
    totalMinor: addon.totalMinor,
  }));

  const extrasMinor = extras.reduce((sum, line) => sum + line.totalMinor, 0);
  const tripMinor = booking.totalMinor - extrasMinor;

  const lines = [
    { description: booking.programmeTitle, qty: 1, unitMinor: tripMinor, totalMinor: tripMinor },
    ...extras,
  ];

  return {
    lines,
    subtotalMinor: booking.totalMinor,
    // **Zero until somebody decides otherwise, and that is not this file's decision.** `D11` —
    // whether Egypt's e-invoicing and its tax treatment apply to a tour package — is open, and
    // `invoices.vat_minor` defaults to 0. Writing 14 % here would be a tax ruling made in a
    // domain file by whoever was nearest.
    vatMinor: 0,
    totalMinor: booking.totalMinor,
  };
}

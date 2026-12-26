import { DomainError, fieldProblem, type Translated } from '@tourpass/shared';

import type { InvoiceFigureLine, InvoiceFigures } from './invoice-figures.js';

/**
 * What a credit note is, and the series it is drawn from.
 *
 * A credit note is the document that takes money back off an invoice. It is **not** an edit of
 * the invoice: a sales invoice that has been issued is never changed, because somebody has a
 * copy of it and an auditor counts the series. So a refund is a second document, pointing at the
 * first, carrying negative figures.
 */

/**
 * The credit note's own series, decided for `TP-51` and left open by `D56`.
 *
 * `invoice_counters` is keyed by series precisely so this could be answered either way, and the
 * answer is its own series for three reasons: an accountant tells a document's type from its
 * number, Egypt's ETA treats a credit note as a document type of its own (so `D11` closing
 * cannot force a renumbering of documents already issued), and the prototype says the same with
 * its separate `CN-` prefix in `invoice-kit.js`. `TPI-2026-0007` and `TPC-2026-0001` are two
 * sequences, each unbroken.
 */
export const CREDIT_NOTE_SERIES = 'TPC';

/** As much of an invoice as a credit note is made of. */
export interface CreditableInvoice {
  /** What the invoice came to, a positive figure in minor units. */
  totalMinor: number;
  /**
   * What earlier credit notes against this invoice already came to, as a **positive** figure.
   *
   * Two partial refunds are two credit notes against one invoice, so each has to know what the
   * ones before it took. Zero for the first.
   */
  alreadyCreditedMinor: number;
}

/** Why the money is going back, on the one line the document carries. */
export interface CreditNoteSubject {
  /** The invoice being corrected, so the line says which document this undoes. */
  invoiceNumber: string;
  /** The programme, so the line reads like the invoice it answers. */
  programmeTitle: Translated;
}

/**
 * The figures on a credit note for `refundMinor`, as negatives.
 *
 * **Negative, not positive with a flag.** A credit note's total is what it changes the account
 * by, and the only way the lines of an account add up is if a document that takes money back
 * carries a minus. The alternative — a positive total that the reader is expected to subtract —
 * is how a statement ends up wrong by twice the refund.
 *
 * **One line, not a mirror of the invoice's lines.** A refund is an amount agreed with a
 * traveller, not a decision to un-buy the balloon ride specifically; inventing per-line
 * attribution would put figures on a legal document that nobody chose.
 *
 * **The line does not repeat the invoice number, and that is a rendering constraint made
 * visible.** `@react-pdf/renderer` shapes and orders Arabic correctly on its own, and a line
 * that mixes Arabic with a Latin run is where it stops being reliable — measured, by rendering
 * one and looking at it. The number is already on the document twice over: in its header, under
 * *Credits invoice*, and in `creditForId`. So both languages say the same thing and neither
 * needs a script it cannot lay out.
 */
export function creditNoteFiguresFor(
  invoice: CreditableInvoice,
  refundMinor: number,
  subject: CreditNoteSubject,
): InvoiceFigures {
  assertCreditable(invoice, refundMinor);

  const line: InvoiceFigureLine = {
    description: {
      en: `Refund — ${subject.programmeTitle.en}`,
      ar: `استرداد — ${subject.programmeTitle.ar}`,
    },
    qty: 1,
    unitMinor: -refundMinor,
    totalMinor: -refundMinor,
  };

  return {
    lines: [line],
    subtotalMinor: -refundMinor,
    // Zero for the same reason the invoice's is: `D11` owns the tax ruling, and a rate written
    // in a domain file is a tax ruling made by whoever was nearest. When it is not zero, a
    // credit note's VAT comes back too, which is one more reason it belongs in one place.
    vatMinor: 0,
    totalMinor: -refundMinor,
  };
}

/** What is still available to credit on an invoice, as a positive figure. */
export function creditableRemainderMinor(invoice: CreditableInvoice): number {
  return invoice.totalMinor - invoice.alreadyCreditedMinor;
}

/**
 * Refuses a refund that cannot be credited, before a numbered document exists for it.
 *
 * Both refusals protect the same thing. Crediting more than was invoiced puts TourPass in debt
 * to a traveller on paper for money it never took, and nothing downstream would question it —
 * the figures would simply add up to a negative balance. Crediting nothing produces a legal
 * document that says nothing happened, and burns a number out of the series to say it.
 */
function assertCreditable(invoice: CreditableInvoice, refundMinor: number): void {
  if (!Number.isInteger(refundMinor) || refundMinor <= 0) {
    throw new DomainError('VALIDATION_FAILED', 'A credit note is for a positive amount.', {
      ...fieldProblem('refundMinor', 'not_positive', 'Must be more than zero.'),
    });
  }

  const remainder = creditableRemainderMinor(invoice);

  if (refundMinor > remainder) {
    throw new DomainError('VALIDATION_FAILED', 'That is more than the invoice has left to credit.', {
      ...fieldProblem('refundMinor', 'above_remainder', 'More than this invoice has left to credit.'),
      remainderMinor: remainder,
    });
  }
}

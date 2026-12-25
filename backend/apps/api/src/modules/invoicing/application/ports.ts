/**
 * The only thing the product ever says to an invoicing authority.
 *
 * `D31 §3`: invoices are issued through an internal submission port with a no-op adapter at
 * launch, and "if ETA submission applies, it becomes an adapter plus the returned UUID stored on
 * the invoice — not a rewrite". `D11` — whether Egypt's e-invoicing applies to a tour package —
 * is **open**, and cannot be answered until there is a registered company (`D27`). So the port is
 * the decision that lets every invoicing story be built, tested and shown working before anybody
 * knows the answer, the same way `PaymentGateway` does for Paymob (`D28`).
 *
 * Deliberately small, and carrying no vocabulary of any authority: no taxpayer id, no UUID
 * format, no signing certificate, no document type codes. The day the ETA's own shape has to be
 * spoken, it is spoken inside one adapter.
 */

/** The invoice as the authority is told about it. Our own numbering, our own figures. */
export interface SubmittableInvoice {
  number: string;
  /** `YYYY-MM-DD`, the day it was issued, in Cairo (`D12`). */
  issuedOn: string;
  currency: string;
  subtotalMinor: number;
  vatMinor: number;
  totalMinor: number;
  lines: { description: string; qty: number; unitMinor: number; totalMinor: number }[];
}

/** What came back. A reference only when the authority issues one. */
export interface InvoiceSubmissionResult {
  /**
   * The authority's own id for the document, stored on `invoices.submission_id`.
   *
   * Null is a complete answer, not a missing one: nothing to submit to means nothing to store.
   */
  submissionId: string | null;
}

export interface InvoiceSubmission {
  /**
   * Hands one invoice over, and answers what the authority called it.
   *
   * **It may throw**, and an adapter that talks to a portal will: the job that calls this treats
   * a throw as "not submitted yet" and comes back to it, which is why submission is not done
   * inside the transaction that issues the invoice. A government portal being slow must never be
   * able to hold a traveller's booking confirmation open.
   */
  submit(invoice: SubmittableInvoice): Promise<InvoiceSubmissionResult>;
}

/** The injection token. Nothing outside this module's own factory names an adapter. */
export const INVOICE_SUBMISSION = Symbol('InvoiceSubmission');

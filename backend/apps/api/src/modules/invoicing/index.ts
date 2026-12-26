/**
 * What the rest of the product may use of invoicing.
 *
 * The port and its adapters are **not** here. Nothing outside this module chooses who an invoice
 * is submitted to — that is the point of `D31 §3`'s seam — so a caller gets the commands that
 * issue a document, the queries a customer's own pages read, the renderer that draws one, and
 * nothing else.
 */
export {
  IssueCreditNoteCommand,
  type IssuedCreditNote,
} from './application/commands/issue-credit-note.command.js';
export { IssueInvoiceCommand, type IssuedInvoice } from './application/commands/issue-invoice.command.js';
export {
  SubmitInvoicesCommand,
  type SubmissionReport,
} from './application/commands/submit-invoices.command.js';
export {
  GetInvoiceQuery,
  type MyInvoiceDocument,
  type MyInvoiceLine,
} from './application/queries/get-invoice.query.js';
export {
  MyInvoicesQuery,
  type MyCreditNote,
  type MyInvoiceSummary,
} from './application/queries/my-invoices.query.js';
export { CREDIT_NOTE_SERIES } from './domain/credit-note.js';
export { invoiceFiguresFor, type InvoiceableBooking, type InvoiceFigures } from './domain/invoice-figures.js';
export { INVOICE_NUMBER, INVOICE_SERIES, invoiceNumber } from './domain/invoice-number.js';
export { InvoicePdfRenderer } from './infrastructure/pdf/invoice-pdf.renderer.js';
export { InvoicingModule } from './invoicing.module.js';

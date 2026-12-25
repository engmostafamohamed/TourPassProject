/**
 * What the rest of the product may use of invoicing.
 *
 * The port and its adapters are **not** here. Nothing outside this module chooses who an invoice
 * is submitted to — that is the point of `D31 §3`'s seam — so a caller gets the command that
 * issues one and nothing else.
 */
export { IssueInvoiceCommand, type IssuedInvoice } from './application/commands/issue-invoice.command.js';
export {
  SubmitInvoicesCommand,
  type SubmissionReport,
} from './application/commands/submit-invoices.command.js';
export { invoiceFiguresFor, type InvoiceableBooking, type InvoiceFigures } from './domain/invoice-figures.js';
export { INVOICE_SERIES, invoiceNumber } from './domain/invoice-number.js';
export { InvoicingModule } from './invoicing.module.js';

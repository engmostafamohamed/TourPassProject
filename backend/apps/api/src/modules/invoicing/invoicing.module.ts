import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../platform/database/database.module.js';
import { LoggerModule } from '../../platform/logger/logger.module.js';
import { IssueCreditNoteCommand } from './application/commands/issue-credit-note.command.js';
import { IssueInvoiceCommand } from './application/commands/issue-invoice.command.js';
import { SubmitInvoicesCommand } from './application/commands/submit-invoices.command.js';
import { INVOICE_SUBMISSION, type InvoiceSubmission } from './application/ports.js';
import { GetInvoiceQuery } from './application/queries/get-invoice.query.js';
import { MyInvoicesQuery } from './application/queries/my-invoices.query.js';
import { InvoicePdfRenderer } from './infrastructure/pdf/invoice-pdf.renderer.js';
import { NoopInvoiceSubmission } from './infrastructure/noop.submission.js';
import { SubmitInvoicesJob } from './jobs/submit-invoices.job.js';

/**
 * Invoicing: the `invoices`, `invoice_lines` and `invoice_counters` tables, and the one port an
 * invoicing authority is ever spoken to through (`D31 §3`).
 *
 * **The adapter is chosen once, here.** Today there is exactly one and it submits nothing, because
 * `D11` — whether Egypt's e-invoicing applies to a tour package — cannot be answered until `D27`
 * produces a registered company. The factory is written anyway, so adding the ETA is a class and a
 * line in this file rather than a change to every caller: that is the whole promise `D31 §3`
 * makes, and the only way to keep it is to have the seam before it is needed.
 */
@Module({
  imports: [DatabaseModule, LoggerModule],
  providers: [
    IssueInvoiceCommand,
    IssueCreditNoteCommand,
    SubmitInvoicesCommand,
    MyInvoicesQuery,
    GetInvoiceQuery,
    InvoicePdfRenderer,
    SubmitInvoicesJob,
    NoopInvoiceSubmission,
    {
      provide: INVOICE_SUBMISSION,
      inject: [NoopInvoiceSubmission],
      useFactory: (noop: NoopInvoiceSubmission): InvoiceSubmission => noop,
    },
  ],
  exports: [
    IssueInvoiceCommand,
    IssueCreditNoteCommand,
    SubmitInvoicesCommand,
    MyInvoicesQuery,
    GetInvoiceQuery,
    InvoicePdfRenderer,
    INVOICE_SUBMISSION,
  ],
})
export class InvoicingModule {}

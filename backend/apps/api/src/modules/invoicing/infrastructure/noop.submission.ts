import { Injectable } from '@nestjs/common';

import type { InvoiceSubmission, InvoiceSubmissionResult, SubmittableInvoice } from '../application/ports.js';

/**
 * Submits nothing, successfully — the adapter `D31 §3` asks for at launch.
 *
 * TourPass issues its own numbered invoices and keeps them; there is no authority to send them
 * to, because `D11` has not been answered and cannot be until `D27` produces a company. This is
 * what makes the port honest rather than decorative: every invoice really does go through it, so
 * the path is exercised on every booking in every environment, and the day an ETA adapter is
 * written the only thing that changes is which class the factory returns.
 *
 * It answers `submissionId: null` deliberately. Inventing a reference here — a UUID, the invoice
 * number again — would put a value in the column that means "the authority acknowledged this",
 * which nobody did.
 */
@Injectable()
export class NoopInvoiceSubmission implements InvoiceSubmission {
  async submit(_invoice: SubmittableInvoice): Promise<InvoiceSubmissionResult> {
    return { submissionId: null };
  }
}

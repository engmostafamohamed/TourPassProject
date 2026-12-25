import { Inject, Injectable } from '@nestjs/common';
import { translatedOf } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { PinoLogger } from '../../../../platform/logger/pino.logger.js';
import { INVOICE_SUBMISSION, type InvoiceSubmission } from '../ports.js';

/**
 * How many invoices one run hands over.
 *
 * Small, like the outbox's: an authority that has started refusing should be found out after a
 * few documents rather than after a hundred, and every one of them is a separate transaction.
 */
const BATCH = 25;

/** What one run did, for the job's log line and for a test to assert on. */
export interface SubmissionReport {
  submitted: number;
  failed: number;
}

/** One candidate, as PostgreSQL returns it. */
interface PendingRow {
  id: string;
}

/**
 * Hands every unsubmitted invoice to the port — `D31 §3`'s half that is not the counter.
 *
 * **Separate from issuing on purpose.** `IssueInvoiceCommand` writes the row inside the booking's
 * own transaction, so the invoice and the confirmation cannot disagree; this runs afterwards, so
 * an authority's portal being slow, down, or newly built cannot hold a traveller's confirmation
 * open. It is the same split as `D36`'s outbox, for the same reason.
 *
 * **One invoice, one transaction.** The row is locked with `FOR UPDATE` while it is submitted, so
 * with any number of workers (`D13`) exactly one submits it; a second worker that read the same
 * candidate finds `submittedAt` already set and leaves it alone. A failure simply commits
 * nothing, and the invoice is picked up again on the next run — which is the behaviour a
 * government portal needs, since it may be unavailable for a day and the document is still owed.
 */
@Injectable()
export class SubmitInvoicesCommand {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(INVOICE_SUBMISSION) private readonly submission: InvoiceSubmission,
    private readonly logger: PinoLogger,
  ) {}

  async run(now: Date = new Date()): Promise<SubmissionReport> {
    const pending = await this.prisma.$queryRaw<PendingRow[]>`
      SELECT id
        FROM invoices
       WHERE submitted_at IS NULL
       ORDER BY created_at
       LIMIT ${BATCH}
    `;

    let submitted = 0;
    let failed = 0;

    for (const { id } of pending) {
      if (await this.submitOne(id, now)) submitted += 1;
      else failed += 1;
    }

    return { submitted, failed };
  }

  /** Submits one invoice under its own lock. Answers whether it went. */
  private async submitOne(id: string, now: Date): Promise<boolean> {
    try {
      await this.prisma.$transaction(async (tx) => {
        // Locked and re-read: between the candidate query and here, another worker may have
        // submitted it. `FOR UPDATE` is what makes the check mean anything.
        const [locked] = await tx.$queryRaw<PendingRow[]>`
          SELECT id FROM invoices WHERE id = ${id}::uuid AND submitted_at IS NULL FOR UPDATE
        `;

        if (!locked) return;

        const invoice = await tx.invoice.findUniqueOrThrow({
          where: { id },
          select: {
            number: true,
            issuedOn: true,
            currency: true,
            subtotalMinor: true,
            vatMinor: true,
            totalMinor: true,
            lines: {
              select: { description: true, qty: true, unitMinor: true, totalMinor: true },
              orderBy: { id: 'asc' },
            },
          },
        });

        const { submissionId } = await this.submission.submit({
          number: invoice.number,
          issuedOn: invoice.issuedOn.toISOString().slice(0, 10),
          currency: invoice.currency,
          subtotalMinor: invoice.subtotalMinor,
          vatMinor: invoice.vatMinor,
          totalMinor: invoice.totalMinor,
          // English, because an authority's own filing is in one language and ours is the
          // English column. The traveller's copy is rendered from `description` in whichever
          // language they read.
          lines: invoice.lines.map((line) => ({
            description: translatedOf(line.description).en,
            qty: line.qty,
            unitMinor: line.unitMinor,
            totalMinor: line.totalMinor,
          })),
        });

        await tx.invoice.update({ where: { id }, data: { submissionId, submittedAt: now } });
      });

      return true;
    } catch (error) {
      // Warn, not error: an unreachable authority is expected and the invoice is not lost. It
      // stays unsubmitted and the next run tries again.
      this.logger.warn(
        `Invoice ${id} could not be submitted: ${error instanceof Error ? error.message : String(error)}`,
        'Invoices',
      );

      return false;
    }
  }
}

import { Injectable } from '@nestjs/common';
import { cairoDay, DomainError, fieldProblem, translatedOf } from '@tourpass/shared';

import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { CREDIT_NOTE_SERIES, creditNoteFiguresFor } from '../../domain/credit-note.js';
import { invoiceNumber } from '../../domain/invoice-number.js';
import { takeNextSequence } from '../invoice-counter.js';

/** What the caller is told: enough to put the number on a refund confirmation. */
export interface IssuedCreditNote {
  id: string;
  number: string;
  /** What it credits, as a negative figure in minor units. */
  totalMinor: number;
}

/**
 * Issues a credit note against an invoice — `TP-51`, criterion 3.
 *
 * **Nothing calls this yet, and that is on the issue.** Refunding is `UC-S15`, a staff action in
 * an admin dashboard that is not built, and `PaymentGateway` has no refund either (`TP-100` left
 * it out rather than inventing an endpoint). This is the same arrangement as `TP-370`'s state
 * machines, `TP-99`'s seat lock and `TP-100`'s port: the mechanism exists and is tested, so the
 * story that refunds is a call rather than a new module.
 *
 * **It takes the transaction**, like `IssueInvoiceCommand`. A credit note is a fact about money
 * going back, so it commits with the refund that caused it or not at all — a numbered document
 * for a refund that rolled back is worse than no document, because the series now has a note for
 * money nobody returned.
 */
@Injectable()
export class IssueCreditNoteCommand {
  async run(tx: PrismaTransaction, invoiceId: string, refundMinor: number): Promise<IssuedCreditNote> {
    const invoice = await tx.invoice.findUniqueOrThrow({
      where: { id: invoiceId },
      select: {
        number: true,
        kind: true,
        bookingId: true,
        customerId: true,
        currency: true,
        totalMinor: true,
        booking: { select: { programme: { select: { title: true } } } },
      },
    });

    // A credit note corrects an invoice. Crediting a credit note is a programming error — it
    // would give money back against a document that gave money back — and `creditFor` pointing
    // at one would make the chain unreadable to anybody reconciling the account.
    if (invoice.kind !== 'invoice') {
      throw new DomainError('VALIDATION_FAILED', 'Only an invoice can be credited.', {
        ...fieldProblem('invoiceId', 'not_an_invoice', 'This document is a credit note, not an invoice.'),
      });
    }

    // Summed under the caller's transaction, so two refunds racing each other both see the
    // other's note or neither does. `_sum` of nothing is null, which is the first refund.
    const credited = await tx.invoice.aggregate({
      where: { creditForId: invoiceId },
      _sum: { totalMinor: true },
    });

    const figures = creditNoteFiguresFor(
      {
        totalMinor: invoice.totalMinor,
        // Stored as negatives, asked for as a positive: the domain rule reads "what has already
        // been taken", and a sign flip here keeps the minus in one place.
        alreadyCreditedMinor: -(credited._sum.totalMinor ?? 0),
      },
      refundMinor,
      {
        invoiceNumber: invoice.number,
        programmeTitle: translatedOf(invoice.booking.programme.title),
      },
    );

    const issuedOn = cairoDay();
    const year = Number(issuedOn.slice(0, 4));
    const number = invoiceNumber(
      CREDIT_NOTE_SERIES,
      year,
      await takeNextSequence(tx, CREDIT_NOTE_SERIES, year),
    );

    return tx.invoice.create({
      data: {
        number,
        bookingId: invoice.bookingId,
        customerId: invoice.customerId,
        kind: 'credit_note',
        creditForId: invoiceId,
        subtotalMinor: figures.subtotalMinor,
        vatMinor: figures.vatMinor,
        totalMinor: figures.totalMinor,
        currency: invoice.currency,
        issuedOn: new Date(`${issuedOn}T00:00:00.000Z`),
        lines: {
          create: figures.lines.map((line) => ({
            description: line.description,
            qty: line.qty,
            unitMinor: line.unitMinor,
            totalMinor: line.totalMinor,
          })),
        },
      },
      select: { id: true, number: true, totalMinor: true },
    });
  }
}

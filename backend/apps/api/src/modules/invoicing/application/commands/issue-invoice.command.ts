import { Injectable } from '@nestjs/common';
import { cairoDay, translatedOf } from '@tourpass/shared';

import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { invoiceFiguresFor } from '../../domain/invoice-figures.js';
import { INVOICE_SERIES, invoiceNumber } from '../../domain/invoice-number.js';

/** What the caller is told: enough to put the number in an email. */
export interface IssuedInvoice {
  id: string;
  number: string;
}

/** The counter row, as PostgreSQL hands it back. */
interface CounterRow {
  last_number: number;
}

/**
 * Issues the invoice for a booking — `D31 §3`, and `TP-45`'s and `TP-53`'s open criterion.
 *
 * **It takes the transaction rather than opening one**, like `TakeSeatsCommand` before it. The
 * invoice is a fact about a sale, so it commits with the confirmation that made the sale or not
 * at all: an invoice for a booking that rolled back is a numbered legal document for something
 * that never happened, and a confirmed booking with no invoice is a sale nobody can account for.
 *
 * **Submission is deliberately not here.** The row is written; `SubmitInvoicesCommand` hands it
 * to the port afterwards. An authority's portal on the end of a network call must never be able
 * to hold a traveller's confirmation open — the same argument as `D36`'s outbox, two tables over.
 */
@Injectable()
export class IssueInvoiceCommand {
  async run(tx: PrismaTransaction, bookingId: string): Promise<IssuedInvoice> {
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
      select: {
        customerId: true,
        currency: true,
        totalMinor: true,
        programme: { select: { title: true } },
        addons: {
          select: { qty: true, unitPriceMinor: true, totalMinor: true, addon: { select: { name: true } } },
          orderBy: { id: 'asc' },
        },
      },
    });

    const figures = invoiceFiguresFor({
      totalMinor: booking.totalMinor,
      programmeTitle: translatedOf(booking.programme.title),
      addons: booking.addons.map((line) => ({
        name: translatedOf(line.addon.name),
        qty: line.qty,
        unitPriceMinor: line.unitPriceMinor,
        totalMinor: line.totalMinor,
      })),
    });

    // The day it is issued, in Cairo (`D12`). `new Date().getFullYear()` is the server's year,
    // which is the mistake `cairoDay` exists to stop: for two hours every night it is still
    // yesterday in UTC, and on one night a year that is the wrong year on the invoice.
    const issuedOn = cairoDay();
    const year = Number(issuedOn.slice(0, 4));
    const number = invoiceNumber(INVOICE_SERIES, year, await this.nextSequence(tx, INVOICE_SERIES, year));

    // No catch on the unique index. `invoices_one_per_booking_idx` refuses a second invoice for
    // the same booking, and the only way to reach it is a caller that asked twice — a programming
    // error, which is better reported as one than translated into a polite refusal.
    const invoice = await tx.invoice.create({
      data: {
        number,
        bookingId,
        customerId: booking.customerId,
        kind: 'invoice',
        subtotalMinor: figures.subtotalMinor,
        vatMinor: figures.vatMinor,
        totalMinor: figures.totalMinor,
        currency: booking.currency,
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
      select: { id: true, number: true },
    });

    return invoice;
  }

  /**
   * Takes the next number in the series, and holds the row until the caller's transaction ends.
   *
   * One statement, because the first invoice of a year has no row to lock yet: an insert that
   * falls back to an update locks whichever of the two it ends up doing, and `RETURNING` reads
   * the new value under that same lock. A `SELECT … FOR UPDATE` first would have nothing to lock
   * in January and two transactions would both insert.
   *
   * A rolled-back invoice un-numbers itself, because the increment rolls back with it — which is
   * the property that makes this a sequence with no holes, and the reason it is not a PostgreSQL
   * `SEQUENCE` (those deliberately keep their value on rollback, and a sales invoice sequence
   * with gaps is the thing an auditor asks about).
   */
  private async nextSequence(tx: PrismaTransaction, series: string, year: number): Promise<number> {
    const [row] = await tx.$queryRaw<CounterRow[]>`
      INSERT INTO invoice_counters (series, year, last_number, updated_at)
           VALUES (${series}, ${year}, 1, now())
      ON CONFLICT (series, year)
        DO UPDATE SET last_number = invoice_counters.last_number + 1,
                      updated_at = now()
        RETURNING last_number
    `;

    if (!row) throw new Error(`The invoice counter for ${series}-${String(year)} returned no row.`);

    return row.last_number;
  }
}

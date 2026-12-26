import { Injectable } from '@nestjs/common';
import { translatedOf, type Translated } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/** A credit note, as it appears under the invoice it corrects. */
export interface MyCreditNote {
  number: string;
  /** Cairo day, `YYYY-MM-DD`. */
  issuedOn: string;
  /** Negative: what it takes back off the invoice above it. */
  totalMinor: number;
}

/** One invoice in a customer's list, with whatever has been credited against it. */
export interface MyInvoiceSummary {
  number: string;
  issuedOn: string;
  currency: string;
  totalMinor: number;
  bookingRef: string;
  programmeTitle: Translated;
  /**
   * The credit notes against this invoice, oldest first.
   *
   * **Nested rather than sorted beside it.** Criterion 3 asks that a credit note "appears next
   * to the original invoice", and a flat list in some order is only next to it until somebody
   * changes the order or adds a filter. Under its invoice it cannot be anywhere else.
   */
  creditNotes: MyCreditNote[];
}

/**
 * Every document a customer has, newest first (`UC-B12`, `TP-51`).
 *
 * **The customer is part of the lookup, not a check after it** — `D55` ruling 1, inherited
 * rather than decided again. The id comes from the session actor and never from the request.
 */
@Injectable()
export class MyInvoicesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(customerId: string): Promise<MyInvoiceSummary[]> {
    const invoices = await this.prisma.invoice.findMany({
      where: { customerId, kind: 'invoice' },
      select: {
        number: true,
        issuedOn: true,
        currency: true,
        totalMinor: true,
        booking: { select: { ref: true, programme: { select: { title: true } } } },
        creditedBy: {
          select: { number: true, issuedOn: true, totalMinor: true },
          orderBy: { number: 'asc' },
        },
      },
      // Newest first, and the number breaks a tie: two invoices issued on one day have the same
      // `issuedOn`, which is a `date` and not a timestamp, so without this the order of a day's
      // documents would be whatever PostgreSQL happened to return.
      orderBy: [{ issuedOn: 'desc' }, { number: 'desc' }],
    });

    return invoices.map((invoice) => ({
      number: invoice.number,
      issuedOn: isoDay(invoice.issuedOn),
      currency: invoice.currency,
      totalMinor: invoice.totalMinor,
      bookingRef: invoice.booking.ref,
      programmeTitle: translatedOf(invoice.booking.programme.title),
      creditNotes: invoice.creditedBy.map((note) => ({
        number: note.number,
        issuedOn: isoDay(note.issuedOn),
        totalMinor: note.totalMinor,
      })),
    }));
  }
}

/**
 * A `date` column comes back as midnight UTC, so the ISO day is the day that was stored and no
 * timezone enters into it. Going through a local `Date` is what dated a balance a day early for
 * part of every Cairo evening (`TP-36`).
 */
function isoDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}

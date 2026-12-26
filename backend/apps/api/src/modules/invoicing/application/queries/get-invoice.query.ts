import { Injectable } from '@nestjs/common';
import { DomainError, translatedOf, type Translated } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/** One line of the document, as `invoice_lines` stores it. */
export interface MyInvoiceLine {
  description: Translated;
  qty: number;
  unitMinor: number;
  totalMinor: number;
}

/**
 * One document — an invoice or a credit note — with everything printed on it.
 *
 * **It carries only what the document says, and nothing that moves.** What has been paid and
 * what is still owed are on the trip page, which is where a figure that changes belongs; an
 * invoice that reported today's balance would print differently every time it was opened, and
 * the one property this document must have is that a reprint is the same document.
 *
 * **No `costMinor` anywhere**, the same as `MyTripAddon`: `booking_addons` keeps what an extra
 * costs TourPass, the public quote published it for a fortnight before the `#45` review caught
 * it, and the field is absent from the shape rather than stripped by a caller (`D55` ruling 4).
 * It reaches nothing here either — the figures come from `invoice_lines`, which was written from
 * the booking's own charged columns when the invoice was issued.
 */
export interface MyInvoiceDocument {
  number: string;
  kind: 'invoice' | 'credit_note';
  /** The invoice this credit note corrects, or null on an invoice. */
  creditForNumber: string | null;
  /** Cairo day, `YYYY-MM-DD`. */
  issuedOn: string;
  currency: string;
  subtotalMinor: number;
  vatMinor: number;
  /** Negative on a credit note. */
  totalMinor: number;
  lines: MyInvoiceLine[];
  bookingRef: string;
  programmeTitle: Translated;
  startDate: string;
  endDate: string;
  customerName: string;
  customerEmail: string;
}

/**
 * One of a customer's own documents, by its number (`UC-B12`, `TP-51`).
 *
 * **The customer is part of the lookup and a stranger's number answers `NOT_FOUND`** — `D55`
 * rulings 1 and 2, inherited. A 403 would say *that number exists and is not yours*, and an
 * invoice number is a sequence: `TPI-2026-0001` upwards is every sale TourPass has made, so of
 * everything in this product it is the worst thing to confirm the existence of. Telling the two
 * refusals apart would hand a stranger a count of the company's invoices.
 *
 * It serves the page and the PDF alike, so the two cannot show different figures.
 */
@Injectable()
export class GetInvoiceQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(customerId: string, number: string): Promise<MyInvoiceDocument> {
    const invoice = await this.prisma.invoice.findFirst({
      where: { number, customerId },
      select: {
        number: true,
        kind: true,
        issuedOn: true,
        currency: true,
        subtotalMinor: true,
        vatMinor: true,
        totalMinor: true,
        creditFor: { select: { number: true } },
        customer: { select: { firstName: true, lastName: true, email: true } },
        booking: {
          select: { ref: true, startDate: true, endDate: true, programme: { select: { title: true } } },
        },
        // `id: 'asc'` is insertion order, because the ids are uuid(7) and sort by the moment
        // they were made — so the lines read back in the order the invoice was written, with the
        // trip first and the extras after it.
        lines: {
          select: { description: true, qty: true, unitMinor: true, totalMinor: true },
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!invoice) throw new DomainError('NOT_FOUND', 'No such invoice.', { number });

    return {
      number: invoice.number,
      kind: invoice.kind,
      creditForNumber: invoice.creditFor?.number ?? null,
      issuedOn: isoDay(invoice.issuedOn),
      currency: invoice.currency,
      subtotalMinor: invoice.subtotalMinor,
      vatMinor: invoice.vatMinor,
      totalMinor: invoice.totalMinor,
      lines: invoice.lines.map((line) => ({
        description: translatedOf(line.description),
        qty: line.qty,
        unitMinor: line.unitMinor,
        totalMinor: line.totalMinor,
      })),
      bookingRef: invoice.booking.ref,
      programmeTitle: translatedOf(invoice.booking.programme.title),
      startDate: isoDay(invoice.booking.startDate),
      endDate: isoDay(invoice.booking.endDate),
      // The name as the account holds it. `booking_travellers` has the lead traveller's name
      // too and they are often the same person, but the invoice is addressed to whoever owes the
      // money, which is the account — a parent can book for a family they are not travelling with.
      customerName: `${invoice.customer.firstName} ${invoice.customer.lastName}`.trim(),
      customerEmail: invoice.customer.email,
    };
  }
}

/** A `date` column comes back as midnight UTC: the ISO day is the day that was stored (`TP-36`). */
function isoDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}

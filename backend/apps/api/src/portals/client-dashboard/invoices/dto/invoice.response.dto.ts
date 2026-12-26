import { z } from 'zod';

import { translated } from '../../../../platform/http/index.js';

const DOCUMENT_NUMBER_EXAMPLE = 'TPI-2026-0007';

const creditNoteSchema = z
  .object({
    number: z
      .string()
      .describe('The credit note number. A separate series from the invoices: `TPC`, not `TPI`.')
      .meta({ example: 'TPC-2026-0001' }),
    issuedOn: z.string().describe('The day it was issued, `YYYY-MM-DD` in Cairo.'),
    totalMinor: z
      .int()
      .describe('What it takes back, as a **negative** figure in minor units of the invoice currency.')
      .meta({ example: -30_000 }),
  })
  .meta({ id: 'CreditNote' });

/**
 * One invoice in the list, with whatever has been credited against it.
 *
 * The credit notes are **nested under their invoice** rather than listed beside it. `UC-B12`
 * asks that a credit note appear next to the original, and a flat list in some order is only
 * next to it until somebody adds a filter or changes the sort.
 */
export const invoiceSummarySchema = z
  .object({
    number: z.string().describe('The invoice number.').meta({ example: DOCUMENT_NUMBER_EXAMPLE }),
    issuedOn: z.string().describe('The day it was issued, `YYYY-MM-DD` in Cairo.'),
    currency: z.string().length(3).describe('ISO 4217, e.g. `USD`.').meta({ example: 'USD' }),
    totalMinor: z.int().describe('What the invoice came to, in minor units.').meta({ example: 150_000 }),
    bookingRef: z
      .string()
      .describe('The booking it is for, so the list can link to the trip.')
      .meta({ example: 'TP-LUXA-9073' }),
    programmeTitle: translated.describe('What the trip is called.'),
    creditNotes: z.array(creditNoteSchema).describe('Credit notes against this invoice, oldest first.'),
  })
  .meta({ id: 'InvoiceSummary' });

const invoiceLineSchema = z
  .object({
    description: translated.describe('What the line is for.'),
    qty: z.int().describe('How many.'),
    unitMinor: z.int().describe('The price of one, in minor units. Negative on a credit note.'),
    totalMinor: z.int().describe('What the line came to. Negative on a credit note.'),
  })
  .meta({ id: 'InvoiceLine' });

/**
 * What `GET /invoices/:number` answers with: one document, exactly as it is printed.
 *
 * **It carries nothing that moves.** What has been paid and what is still owed are on the trip
 * (`GET /trips/:ref`), where a figure that changes belongs. An invoice that reported today's
 * balance would read differently every time it was opened, and the one property a tax document
 * must have is that a reprint is the same document.
 */
export const invoiceResponseSchema = z
  .object({
    number: z.string().describe('The document number.').meta({ example: DOCUMENT_NUMBER_EXAMPLE }),
    kind: z
      .enum(['invoice', 'credit_note'])
      .describe('Which kind of document this is, as `invoice_kind` spells it.'),
    creditForNumber: z
      .string()
      .nullable()
      .describe('The invoice this credit note corrects, or null on an invoice.'),
    issuedOn: z.string().describe('The day it was issued, `YYYY-MM-DD` in Cairo.'),
    currency: z.string().length(3).describe('ISO 4217, e.g. `USD`.').meta({ example: 'USD' }),
    subtotalMinor: z.int().describe('Before tax, in minor units.'),
    vatMinor: z
      .int()
      .describe(
        'Tax charged, in minor units. **Always 0 today**: TourPass is not registered for tax ' +
          'and `D11` — whether Egypt e-invoicing reaches a tour package — is open.',
      ),
    totalMinor: z.int().describe('What the document comes to. Negative on a credit note.'),
    lines: z.array(invoiceLineSchema).describe('The lines, in the order they were written.'),
    bookingRef: z.string().describe('The booking it is for.').meta({ example: 'TP-LUXA-9073' }),
    programmeTitle: translated.describe('What the trip is called.'),
    startDate: z.string().describe('The first day of the trip, `YYYY-MM-DD`.'),
    endDate: z.string().describe('The last day of the trip, `YYYY-MM-DD`.'),
    customerName: z.string().describe('Who the document is addressed to: the account holder.'),
    customerEmail: z.string().describe("The account's email address."),
  })
  .meta({ id: 'Invoice' });

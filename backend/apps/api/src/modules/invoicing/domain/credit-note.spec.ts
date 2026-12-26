import { DomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import {
  CREDIT_NOTE_SERIES,
  creditableRemainderMinor,
  creditNoteFiguresFor,
  type CreditableInvoice,
} from './credit-note.js';
import { INVOICE_SERIES } from './invoice-number.js';

const TRIP = { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' };
const SUBJECT = { invoiceNumber: 'TPI-2026-0007', programmeTitle: TRIP };

function invoice(over: Partial<CreditableInvoice> = {}): CreditableInvoice {
  return { totalMinor: 150_000, alreadyCreditedMinor: 0, ...over };
}

describe('CREDIT_NOTE_SERIES', () => {
  it('is its own series and not the invoice one', () => {
    // `D56` left this to `TP-51` and the answer is a second series, so a number says what kind of
    // document it is. If this ever equals `INVOICE_SERIES` the two sequences interleave and every
    // number issued before the change means something different from every number after it.
    expect(CREDIT_NOTE_SERIES).toBe('TPC');
    expect(CREDIT_NOTE_SERIES).not.toBe(INVOICE_SERIES);
  });
});

describe('creditNoteFiguresFor', () => {
  it('carries the refund as a negative total', () => {
    const figures = creditNoteFiguresFor(invoice(), 30_000, SUBJECT);

    expect(figures.totalMinor).toBe(-30_000);
    expect(figures.subtotalMinor).toBe(-30_000);
    expect(figures.vatMinor).toBe(0);
  });

  it('is one line, saying the same thing in both languages', () => {
    const [line, ...rest] = creditNoteFiguresFor(invoice(), 30_000, SUBJECT).lines;

    expect(rest).toEqual([]);
    expect(line?.description.en).toBe('Refund — Luxor and Aswan');
    expect(line?.description.ar).toBe('استرداد — الأقصر وأسوان');
    expect(line?.totalMinor).toBe(-30_000);
  });

  it('keeps Latin out of the Arabic line, because the PDF cannot lay it out', () => {
    // `@react-pdf/renderer` shapes and orders Arabic on its own and stops being reliable when a
    // Latin run is inside an Arabic line — measured by rendering one. The first version of this
    // put the invoice number in the sentence; the number is on the document's header instead.
    const { description } = creditNoteFiguresFor(invoice(), 30_000, SUBJECT).lines[0]!;

    expect(description.ar).not.toMatch(/[A-Za-z]/);
    expect(description.ar).not.toContain(SUBJECT.invoiceNumber);
  });

  it('adds up to its own total, the way the invoice does', () => {
    const figures = creditNoteFiguresFor(invoice(), 12_345, SUBJECT);
    const sum = figures.lines.reduce((total, line) => total + line.totalMinor, 0);

    expect(sum).toBe(figures.totalMinor);
  });

  it('credits the whole invoice when the whole invoice is refunded', () => {
    expect(creditNoteFiguresFor(invoice(), 150_000, SUBJECT).totalMinor).toBe(-150_000);
  });

  it('lets a second credit note take only what the first one left', () => {
    const partlyCredited = invoice({ alreadyCreditedMinor: 110_000 });

    expect(creditableRemainderMinor(partlyCredited)).toBe(40_000);
    expect(creditNoteFiguresFor(partlyCredited, 40_000, SUBJECT).totalMinor).toBe(-40_000);
  });

  it('refuses more than the invoice has left, and says how much that is', () => {
    // Two partial refunds against one invoice is the ordinary case, so the ceiling is the
    // remainder and not the total. Without it the second note would put TourPass in debt on
    // paper for money it never took, and the figures would still add up.
    const partlyCredited = invoice({ alreadyCreditedMinor: 110_000 });

    try {
      creditNoteFiguresFor(partlyCredited, 40_001, SUBJECT);
      expect.unreachable('A credit note above the remainder must be refused.');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      const problem = error as DomainError;
      expect(problem.code).toBe('VALIDATION_FAILED');
      expect(problem.details).toMatchObject({
        fields: [{ path: 'refundMinor', reason: 'above_remainder' }],
        remainderMinor: 40_000,
      });
    }
  });

  it('refuses nothing, and a fraction of a piastre', () => {
    // A credit note for zero is a numbered legal document saying nothing happened, and it spends
    // a number out of the series to say it.
    for (const amount of [0, -1, 1.5]) {
      expect(() => creditNoteFiguresFor(invoice(), amount, SUBJECT)).toThrow(DomainError);
    }
  });
});

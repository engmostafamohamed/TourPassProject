import { describe, expect, it } from 'vitest';

import { NoopInvoiceSubmission } from './noop.submission.js';

describe('NoopInvoiceSubmission', () => {
  const invoice = {
    number: 'TPI-2026-0001',
    issuedOn: '2026-12-24',
    currency: 'USD',
    subtotalMinor: 138_000,
    vatMinor: 0,
    totalMinor: 138_000,
    lines: [{ description: 'Luxor and Aswan', qty: 1, unitMinor: 138_000, totalMinor: 138_000 }],
  };

  it('accepts an invoice and reports no authority reference', async () => {
    // Null, never an invented id. The column it is written to means "the authority acknowledged
    // this document", and at launch nobody did — `D11` is open and there is nothing to submit to.
    await expect(new NoopInvoiceSubmission().submit(invoice)).resolves.toEqual({ submissionId: null });
  });

  it('never refuses, so the port is exercised on every booking', async () => {
    // This is production until `D11` closes, not a stub for tests. If it could fail, every
    // environment would carry invoices stuck unsubmitted for a reason nobody could act on.
    await expect(new NoopInvoiceSubmission().submit({ ...invoice, lines: [] })).resolves.toBeDefined();
  });
});

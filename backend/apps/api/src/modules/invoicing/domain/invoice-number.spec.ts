import { describe, expect, it } from 'vitest';

import { INVOICE_SERIES, invoiceNumber } from './invoice-number.js';

describe('invoiceNumber', () => {
  it('is the series, the year and the padded sequence', () => {
    expect(invoiceNumber('TPI', 2026, 1)).toBe('TPI-2026-0001');
    expect(invoiceNumber('TPI', 2026, 73)).toBe('TPI-2026-0073');
  });

  it('keeps counting past the padding instead of wrapping', () => {
    // The padding is presentation. A product that stopped at 9,999 invoices in a year, or
    // started again at 0001, would be a product that cannot be audited.
    expect(invoiceNumber('TPI', 2026, 10_000)).toBe('TPI-2026-10000');
  });

  it('restarts the sequence in a new year', () => {
    expect(invoiceNumber('TPI', 2027, 1)).toBe('TPI-2027-0001');
  });

  it('uses the prototype series', () => {
    // `invoice-kit.js`: `TPI-<year>-<seq>`. A customer who has an invoice from the prototype and
    // one from the product should not be holding two unrelated numbering schemes.
    expect(invoiceNumber(INVOICE_SERIES, 2026, 1)).toBe('TPI-2026-0001');
  });
});

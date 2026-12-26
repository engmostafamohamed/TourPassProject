import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { MyInvoiceDocument } from '../../application/queries/get-invoice.query.js';
import { INVOICE_FONT_DIR } from './fonts.js';
import { InvoicePdfRenderer } from './invoice-pdf.renderer.js';
import { sheetFor } from './invoice.template.js';

const INVOICE: MyInvoiceDocument = {
  number: 'TPI-2026-0007',
  kind: 'invoice',
  creditForNumber: null,
  issuedOn: '2026-12-25',
  currency: 'USD',
  subtotalMinor: 150_000,
  vatMinor: 0,
  totalMinor: 150_000,
  lines: [
    {
      description: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
      qty: 1,
      unitMinor: 138_000,
      totalMinor: 138_000,
    },
    {
      description: { en: 'Hot-air balloon at dawn', ar: 'منطاد الهواء الساخن عند الفجر' },
      qty: 2,
      unitMinor: 6_000,
      totalMinor: 12_000,
    },
  ],
  bookingRef: 'TP-LUXA-9073',
  programmeTitle: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  startDate: '2027-01-02',
  endDate: '2027-01-06',
  customerName: 'Nadia Farouk',
  customerEmail: 'nadia.farouk@example.com',
};

const CREDIT_NOTE: MyInvoiceDocument = {
  ...INVOICE,
  number: 'TPC-2026-0001',
  kind: 'credit_note',
  creditForNumber: 'TPI-2026-0007',
  subtotalMinor: -30_000,
  totalMinor: -30_000,
  lines: [
    {
      description: { en: 'Refund — Luxor and Aswan', ar: 'استرداد — الأقصر وأسوان' },
      qty: 1,
      unitMinor: -30_000,
      totalMinor: -30_000,
    },
  ],
};

const renderer = new InvoicePdfRenderer();

describe('the fonts the invoice is drawn with', () => {
  // A PDF embeds the glyphs it draws and this library falls back to Helvetica, which has no
  // Arabic at all — so a font that did not reach the build is an Arabic invoice of empty boxes,
  // and nothing about it throws. Reading the bytes is the only thing that says they are there.
  it.each(['Cairo-Regular.ttf', 'Cairo-Bold.ttf'])('%s is where the renderer looks for it', (file) => {
    const path = join(INVOICE_FONT_DIR, file);

    expect(existsSync(path), `${path} is missing — nest-cli.json copies these into dist`).toBe(true);
    // `\0\u0001\0\0` is a TrueType file's magic number. A 404 page saved under a `.ttf` name is
    // the way this goes wrong, and it is a perfectly valid file of the wrong kind.
    expect(readFileSync(path).subarray(0, 4).toString('latin1')).toBe('\0\u0001\0\0');
  });

  it('ships the licence beside them, because the OFL requires it', () => {
    expect(existsSync(join(INVOICE_FONT_DIR, 'OFL.txt'))).toBe(true);
  });
});

describe('InvoicePdfRenderer', () => {
  it.each(['en', 'ar'] as const)('draws a one-page PDF in %s', async (language) => {
    const pdf = await renderer.render(INVOICE, language);

    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(countPages(pdf)).toBe(1);
    // A document with no embedded font is one that silently rendered the Arabic as nothing.
    expect(pdf.toString('latin1')).toContain('Cairo');
  });

  it('draws a credit note as well as an invoice', async () => {
    const pdf = await renderer.render(CREDIT_NOTE, 'ar');

    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(countPages(pdf)).toBe(1);
  });

  it('writes the two languages differently, so the language is really read', async () => {
    // Without this the whole pair of tests above would pass on a renderer that ignored its
    // second argument and drew English twice.
    const [english, arabic] = await Promise.all([
      renderer.render(INVOICE, 'en'),
      renderer.render(INVOICE, 'ar'),
    ]);

    expect(arabic.equals(english)).toBe(false);
  });

  it('mirrors the Arabic page by hand, because `direction` does nothing in this library', () => {
    // Measured, not assumed: `direction: 'rtl'` is declared in this library's own style types
    // and changes no layout at all, so every row is mirrored with `row-reverse` and every
    // `left`/`right` is a `start`/`end`. Nothing a rendered page can be asserted against would
    // catch that coming back — both languages still differ, and both still hold one page — so
    // the rule is asserted here, where it is written.
    const ltr = sheetFor('ltr');
    const rtl = sheetFor('rtl');

    expect(ltr.row.flexDirection).toBe('row');
    expect(rtl.row.flexDirection).toBe('row-reverse');
    expect(ltr.header.flexDirection).toBe('row');
    expect(rtl.header.flexDirection).toBe('row-reverse');

    // A figure sits at the far edge of its column in both languages, which is a different edge.
    expect(ltr.cellAmount.textAlign).toBe('right');
    expect(rtl.cellAmount.textAlign).toBe('left');
    expect(ltr.page.textAlign).toBe('left');
    expect(rtl.page.textAlign).toBe('right');
  });

  it('names the file after the document', () => {
    expect(renderer.fileName(INVOICE)).toBe('TPI-2026-0007.pdf');
    expect(renderer.fileName(CREDIT_NOTE)).toBe('TPC-2026-0001.pdf');
  });
});

/**
 * How many `/Type /Page` objects the file holds. One, for every invoice this product issues.
 *
 * `[^s]` so `/Type /Pages`, the node that holds them, is not counted as one of them.
 */
function countPages(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

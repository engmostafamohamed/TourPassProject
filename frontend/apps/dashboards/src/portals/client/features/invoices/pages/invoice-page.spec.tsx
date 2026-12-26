import type { Invoice } from '@tourpass/api-client/client/models';
import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { INVOICE_PATH, invoicePath } from '../paths';

import { InvoicePage } from './invoice-page';

/**
 * `TP-51`. One invoice on screen, with the PDF one link away.
 *
 * The acceptance criterion is *"I can view and download it as a PDF in my language"*, which is
 * two claims: the document reads in the language the dashboard is showing, and the link asks the
 * API for that same language. Both are asserted here; the PDF itself is drawn by the backend and
 * tested there (`invoice-pdf.renderer.spec.ts`).
 */

const INVOICE: Invoice = {
  number: 'TPI-2026-0145',
  kind: 'invoice',
  creditForNumber: null,
  issuedOn: '2026-12-25',
  currency: 'USD',
  subtotalMinor: 150_000,
  vatMinor: 0,
  totalMinor: 150_000,
  lines: [
    {
      description: { en: 'Luxor and Aswan, airport to airport', ar: 'الأقصر وأسوان، من المطار إلى المطار' },
      qty: 2,
      unitMinor: 69_000,
      totalMinor: 138_000,
    },
    {
      description: { en: 'Hot-air balloon at dawn, Luxor', ar: 'رحلة بالون عند الفجر، الأقصر' },
      qty: 1,
      unitMinor: 12_000,
      totalMinor: 12_000,
    },
  ],
  bookingRef: 'TP-LUXA-9073',
  programmeTitle: { en: 'Luxor and Aswan, airport to airport', ar: 'الأقصر وأسوان، من المطار إلى المطار' },
  startDate: '2027-01-02',
  endDate: '2027-01-06',
  customerName: 'Nadia Farouk',
  customerEmail: 'nadia.farouk@example.com',
};

const CREDIT_NOTE: Invoice = {
  ...INVOICE,
  number: 'TPC-2026-0001',
  kind: 'credit_note',
  creditForNumber: 'TPI-2026-0145',
  issuedOn: '2026-12-26',
  subtotalMinor: -40_000,
  totalMinor: -40_000,
  lines: [
    {
      description: {
        en: 'Refund — Luxor and Aswan, airport to airport',
        ar: 'استرداد — الأقصر وأسوان، من المطار إلى المطار',
      },
      qty: 1,
      unitMinor: -40_000,
      totalMinor: -40_000,
    },
  ],
};

function render(language: Language, invoice: Invoice | null = INVOICE): string {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [{ id: 'invoice', path: INVOICE_PATH, Component: InvoicePage, loader: () => invoice }],
    {
      initialEntries: [invoicePath(invoice?.number ?? 'TPI-0000-0000')],
      hydrationData: { loaderData: { invoice } },
    },
  );

  return renderToStaticMarkup(<RouterProvider router={router} />);
}

const location = globalThis.location as unknown;

beforeAll(async () => {
  // This app's tests run in `node`, so there is no `location`; the PDF link is derived from the
  // hostname (`TP-85`), which is the one thing a stub here can say and cannot get wrong.
  Object.defineProperty(globalThis, 'location', {
    value: { hostname: 'app.tourpass.com' },
    configurable: true,
  });

  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

afterAll(() => {
  Object.defineProperty(globalThis, 'location', { value: location, configurable: true });
});

describe('TP-51: one invoice', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('shows the number, the day it was issued and who it is for', () => {
      const html = render(language);

      expect(html).toContain(INVOICE.number);
      expect(html).toContain(copy.invoice.invoice);
      expect(html).toContain(INVOICE.customerName);
      expect(html).toContain(INVOICE.customerEmail);
      expect(html).toContain(language === 'en' ? 'December' : 'ديسمبر');
    });

    it('lists every line with its quantity, unit price and amount', () => {
      const html = render(language);

      expect(html).toContain(INVOICE.lines[0]?.description[language]);
      expect(html).toContain(INVOICE.lines[1]?.description[language]);
      expect(html).toContain(language === 'en' ? '$690' : '٦٩٠');
      expect(html).toContain(language === 'en' ? '$1,380' : '١٬٣٨٠');
      expect(html).toContain(language === 'en' ? '$120' : '١٢٠');
      expect(html).toContain(language === 'en' ? '$1,500' : '١٬٥٠٠');
    });

    it('links to the trip it is for', () => {
      expect(render(language)).toContain(`href="/trips/${INVOICE.bookingRef}"`);
    });

    /** The criterion's own words: downloadable *as a PDF in my language*. */
    it('offers the PDF in the language the page is showing', () => {
      const html = render(language);

      expect(html).toContain(
        `href="https://api.tourpass.com/api/v1/client/invoices/${INVOICE.number}/pdf?lang=${language}"`,
      );
      expect(html).toContain(copy.invoice.download);
    });

    it('shows a credit note as a credit note, and names the invoice it corrects', () => {
      const html = render(language, CREDIT_NOTE);

      expect(html).toContain(copy.invoice.creditNote);
      expect(html).toContain(copy.invoice.creditFor);
      expect(html).toContain(`href="/invoices/${INVOICE.number}"`);
      expect(html).toMatch(language === 'en' ? /-\$400/ : /-[\u200e\u200f\u061c]*٤٠٠/);
      expect(html).toContain(CREDIT_NOTE.lines[0]?.description[language]);
    });

    it('says so plainly when this account has no such document', () => {
      const html = render(language, null);

      expect(html).toContain(copy.invoice.missingTitle);
      expect(html).toContain(copy.invoice.back);
      // Nothing about whether that number exists. An invoice number is a sequence, so confirming
      // one would be confirming how many sales TourPass has made.
      expect(html).not.toContain(INVOICE.customerName);
    });

    it('prints no translation key', () => {
      expect(render(language)).not.toMatch(/invoice\.[a-zA-Z]/);
    });
  });

  /**
   * TourPass is not registered for tax (`D27`, `D11` open), so `vatMinor` is 0 on every document
   * this product issues — and a line reading "VAT 0" from an unregistered seller claims a
   * registration that does not exist. The backend's template holds the same rule.
   */
  it('prints no VAT line while no VAT is charged', () => {
    const html = render('en');

    expect(html).not.toContain(en.invoice.vat);
    expect(html).not.toContain(en.invoice.subtotal);
    expect(html).toContain(en.invoice.total);
  });

  it('prints the subtotal and the VAT the day one is charged', () => {
    const html = render('en', { ...INVOICE, subtotalMinor: 150_000, vatMinor: 21_000, totalMinor: 171_000 });

    expect(html).toContain(en.invoice.vat);
    expect(html).toContain(en.invoice.subtotal);
    expect(html).toContain('$210');
    expect(html).toContain('$1,710');
  });

  /** `cost_minor` is on every `booking_addons` row and absent from this contract by design. */
  it('never shows what anything costs TourPass', () => {
    expect(render('en').toLowerCase()).not.toContain('cost');
  });
});

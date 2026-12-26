import type { InvoiceSummary } from '@tourpass/api-client/client/models';
import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { INVOICES_PATH } from '../paths';

import { InvoicesPage } from './invoices-page';

/**
 * `TP-51`. The invoice list — *"given my invoice list, when I open one…"*.
 *
 * Rendered rather than asserted about, for the reason `CLAUDE.md` records three times over: a
 * renamed stylesheet, an undeclared class and a missing translation key all type-check and pass
 * every other test. What is checked is what arrives in the markup.
 */

const CREDITED: InvoiceSummary = {
  number: 'TPI-2026-0145',
  issuedOn: '2026-12-25',
  currency: 'USD',
  totalMinor: 150_000,
  bookingRef: 'TP-LUXA-9073',
  programmeTitle: { en: 'Luxor and Aswan, airport to airport', ar: 'الأقصر وأسوان، من المطار إلى المطار' },
  creditNotes: [{ number: 'TPC-2026-0001', issuedOn: '2026-12-26', totalMinor: -40_000 }],
};

const PLAIN: InvoiceSummary = {
  number: 'TPI-2026-0144',
  issuedOn: '2026-12-20',
  currency: 'USD',
  totalMinor: 19_000,
  bookingRef: 'TP-ABUS-4471',
  programmeTitle: { en: 'Abu Simbel by road', ar: 'أبو سمبل برًّا' },
  creditNotes: [],
};

function render(language: Language, invoices: InvoiceSummary[] = [CREDITED, PLAIN]): string {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [{ id: 'invoices', path: INVOICES_PATH, Component: InvoicesPage, loader: () => invoices }],
    { initialEntries: [INVOICES_PATH], hydrationData: { loaderData: { invoices } } },
  );

  return renderToStaticMarkup(<RouterProvider router={router} />);
}

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-51: the invoice list', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('lists every invoice with its number, trip, day and total', () => {
      const html = render(language);

      expect(html).toContain(CREDITED.number);
      expect(html).toContain(PLAIN.number);
      expect(html).toContain(CREDITED.programmeTitle[language]);
      expect(html).toContain(language === 'en' ? '$1,500' : '١٬٥٠٠');
      expect(html).toContain(language === 'en' ? '$190' : '١٩٠');
      expect(html).toContain(language === 'en' ? 'December' : 'ديسمبر');
    });

    it('opens each one', () => {
      const html = render(language);

      expect(html).toContain(`href="/invoices/${CREDITED.number}"`);
      expect(html).toContain(`href="/invoices/${PLAIN.number}"`);
    });

    /**
     * The third acceptance criterion, read as it is written: *"a credit note appears next to the
     * original invoice"*. The markup order is the assertion — the note has to come after the
     * invoice it credits and before the next invoice, which is the one arrangement a reader can
     * make sense of without being told which number corrects which.
     */
    it('puts a credit note under the invoice it credits', () => {
      const html = render(language);
      const invoice = html.indexOf(CREDITED.number);
      const credit = html.indexOf('TPC-2026-0001');
      const next = html.indexOf(PLAIN.number);

      expect(credit).toBeGreaterThan(invoice);
      expect(next).toBeGreaterThan(credit);
      expect(html).toContain(copy.invoices.creditNote);
      // Negative, and shown as the money it takes back rather than recomputed here. Arabic
      // puts bidi marks around the sign (`Intl`'s own doing, not ours), so the minus and the
      // digits are matched with whatever invisible characters it chose between them.
      expect(html).toMatch(language === 'en' ? /-\$400/ : /-[\u200e\u200f\u061c]*٤٠٠/);
    });

    it('says so plainly when there are none yet', () => {
      const html = render(language, []);

      expect(html).toContain(copy.invoices.empty);
      expect(html).not.toContain('TPI-');
    });

    it('prints no translation key', () => {
      expect(render(language)).not.toMatch(/invoices\.[a-zA-Z]/);
    });
  });
});

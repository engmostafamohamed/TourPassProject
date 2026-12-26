import { formatMoney } from '@tourpass/shared';
import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { PayBalanceButton } from './pay-button';

/**
 * "Pay the balance" (`UC-B11`, `TP-50`).
 *
 * Criterion 3 is a thing that is **not** on the page, which is the one kind of assertion no
 * amount of looking at a screen makes reliably: a button that should disappear when a trip is
 * settled is exactly the condition somebody removes while tidying a ternary.
 */

const REF = 'TP-LUXA-5231';
const OWED = 151_600;

const render = (language: Language, amountMinor: number): string => {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(<PayBalanceButton amountMinor={amountMinor} bookingRef={REF} currency="USD" />);
};

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-50: the pay button', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    it('TP-50 criterion 3: draws nothing at all when nothing is owed', () => {
      // Not a disabled button — that invites *why can I not pay?* on a trip already paid.
      expect(render(language, 0)).toBe('');
    });

    it('TP-50 offers the balance, with the amount on the button', () => {
      const html = render(language, OWED);

      expect(html).toContain('<button');
      expect(html).toContain(formatMoney(OWED, 'USD', language));
    });

    it('TP-50 prints no translation key', () => {
      // next-intl's sibling fault on this side: a missing key renders its own path, and
      // `typecheck`, `lint` and every other test stay green.
      expect(render(language, OWED)).not.toContain('pay.');
    });

    it('TP-50 is a plain button, not a form submit', () => {
      // `Button` defaults to `type="submit"` because a sign-in form's Enter key needs it. This
      // one sits inside the trip page, which is not a form — and a submit button outside one
      // reloads the page in some browsers rather than paying anything.
      expect(render(language, OWED)).toContain('type="button"');
    });
  });

  it('TP-50 does not offer to pay a negative balance', () => {
    // `outstandingMinor` is clamped at zero by `outstandingMinor()` on the server, so this is
    // belt and braces — but the condition is `<= 0` rather than `=== 0` precisely so that an
    // overpaid trip, if one ever existed, offers nothing instead of a nonsense amount.
    expect(render('en', -500)).toBe('');
  });
});

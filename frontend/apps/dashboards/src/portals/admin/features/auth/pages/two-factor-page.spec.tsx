import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { VERIFY_PATH } from '../paths';

import { TwoFactorPage } from './two-factor-page';

/**
 * `TP-54`, criterion 1: *"access is refused until the code is right"* — the screen that asks.
 *
 * It renders twice over: with a challenge in the router's state, and without one. The second is
 * the case worth a test, because a page reached by reload or bookmark has nothing to spend and
 * must send somebody back to the password rather than show a form that cannot work.
 */

function render(language: Language, state: unknown): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[{ pathname: VERIFY_PATH, state }]}>
      <Routes>
        <Route path={VERIFY_PATH} element={<TwoFactorPage />} />
        <Route path="/sign-in" element={<p>back at the password</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-54: the code page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;
    const handed = { challengeToken: 'challenge-from-step-one', next: '' };

    it('asks for the six digits, with a real label and its hint', () => {
      const html = render(language, handed);

      expect(html).toMatch(/for="code"[^>]*>[^<]*<\/label>/);
      expect(html).toContain('id="code"');
      expect(html).toContain('aria-describedby="code-hint"');
      expect(html).toContain(copy.twoFactor.codeHint);
    });

    it('asks for digits and nothing else, and stops at six', () => {
      const html = render(language, handed).toLowerCase();

      // `inputMode` rather than `type="number"`: the numeric keypad on a phone without the
      // spinner, the scroll wheel, or a dropped leading zero. React 19 emits both verbatim in
      // static markup, which was measured rather than assumed (`TP-425`).
      expect(html).toContain('inputmode="numeric"');
      expect(html).toContain('maxlength="6"');
      expect(html).toContain('autocomplete="one-time-code"');
      expect(html).not.toContain('type="number"');
    });

    it('keeps the digits left-to-right even on the Arabic page', () => {
      // Six digits read the same way in either language, and in an RTL paragraph they can be
      // reordered on screen — which is the one thing a code must never be.
      expect(render(language, handed)).toContain('dir="ltr"');
    });

    it('writes this language’s words and not a translation key', () => {
      const html = render(language, handed);

      expect(html).toContain(copy.twoFactor.title);
      expect(html).toContain(copy.twoFactor.intro);
      expect(html).toContain(copy.twoFactor.submit);
      expect(html).not.toMatch(/twoFactor\.[a-zA-Z]+/);
    });

    it('never puts the challenge in the markup for a form to carry', () => {
      const html = render(language, handed);

      // The token travels in the router's state and is sent from the submit handler. A hidden
      // input holding it would put it in the DOM, in a saved page and in anything that scrapes one.
      expect(html).not.toContain(handed.challengeToken);
      expect(html).not.toContain('type="hidden"');
    });

    it('draws no form at all when there is no challenge', () => {
      const html = render(language, null);

      // A reload, a bookmark, or somebody typing the address. There is nothing to spend, so the
      // page renders `<Navigate>` and no form — and **the redirect itself cannot be seen here**:
      // static rendering runs once and navigating is an effect, so what a server-rendered string
      // can prove is the absence of the form. Where it goes is `handed-challenge.spec.ts`'s
      // subject and the router's.
      expect(html).not.toContain('id="code"');
      expect(html).not.toContain(copy.twoFactor.title);
      expect(html).not.toContain('<form');
    });
  });
});

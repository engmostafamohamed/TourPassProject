import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';
import { type Language, directionOf } from '@tourpass/shared';

import { FORGOT_PASSWORD_PATH } from '../paths';

import { SignInPage } from './sign-in-page';

/**
 * `TP-272`. The sign-in screen as it actually arrives.
 *
 * Rendered rather than asserted about: `CLAUDE.md` records twice over that a frontend rename or
 * a wrong class type-checks and passes every test — and that `next build` found in a second what
 * eighteen tests had not. This renders the real component tree with the real translation files
 * and reads the markup.
 *
 * It does not click anything. Submitting, the redirect and the error sentence are behaviour, and
 * behaviour needs the Playwright suite nobody has written.
 */

/**
 * The page, rendered in one language, as a string of HTML.
 *
 * Called **inside** each test and never beside it: `describe.each` runs its body while vitest is
 * collecting, which is before `beforeAll`, so a render hoisted out of a test runs against an
 * i18next that has not been initialised. That is what the first run of this file did.
 */
function render(language: Language): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/sign-in']}>
      <SignInPage />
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

describe('TP-272: the sign-in page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('asks for an email address and a password, each with a real label', () => {
      const html = render(language);

      // `htmlFor`/`id`, not a placeholder standing in for a label: a placeholder vanishes the
      // moment somebody types, and a screen reader announces nothing at all (CLAUDE.md asks for
      // "a label on every control").
      expect(html).toContain(`<label class="`);
      expect(html).toMatch(/for="email"[^>]*>[^<]*<\/label>/);
      expect(html).toMatch(/for="password"[^>]*>[^<]*<\/label>/);
      expect(html).toContain('id="email"');
      expect(html).toContain('id="password"');
    });

    it('uses the right input types, so a phone offers the right keyboard and hides the password', () => {
      const html = render(language);

      expect(html).toContain('type="email"');
      expect(html).toContain('type="password"');

      // Matched without regard to case on purpose. React 19 emits `autoComplete="email"`
      // verbatim in static markup — checked against react-dom 19.3.1 — while it lowercases
      // `autoFocus`. HTML attribute names are case-insensitive, so a browser reads both the
      // same; asserting the lower-case spelling was asserting something HTML never promised.
      expect(html.toLowerCase()).toContain('autocomplete="email"');
      expect(html.toLowerCase()).toContain('autocomplete="current-password"');
    });

    it('points each input at its own hint', () => {
      const html = render(language);

      expect(html).toContain('aria-describedby="email-hint"');
      expect(html).toContain('aria-describedby="password-hint"');
      expect(html).toContain('id="email-hint"');
      expect(html).toContain('id="password-hint"');
    });

    it('writes this language’s words and not a translation key', () => {
      const html = render(language);

      expect(html).toContain(copy.signIn.title);
      expect(html).toContain(copy.signIn.email);
      expect(html).toContain(copy.signIn.password);
      expect(html).toContain(copy.signIn.submit);

      // A missing key renders as the key itself — `signIn.submit` printed on the button.
      expect(html).not.toMatch(/signIn\.[a-zA-Z]+/);
    });

    it('submits the form, so the Enter key signs somebody in', () => {
      const html = render(language);

      expect(html).toContain('type="submit"');
    });

    it('offers the language switch, named in each language’s own script', () => {
      const html = render(language);

      // Somebody who cannot read this page has to be able to find their own language on it.
      expect(html).toContain(copy.language.en);
      expect(html).toContain(copy.language.ar);
    });

    it('keeps the address left-to-right even on the Arabic page', () => {
      const html = render(language);

      // An email address is Latin text in every language, and rendering it right-to-left puts
      // the dot and the domain in the wrong visual order.
      expect(html).toContain('dir="ltr"');
    });

    it('offers the forgotten-password link, which TP-425 is what finally made sendable', () => {
      const html = render(language);

      // `D44` held this back until something could send an email, and this test asserted its
      // absence for four days. It is the link somebody locked out of their account needs, so it
      // is asserted by the address it goes to and not only by its words.
      expect(html).toContain(`href="${FORGOT_PASSWORD_PATH}"`);
      expect(html).toContain(copy.forgotPassword.link);
    });
  });

  it('says the same things in both languages, in different words', () => {
    const english = render('en');
    const arabic = render('ar');

    expect(arabic).not.toBe(english);
    expect(arabic).toContain(ar.signIn.title);
    expect(english).toContain(en.signIn.title);
  });

  it('is Arabic right-to-left and English left-to-right', () => {
    // The page itself does not set `dir`; `<html>` does, from the language (i18n.ts), which is
    // the only place above everything that renders — a portal included.
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });
});

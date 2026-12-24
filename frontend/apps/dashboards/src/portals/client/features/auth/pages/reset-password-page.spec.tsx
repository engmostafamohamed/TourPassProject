import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';
import { SIGN_IN_PATH } from '@/platform/routing/return-to';
import type { Language } from '@tourpass/shared';

import { PASSWORD_MIN_LENGTH } from '../api';
import { emailHandedOver } from '../handed-email';
import { FORGOT_PASSWORD_PATH, RESET_CODE_LENGTH, RESET_PASSWORD_PATH } from '../paths';

import { ResetPasswordPage } from './reset-password-page';

/** `TP-425`. Where the code is spent, and the address the emailed button opens. */
function render(language: Language, state?: unknown): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[{ pathname: RESET_PASSWORD_PATH, state }]}>
      <ResetPasswordPage />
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

describe('TP-425: the reset-password page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('asks for the address, the code and the new password, each with a real label', () => {
      const html = render(language);

      for (const field of ['email', 'code', 'password']) {
        expect(html).toMatch(new RegExp(`for="${field}"[^>]*>[^<]*</label>`));
        expect(html).toContain(`id="${field}"`);
        expect(html).toContain(`aria-describedby="${field}-hint"`);
      }
    });

    /**
     * The address is asked for even though the step before knows it, because the emailed button
     * opens this page directly: somebody arriving from their inbox has no router state at all.
     */
    it('stands on its own for somebody arriving straight from the email', () => {
      const html = render(language);

      expect(html).toContain('id="email"');
      expect(html).toContain('type="submit"');
    });

    it('asks for the code as digits that keep a leading zero', () => {
      const html = render(language);

      // Never `type="number"`: it strips the leading zero, and `004271` is a code while `4271`
      // is a different one.
      expect(html).not.toContain('type="number"');

      // Lower-cased before matching: React 19 emits `inputMode` and `maxLength` verbatim in
      // static markup, the same way it does `autoComplete`, while it lowercases `autoFocus`.
      // HTML attribute names are case-insensitive, so a browser reads either the same.
      expect(html.toLowerCase()).toContain('inputmode="numeric"');
      expect(html.toLowerCase()).toContain(`maxlength="${RESET_CODE_LENGTH}"`);
      expect(html.toLowerCase()).toContain('autocomplete="one-time-code"');
    });

    it('offers to store the new password rather than filling in the old one', () => {
      const html = render(language);

      expect(html).toContain('type="password"');
      expect(html.toLowerCase()).toContain('autocomplete="new-password"');
      expect(html.toLowerCase()).not.toContain('autocomplete="current-password"');
    });

    it('says how long the password has to be, in the number the contract carries', () => {
      const html = render(language);

      // Not an 8 typed into a translation file: `PASSWORD_MIN_LENGTH` is generated from the
      // contract, so the hint cannot promise a rule the server does not enforce.
      expect(html).toContain(String(PASSWORD_MIN_LENGTH));
      expect(html).not.toContain('{{min}}');
    });

    it('keeps the address and the digits left-to-right even on the Arabic page', () => {
      const html = render(language);

      expect([...html.matchAll(/dir="ltr"/g)].length).toBeGreaterThanOrEqual(3);
    });

    it('writes this language’s words and not a translation key', () => {
      const html = render(language);

      expect(html).toContain(copy.resetPassword.title);
      expect(html).toContain(copy.resetPassword.code);
      expect(html).toContain(copy.resetPassword.submit);
      expect(html).not.toMatch(/resetPassword\.[a-zA-Z]+/);
      expect(html).not.toMatch(/forgotPassword\.[a-zA-Z]+/);
    });

    it('leads to a new code and back to the sign-in form', () => {
      const html = render(language);

      // A code that has expired or been spent is a dead end without this link, and three of the
      // four refusals this page can show end in "ask for a new one".
      expect(html).toContain(`href="${FORGOT_PASSWORD_PATH}"`);
      expect(html).toContain(`href="${SIGN_IN_PATH}"`);
      expect(html).toContain(copy.resetPassword.noCode);
    });

    it('tells somebody the reset signed every device out, this one included', () => {
      // The server revokes every session, so the page after cannot be a dashboard — and if it
      // said nothing, somebody would be left wondering why their phone asked them to sign in.
      const done = language === 'en' ? en.resetPassword.doneIntro : ar.resetPassword.doneIntro;

      expect(done.length).toBeGreaterThan(20);
      expect(done).not.toBe(copy.resetPassword.intro);
    });
  });

  /**
   * The prefill is a value, not markup.
   *
   * `react-hook-form` writes a default into an uncontrolled input from its ref callback, which
   * is a thing that happens in a browser and not in static markup — so there is no `value="…"`
   * to assert here, and asserting one would be asserting something server rendering never does.
   * This app is a Vite single-page app and never renders on a server; the rule worth testing is
   * which values it will take from the route it came from, and that is a pure function.
   */
  describe('the address handed over by the step before', () => {
    it('is used when it is an address', () => {
      expect(emailHandedOver({ email: 'nadia.farouk@example.com' })).toBe('nadia.farouk@example.com');
    });

    it('is nothing at all when somebody arrived straight from the email', () => {
      expect(emailHandedOver(null)).toBeUndefined();
      expect(emailHandedOver(undefined)).toBeUndefined();
    });

    it('ignores anything else the previous route put there', () => {
      expect(emailHandedOver({ email: 42 })).toBeUndefined();
      expect(emailHandedOver({ email: { address: 'x@y.co' } })).toBeUndefined();
      expect(emailHandedOver('nonsense')).toBeUndefined();
      expect(emailHandedOver({ somethingElse: 'x@y.co' })).toBeUndefined();
    });
  });

  it('is the address the emailed button opens', () => {
    // `RequestPasswordResetCommand` builds the button as `${PUBLIC_APP_URL}/reset-password`, and
    // the two workspaces share no code. Each side pins the string, so a rename fails on whichever
    // side moved rather than arriving as a dead link in somebody's inbox.
    expect(RESET_PASSWORD_PATH).toBe('/reset-password');
  });

  it('says the same things in both languages, in different words', () => {
    expect(render('ar')).not.toBe(render('en'));
    expect(render('ar')).toContain(ar.resetPassword.title);
    expect(render('en')).toContain(en.resetPassword.title);
  });
});

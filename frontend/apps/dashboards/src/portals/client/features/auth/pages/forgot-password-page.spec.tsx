import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';
import { SIGN_IN_PATH } from '@/platform/routing/return-to';
import type { Language } from '@tourpass/shared';

import { FORGOT_PASSWORD_PATH } from '../paths';

import { ForgotPasswordPage } from './forgot-password-page';

/**
 * `TP-425`. Where somebody asks for a code.
 *
 * Rendered rather than asserted about, the same as the sign-in page: `CLAUDE.md` records twice
 * over that a frontend rename or a wrong class type-checks and passes every test.
 */
function render(language: Language): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[FORGOT_PASSWORD_PATH]}>
      <ForgotPasswordPage />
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

describe('TP-425: the forgotten-password page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('asks for one address, with a real label', () => {
      const html = render(language);

      // `htmlFor`/`id`, not a placeholder standing in for a label (CLAUDE.md asks for "a label
      // on every control").
      expect(html).toMatch(/for="email"[^>]*>[^<]*<\/label>/);
      expect(html).toContain('id="email"');
      expect(html).toContain('type="email"');
      expect(html.toLowerCase()).toContain('autocomplete="email"');

      // One field and nothing else: the code is not asked for here, because there is none yet.
      expect(html).not.toContain('id="code"');
      expect(html).not.toContain('id="password"');
    });

    it('points the input at its hint', () => {
      const html = render(language);

      expect(html).toContain('aria-describedby="email-hint"');
      expect(html).toContain('id="email-hint"');
    });

    it('keeps the address left-to-right even on the Arabic page', () => {
      const html = render(language);

      // An address is Latin text in every language; right-to-left puts the dot and the domain
      // in the wrong visual order.
      expect(html).toContain('dir="ltr"');
    });

    it('writes this language’s words and not a translation key', () => {
      const html = render(language);

      expect(html).toContain(copy.forgotPassword.title);
      expect(html).toContain(copy.forgotPassword.intro);
      expect(html).toContain(copy.forgotPassword.submit);
      expect(html).not.toMatch(/forgotPassword\.[a-zA-Z]+/);
    });

    it('leads back to the sign-in form, for somebody who has remembered after all', () => {
      const html = render(language);

      expect(html).toContain(`href="${SIGN_IN_PATH}"`);
      expect(html).toContain(copy.forgotPassword.backToSignIn);
    });

    it('submits the form, so the Enter key sends it', () => {
      const html = render(language);

      expect(html).toContain('type="submit"');
    });

    /**
     * The one that matters, and the reason this page has two states at all.
     *
     * The server answers 204 for an address with no account, a blocked account and somebody who
     * has asked three times already — so this page may not tell anybody that the address exists.
     * The words are the whole protection, and they are the kind of words that get "improved"
     * into *"we have sent you a code"* by anyone who does not know why they are hedged.
     */
    it('promises nothing about whether that address has an account', () => {
      expect(copy.forgotPassword.sentIntro).not.toBe(copy.forgotPassword.intro);

      const sent = en.forgotPassword.sentIntro.toLowerCase();
      expect(sent).toContain('if that address');
      expect(sent).not.toContain('we have sent');
      expect(sent).not.toContain('we sent');

      // The Arabic hedges the same way: «إذا كان لهذا البريد حساب» — *if* this address has an
      // account. Asserted on the word, because a translation is where a hedge gets lost.
      expect(ar.forgotPassword.sentIntro).toContain('إذا');
    });
  });

  it('says the same things in both languages, in different words', () => {
    expect(render('ar')).not.toBe(render('en'));
    expect(render('ar')).toContain(ar.forgotPassword.title);
    expect(render('en')).toContain(en.forgotPassword.title);
  });
});

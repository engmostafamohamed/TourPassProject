import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { StaffSignInPage } from './staff-sign-in-page';

/**
 * `TP-54`. The back office's sign-in screen as it actually arrives.
 *
 * Rendered rather than reasoned about, for the reason `CLAUDE.md` records twice: a wrong class or
 * a missing label type-checks, lints and passes every other test. This renders the real tree with
 * the real translation files and reads the markup.
 *
 * It does not submit anything. The two steps, the refusals and the redirect are behaviour, and
 * the integration suite on the server side is what covers those.
 */

/** Called inside each test: a `describe.each` body runs before `beforeAll` (`TP-272`). */
function render(language: Language): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={['/sign-in']}>
      <StaffSignInPage />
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

describe('TP-54: the staff sign-in page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('asks for a work address and a password, each with a real label', () => {
      const html = render(language);

      // `htmlFor`/`id`, not a placeholder: a placeholder disappears the moment somebody types and
      // a screen reader announces nothing at all (`CLAUDE.md` asks for a label on every control).
      expect(html).toMatch(/for="email"[^>]*>[^<]*<\/label>/);
      expect(html).toMatch(/for="password"[^>]*>[^<]*<\/label>/);
      expect(html).toContain('id="email"');
      expect(html).toContain('id="password"');
    });

    it('writes the prototype’s own words for this screen, and not a translation key', () => {
      const html = render(language);

      expect(html).toContain(copy.staffSignIn.title);
      expect(html).toContain(copy.staffSignIn.intro);
      expect(html).toContain(copy.staffSignIn.email);
      expect(html).toContain(copy.staffSignIn.submit);

      expect(html).not.toMatch(/staffSignIn\.[a-zA-Z]+/);
    });

    it('keeps the address left-to-right even on the Arabic page', () => {
      const html = render(language);

      // An address is Latin text in either language, and in an RTL paragraph the dot and the
      // domain come out in the wrong order. Counted rather than just found: both fields carry it,
      // and asserting the substring once would pass with only one of them marked.
      expect([...html.matchAll(/dir="ltr"/g)]).toHaveLength(2);
    });

    it('offers the language switch, each language named in its own script', () => {
      const html = render(language);

      expect(html).toContain(copy.language.en);
      expect(html).toContain(copy.language.ar);
    });

    it('offers no way in but the password', () => {
      const html = render(language);

      // No "forgotten password" and no "create an account": a staff account is made by the owner
      // (`TP-72`), and a self-service reset into the back office is a decision nobody has taken.
      // The client portal's form has both, and this is what keeps them from being copied over.
      expect(html.toLowerCase()).not.toContain('forgot');
      expect(html.toLowerCase()).not.toContain('reset-password');
      expect(html).not.toContain('/register');
    });

    it('leaves the prototype’s demo-account list behind', () => {
      const html = render(language);

      // `liDemo` fills the form from a list of static staff logins, which is the demo shortcut
      // `CLAUDE.md` names by name.
      expect(html.toLowerCase()).not.toContain('demo');
    });

    it('submits, so the Enter key signs somebody in', () => {
      expect(render(language)).toContain('type="submit"');
    });
  });
});

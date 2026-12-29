import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { DRAFT, PUBLISHED } from '../fixtures';
import { programmePathFor } from '../paths';
import { ProgrammeTable } from './programme-table';

/**
 * `UC-S02` criterion 1, from the back office's side: **a draft is findable here and nowhere else.**
 *
 * The other half of that criterion — that the website shows nobody — is asserted against the
 * running API in `create-or-edit-a-programme.int-spec.ts`. This is the half a visitor to the back
 * office sees: the draft in the list, saying out loud that it is not on the site.
 */

function render(language: Language, programmes = [DRAFT, PUBLISHED]): string {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [{ path: '/', Component: () => <ProgrammeTable programmes={programmes} /> }],
    { initialEntries: ['/'] },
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

describe('TP-55: the catalogue table', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('lists the draft as well as the published programme', () => {
      const html = render(language);

      expect(html).toContain('Luxor and Aswan');
      expect(html).toContain(copy.programmes.status.draft);
      expect(html).toContain(copy.programmes.status.published);
    });

    it('says which of them a visitor can see', () => {
      const html = render(language);

      expect(html).toContain(copy.programmes.notLive);
      expect(html).toContain(copy.programmes.live);
    });

    it('links each one to its editor', () => {
      expect(render(language)).toContain(`href="${programmePathFor(DRAFT.id)}"`);
    });

    /** The one field that must not change by accident, so it is on the row and left to read. */
    it('shows the web address the right way round inside an Arabic page', () => {
      expect(render(language)).toContain('<span class="_slug_');
      expect(render(language)).toMatch(/dir="ltr"[^>]*>\/luxor-and-aswan/u);
    });

    it('says so when there is nothing yet', () => {
      expect(render(language, [])).toContain(copy.programmes.none);
    });

    it('leaks no translation key', () => {
      expect(render(language)).not.toMatch(/\bprogrammes\.[a-zA-Z]/u);
    });
  });

  /** `TP-52`'s lesson: a number interpolated into Arabic prose must not arrive in Latin digits. */
  it('writes the length and the price in Arabic digits on an Arabic page', () => {
    const html = render('ar');
    const text = html.replace(/<[^>]*>/gu, ' ');

    expect(text).toContain('٥');
    expect(text).toContain('٤');
    // The web address and the class names are the only Latin left, and both are inside tags.
    expect(text).not.toMatch(/\b\d+\b/u);
  });
});

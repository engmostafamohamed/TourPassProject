import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import type { ProgrammesData } from '../api';
import { DRAFT, PUBLISHED, TYPES } from '../fixtures';
import { NEW_PROGRAMME_PATH, PROGRAMMES_PATH } from '../paths';
import { ProgrammesPage } from './programmes-page';

/** `UC-S02`: the catalogue, as the router assembles it. */

const data: ProgrammesData = { programmes: [DRAFT, PUBLISHED], types: TYPES };

function render(language: Language): string {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [{ id: 'programmes', path: PROGRAMMES_PATH, Component: ProgrammesPage, loader: () => data }],
    { initialEntries: [PROGRAMMES_PATH], hydrationData: { loaderData: { programmes: data } } },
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

describe('TP-55: the catalogue page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('draws the catalogue it was given', () => {
      const html = render(language);

      expect(html).toContain(copy.programmes.title);
      // The draft has no Arabic title, so `pickText` falls back to the English on both pages;
      // the published one has both, so an Arabic reader gets the Arabic. That fallback is the
      // prototype's own architecture — "so a half translated language still reads".
      expect(html).toContain('Luxor and Aswan');
      expect(html).toContain(language === 'en' ? 'Abu Simbel' : 'أبو سمبل');
    });

    it('offers somewhere to start one', () => {
      const html = render(language);

      expect(html).toContain(`href="${NEW_PROGRAMME_PATH}"`);
      expect(html).toContain(copy.programmes.start);
    });

    it('leaks no translation key', () => {
      expect(render(language)).not.toMatch(/\b(programmes|errors)\.[a-zA-Z]/u);
    });
  });
});

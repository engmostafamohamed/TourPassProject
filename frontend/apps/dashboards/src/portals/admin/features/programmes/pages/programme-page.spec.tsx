import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import type { ProgrammeData } from '../api';
import { DEPARTURES, PRICING, PROGRAMME, TYPES } from '../fixtures';
import { PROGRAMME_PATH, programmePathFor, PROGRAMMES_PATH } from '../paths';
import { ProgrammePage } from './programme-page';

/**
 * `UC-S02`: the editor, as the router actually assembles it.
 *
 * `TP-49` found that a page can be perfectly correct and still be handed its data by a route that
 * was never wired, so the route is real here and only the fetch is not.
 */

const data: ProgrammeData = { programme: PROGRAMME, types: TYPES, dates: DEPARTURES, pricing: PRICING };

function render(language: Language): string {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [{ id: 'programme', path: PROGRAMME_PATH, Component: ProgrammePage, loader: () => data }],
    {
      initialEntries: [programmePathFor(PROGRAMME.id)],
      hydrationData: { loaderData: { programme: data } },
    },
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

describe('TP-55: the programme editor', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    /**
     * The Arabic title is empty on this fixture on purpose. `pickText` falls back to the English,
     * which is the prototype's own architecture — "so a half translated language still reads".
     */
    it('heads the page with the programme, falling back to the English title', () => {
      const html = render(language);

      expect(html).toContain('Luxor and Aswan');
      expect(html).toContain(copy.programmes.status.draft);
      expect(html).toContain(copy.programmes.notLive);
    });

    it('offers the basics with a label on every control', () => {
      const html = render(language);

      expect(html).toContain(copy.programmes.form.identity);
      expect(html).toContain(copy.programmes.form.shape);
      expect(html).toContain(copy.programmes.form.terms);

      const labels = [...html.matchAll(/<label[^>]*for="([^"]+)"/gu)].map((match) => match[1]);
      const inputs = [...html.matchAll(/<(?:input|select)[^>]*id="([^"]+)"/gu)].map((match) => match[1]);

      expect(inputs.length).toBeGreaterThan(5);
      for (const input of inputs) expect(labels).toContain(input);
    });

    /** It is a table, so the kinds come from the server and the codes are what a save sends. */
    it('offers the kinds the server answered with, by name', () => {
      const html = render(language);

      expect(html).toContain(language === 'en' ? 'Day trip' : 'رحلة يوم');
      expect(html).toContain('value="package"');
    });

    /**
     * **Nobody can type a version.** It is held by the page and put back on by `saveProgramme`,
     * so the form has no control for it at all — not even a hidden one, which would have been
     * machinery whose round trip nothing here could check (a default value is written into an
     * uncontrolled input by a ref callback, which never happens in static markup, `TP-425`).
     */
    it('offers no control for the version', () => {
      const html = render(language);

      expect(html).not.toContain('type="hidden"');
      expect(html).not.toContain('name="version"');
    });

    it('links back to the catalogue', () => {
      expect(render(language)).toContain(`href="${PROGRAMMES_PATH}"`);
    });

    /** Nothing is said about a conflict until one happens. */
    it('shows no conflict notice on a page that has just loaded', () => {
      expect(render(language)).not.toContain(copy.programmes.conflict.title);
    });

    it('leaks no translation key', () => {
      expect(render(language)).not.toMatch(/\b(programmes|errors)\.[a-zA-Z]/u);
    });
  });

  it('writes no Latin digit into the Arabic page’s prose', () => {
    const text = render('ar').replace(/<[^>]*>/gu, ' ');

    expect(text).not.toMatch(/\b\d+\b/u);
  });
});

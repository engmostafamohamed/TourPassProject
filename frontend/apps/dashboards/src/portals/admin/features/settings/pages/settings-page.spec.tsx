import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';
import { SETTINGS_PANELS, SETTINGS_PATH } from '@/portals/admin/core/layout';

import { SettingsPage } from './settings-page';

/**
 * The Settings hub (`TP-75`), which exists because the menu points at it.
 *
 * The page itself is a list of links, so the test worth having is the one the page cannot pass by
 * accident: that **every panel in the list has copy in both languages**. The titles are built
 * from `panel.key` at run time, so a panel added without its two messages would render its own
 * key path on a live page — the fault `TP-39` found with `booking.adultsMany`.
 */

async function render(language: Language): Promise<string> {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter([{ path: SETTINGS_PATH, Component: SettingsPage }], {
    initialEntries: [SETTINGS_PATH],
  });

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

describe('TP-75: the settings hub', () => {
  it.each(SETTINGS_PANELS)('has a title and a description for $key in both languages', ({ key }) => {
    for (const copy of [en, ar] as unknown as Record<string, Record<string, string>>[]) {
      expect(copy[key]?.title, `${key}.title`).toBeTruthy();
      expect(copy[key]?.note, `${key}.note`).toBeTruthy();
    }
  });

  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('links to every panel this person may open', async () => {
      const html = await render(language);

      expect(html).toContain(copy.settings.title);
      for (const panel of SETTINGS_PANELS) expect(html).toContain(`href="${panel.path}"`);
    });

    it('leaks no translation key', async () => {
      const html = await render(language);

      expect(html).not.toMatch(/settings\.[a-z]/iu);
    });
  });
});

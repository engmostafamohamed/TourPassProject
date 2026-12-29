import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { EditorTabs } from './editor-tabs';
import { EDITOR_TABS, type EditorTab } from './tabs';

/**
 * The editor's tabs (`TP-56`).
 *
 * The thing worth asserting is not that four buttons render: it is that exactly **one** of them is
 * `aria-selected`, and that each one is a `<button>` rather than a link. A tab that was a link
 * would leave the page, and a planner who had filled in three days and clicked "Photographs" would
 * lose them — which is the one failure a tabbed editor must not have.
 */

function render(current: EditorTab, language: Language = 'en'): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(<EditorTabs current={current} onChange={() => undefined} />);
}

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-56: the editor tabs', () => {
  it('TP-56 marks exactly one tab as the current one', () => {
    for (const tab of EDITOR_TABS) {
      const html = render(tab);

      expect(html.match(/aria-selected="true"/gu)).toHaveLength(1);
      expect(html).toContain(`id="programme-tab-${tab}"`);
      // The selected tab names the panel it controls, which is what makes it a tab and not a link.
      // React writes the props in the order they are given, so `aria-selected` comes first here.
      expect(html).toMatch(new RegExp(`aria-selected="true" aria-controls="programme-panel-${tab}"`, 'u'));
    }
  });

  it('TP-56 draws buttons and never links, so a tab change never leaves the page', () => {
    const html = render('itinerary');

    expect(html.match(/<button/gu)).toHaveLength(EDITOR_TABS.length);
    expect(html).not.toContain('<a ');
    expect(html).toContain('role="tablist"');
  });

  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    it(`TP-56 names all four parts and leaks no key in ${language}`, () => {
      const copy = language === 'en' ? en : ar;
      const html = render('basics', language);

      for (const tab of EDITOR_TABS) {
        expect(html).toContain(copy.programmes.tabs[tab]);
      }

      expect(html).not.toContain('programmes.tabs');
    });
  });
});

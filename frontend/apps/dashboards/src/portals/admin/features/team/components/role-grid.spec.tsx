import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import type { Role, SectionLevels } from '../api';
import { RoleGrid } from './role-grid';

/**
 * `UC-S20` criterion 1: the grid, and that **every choice on it comes from the server**.
 *
 * The two things a careless version gets wrong are both rendered here: a section the catalogue
 * has no action for must not offer a level — storing one would make the editor and the permission
 * guard two different answers — and a built-in role must be shown and not editable, because *why
 * can I not change the owner* is better answered by a sentence than by a missing row.
 */

const sections: SectionLevels[] = [
  { section: 'team', levels: [3, 2, 1] },
  { section: 'settings', levels: [3, 1] },
  { section: 'programmes', levels: [] },
];

const role = (over: Partial<Role>): Role => ({
  id: '019396aa-0000-7000-8000-000000000002',
  code: 'manager',
  name: { en: 'Manager', ar: 'مدير' },
  system: false,
  canExport: true,
  canSeeContacts: true,
  levels: { team: 2 },
  staffCount: 3,
  ...over,
});

const render = (language: Language, subject: Role): string => {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(<RoleGrid role={subject} sections={sections} onSaved={() => undefined} />);
};

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-72: what a role reaches', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('offers only the levels the section can be granted', () => {
      const html = render(language, role({}));

      // `settings` has an action at 1 and at 3 and none at 2, so 2 is not on offer: a grid
      // holding it would read back as 1 the next time this screen was opened.
      const settings = html.slice(html.indexOf('id="019396aa-0000-7000-8000-000000000002-settings"'));
      const choices = settings.slice(0, settings.indexOf('</select>'));
      expect(choices).toContain(copy.roles.levels['1']);
      expect(choices).toContain(copy.roles.levels['3']);
      expect(choices).not.toContain(`>${copy.roles.levels['2']}<`);
    });

    it('offers nothing at all for a section with no action yet', () => {
      const html = render(language, role({}));

      expect(html).toContain(copy.roles.nothingYet);
      expect(html).not.toContain('id="019396aa-0000-7000-8000-000000000002-programmes"');
    });

    it('shows the level the role holds as the one selected', () => {
      const html = render(language, role({ levels: { team: 2 } }));

      // React writes `selected` after `value`, which is worth pinning rather than guessing at.
      expect(html).toMatch(/<option value="2" selected/u);
    });

    it('shows a built-in role and does not let it be edited', () => {
      const html = render(language, role({ system: true }));

      expect(html).toContain(copy.roles.builtIn);
      expect(html).toContain('disabled');
      expect(html).not.toContain(copy.roles.save);
    });

    it('says how many people hold it, in this language\u2019s digits', () => {
      const html = render(language, role({ staffCount: 3 }));

      expect(html).toContain(copy.roles.held.replace('{{count}}', '3'));
    });

    it('labels every control and leaks no translation key', () => {
      const html = render(language, role({}));

      // `&` in "Guides & team" arrives as `&amp;`: this is static markup, not the DOM.
      expect(html).toContain(
        copy.roles.levelFor.replace('{{section}}', copy.sections.team).replace('&', '&amp;'),
      );
      expect(html).not.toMatch(/roles\.[a-zA-Z]/u);
    });
  });
});

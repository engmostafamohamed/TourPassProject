import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import type { Role, StaffMember } from '../api';
import { TeamTable } from './team-table';

/**
 * `UC-S20`: the team, and which actions each row offers.
 *
 * **Hiding an action is a courtesy and never the control** — the server refuses what it will not
 * do whatever this draws — but a row that offers "take off the team" against your own account is
 * an invitation to a refusal, and a row that offers it against somebody who has already left is
 * a button that does nothing. Both are rendered here and read as markup, which is the only way
 * to make the claim.
 */

const ME = '019396aa-0000-7000-8000-00000000aaaa';

const roles: Role[] = [
  {
    id: '019396aa-0000-7000-8000-000000000001',
    code: 'owner',
    name: { en: 'Owner', ar: 'المالك' },
    system: true,
    canExport: true,
    canSeeContacts: true,
    levels: { team: 3 },
    staffCount: 1,
  },
  {
    id: '019396aa-0000-7000-8000-000000000002',
    code: 'guide',
    name: { en: 'Guide', ar: 'مرشد' },
    system: false,
    canExport: false,
    canSeeContacts: false,
    levels: {},
    staffCount: 4,
  },
];

const member = (over: Partial<StaffMember>): StaffMember => ({
  id: '019396aa-0000-7000-8000-00000000bbbb',
  name: 'Mariam Adel',
  email: 'mariam@tourpass.test',
  status: 'active',
  roleCode: 'guide',
  roleName: { en: 'Guide', ar: 'مرشد' },
  levels: {},
  twoFactorOn: true,
  lastLoginAt: '2026-12-28T09:12:00.000Z',
  createdAt: '2026-11-02T08:00:00.000Z',
  ...over,
});

const render = (language: Language, staff: StaffMember[]): string => {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <TeamTable
      staff={staff}
      roles={roles}
      me={ME}
      busyId={null}
      onRole={() => undefined}
      onUnlock={() => undefined}
      onDisable={() => undefined}
    />,
  );
};

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-72: the staff list', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('lists somebody who has left rather than hiding them', () => {
      const html = render(language, [member({ status: 'disabled' })]);

      expect(html).toContain('Mariam Adel');
      expect(html).toContain(copy.staff.statuses.disabled);
      // Nothing can be done to them, so nothing is offered.
      expect(html).not.toContain(copy.staff.disable);
      expect(html).not.toContain(copy.staff.unlock);
    });

    it('offers the lock to be cleared only on a locked account', () => {
      expect(render(language, [member({ status: 'locked' })])).toContain(copy.staff.unlock);
      expect(render(language, [member({ status: 'active' })])).not.toContain(copy.staff.unlock);
    });

    it('does not offer to take you off the team yourself', () => {
      const html = render(language, [member({ id: ME })]);

      expect(html).not.toContain(copy.staff.disable);
    });

    it('offers it on a colleague', () => {
      expect(render(language, [member({})])).toContain(copy.staff.disable);
    });

    it('says when nobody has signed in yet rather than printing nothing', () => {
      const html = render(language, [member({ lastLoginAt: null })]);

      expect(html).toContain(copy.staff.never);
    });

    it('renders an address left to right inside the page', () => {
      expect(render(language, [member({})])).toContain('dir="ltr"');
    });

    it('labels the role control on every row, and leaks no translation key', () => {
      const html = render(language, [member({})]);

      expect(html).toContain('for="role-019396aa-0000-7000-8000-00000000bbbb"');
      expect(html).toContain('id="role-019396aa-0000-7000-8000-00000000bbbb"');
      expect(html).not.toMatch(/staff\.[a-zA-Z]/u);
    });

    it('says so when there is nobody at all', () => {
      expect(render(language, [])).toContain(copy.staff.none);
    });
  });
});

import type { Staff } from '@tourpass/api-client/admin/models';
import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';
import { SESSION_ROUTE_ID } from '@/platform/routing/require-session';

import type { TeamData } from '../api';
import { ROLES_PATH, TEAM_PATH } from '../paths';
import { TeamPage } from './team-page';

/**
 * `UC-S20`: the page, as the router actually assembles it.
 *
 * The table and the form are tested next door as components; what this adds is the wiring the
 * two of them hang off — the session from the guard's loader and the team from the route's own.
 * `TP-49` found that a page can be perfectly correct and still be handed its data by a route
 * that was never wired, so the route is real here and only the fetch is not.
 */

const me: Staff = {
  id: '019396aa-0000-7000-8000-00000000aaaa',
  name: 'Omar Hassan',
  email: 'omar@tourpass.test',
  roleCode: 'owner',
  roleName: { en: 'Owner', ar: 'المالك' },
  levels: { team: 3 },
  twoFactorOn: true,
  lastLoginAt: null,
};

const team: TeamData = {
  staff: [
    {
      id: '019396aa-0000-7000-8000-00000000bbbb',
      name: 'Mariam Adel',
      email: 'mariam@tourpass.test',
      status: 'invited',
      roleCode: 'guide',
      roleName: { en: 'Guide', ar: 'مرشد' },
      levels: {},
      twoFactorOn: false,
      lastLoginAt: null,
      createdAt: '2026-12-29T08:00:00.000Z',
    },
  ],
  roles: [
    {
      id: '019396aa-0000-7000-8000-000000000002',
      code: 'guide',
      name: { en: 'Guide', ar: 'مرشد' },
      system: false,
      canExport: false,
      canSeeContacts: false,
      levels: {},
      staffCount: 1,
    },
  ],
  sections: [],
};

async function render(language: Language): Promise<string> {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [
      {
        path: '/',
        id: SESSION_ROUTE_ID,
        loader: () => me,
        children: [{ id: 'team', path: TEAM_PATH.slice(1), Component: TeamPage, loader: () => team }],
      },
    ],
    {
      initialEntries: [TEAM_PATH],
      // The loaders are not run: the route is handed its data the way the browser hands it over
      // after a server render, which is what keeps this a test of the page and not of `fetch`.
      hydrationData: { loaderData: { [SESSION_ROUTE_ID]: me, team } },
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

describe('TP-72: the team page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('draws the team it was given, with the invited colleague in it', async () => {
      const html = await render(language);

      // `&` arrives as `&amp;` in static markup, which is a property of the format and not of
      // the copy — the same escape the role grid's spec pins.
      expect(html).toContain(copy.staff.title.replace('&', '&amp;'));
      expect(html).toContain('Mariam Adel');
      expect(html).toContain(copy.staff.statuses.invited);
    });

    it('links to the roles, which is the other half of the criterion', async () => {
      const html = await render(language);

      expect(html).toContain(`href="${ROLES_PATH}"`);
      expect(html).toContain(copy.staff.toRoles);
    });

    it('offers the invitation form with a label on every control', async () => {
      const html = await render(language);

      expect(html).toContain(copy.staff.invite.title);

      const labels = [...html.matchAll(/<label[^>]*for="([^"]+)"/gu)].map((match) => match[1]);
      const inputs = [...html.matchAll(/<input[^>]*id="([^"]+)"/gu)].map((match) => match[1]);
      for (const input of inputs) expect(labels).toContain(input);
    });

    it('leaks no translation key', async () => {
      expect(await render(language)).not.toMatch(/(staff|roles|errors)\.[a-zA-Z]/u);
    });
  });
});

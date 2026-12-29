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

import { OverviewPage } from '../../features/overview';
import { AdminShell } from './admin-shell';
import { MENU_ORDER } from './admin-menu';

/**
 * `TP-54`, criterion 3: *"the menu shows only the sections their role allows"* — rendered.
 *
 * `menuFor` is tested as a function next door; this is the half that cannot be: that the frame
 * really draws what it was given, that a hidden section appears nowhere in the markup, and that
 * the page reads in both languages with no translation key leaking into it.
 *
 * The session is handed in through a memory router's loader, which is where the real one comes
 * from — `useSession()` reads the guard's loader data, so a test that stubbed the hook would be
 * testing a different wiring from the one that ships.
 */

const staff = (levels: Staff['levels']): Staff => ({
  id: '019396aa-0000-7000-8000-000000000001',
  name: 'Omar Hassan',
  email: 'omar@tourpass.test',
  roleCode: 'manager',
  roleName: { en: 'Manager', ar: 'مدير' },
  levels,
  twoFactorOn: true,
  lastLoginAt: null,
});

async function render(language: Language, session: Staff): Promise<string> {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [
      {
        path: '/',
        id: SESSION_ROUTE_ID,
        loader: () => session,
        Component: AdminShell,
        children: [{ index: true, Component: OverviewPage }],
      },
    ],
    { initialEntries: ['/'] },
  );

  // The loader has to have run before anything is drawn — which is the whole point of the guard.
  await new Promise((resolve) => {
    const stop = router.subscribe((state) => {
      if (state.initialized) {
        stop();
        resolve(null);
      }
    });
    if (router.state.initialized) {
      stop();
      resolve(null);
    }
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

describe('TP-54: the back office frame', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('draws a link for each section the role reaches, and nothing for the rest', async () => {
      const html = await render(language, staff({ bookings: 2, programmes: 1 }));

      expect(html).toContain('href="/bookings"');
      expect(html).toContain('href="/programmes"');
      expect(html).toContain(copy.sections.bookings);
      expect(html).toContain(copy.sections.programmes);

      // The criterion, from the other side: a section this role cannot reach is absent from the
      // markup altogether, not disabled and not greyed out.
      expect(html).not.toContain('href="/settings"');
      expect(html).not.toContain('href="/payments"');
      expect(html).not.toContain(copy.sections.settings);
    });

    it('draws all sixteen for a role that reaches everything, in the prototype’s order', async () => {
      const everything = Object.fromEntries(MENU_ORDER.map((section) => [section, 1 as const]));
      const html = await render(language, staff(everything));

      const drawn = [...html.matchAll(/href="\/([a-z]*)"/g)].map(([, path]) => path);

      expect(drawn).toEqual(MENU_ORDER.map((section) => (section === 'overview' ? '' : section)));
    });

    it('names the person and their role, from the role’s own translated name', async () => {
      const html = await render(language, staff({ overview: 1 }));

      expect(html).toContain('Omar Hassan');
      // Not `t('roles.manager')`: the name is data, so a role created in `TP-72` arrives with its
      // own words in both languages and needs no key written here.
      expect(html).toContain(language === 'en' ? 'Manager' : 'مدير');
    });

    it('offers the way out and the language switch', async () => {
      const html = await render(language, staff({ overview: 1 }));

      expect(html).toContain(copy.admin.signOut);
      expect(html).toContain(copy.language.en);
      expect(html).toContain(copy.language.ar);
    });

    it('labels the menu, so it is reachable by a screen reader', async () => {
      const html = await render(language, staff({ overview: 1 }));

      expect(html).toContain(`aria-label="${copy.admin.menu}"`);
      expect(html).toContain('<nav');
    });

    it('leaks no translation key into the page', async () => {
      const html = await render(language, staff({ bookings: 2, settings: 3 }));

      expect(html).not.toMatch(/\b(admin|sections|overview)\.[a-zA-Z]+/);
    });

    it('counts the sections this role opens, in this language’s digits', async () => {
      const html = await render(language, staff({ bookings: 2, programmes: 1 }));

      // An Arabic page that says "2 of 16" in Latin digits beside Arabic-Indic dates is the
      // defect `TP-103` found in an email and `TP-52` on a page.
      expect(html).toContain(language === 'en' ? '2 of 16' : '٢');
      if (language === 'ar') expect(html).toContain('١٦');
    });
  });
});

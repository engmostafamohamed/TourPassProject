import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';
import { SESSION_ROUTE_ID } from '@/platform/routing/require-session';

import type { AuditLogView } from '../api';
import { SETTINGS_PATH } from '@/portals/admin/core/layout';

import { AUDIT_PATH } from '../paths';
import { AuditPage } from './audit-page';

/**
 * `UC-S23`: the activity log, as the router actually assembles it.
 *
 * Both acceptance criteria are read off the rendered markup rather than described: criterion 1
 * is a control for each of the four filters, and criterion 2 is who, when, the address and the
 * before/after with the masked value marked. `TP-49` found that a page can be perfectly correct
 * and still be handed its data by a route that was never wired, so the route is real here and
 * only the fetch is not.
 */

const NADIA = '019396aa-0000-7000-8000-00000000bbbb';

const view: AuditLogView = {
  filters: {},
  staff: [{ id: NADIA, name: 'Nadia Farouk' }],
  page: {
    rows: [
      {
        id: '019396aa-0000-7000-8000-000000000001',
        actorType: 'staff',
        actorId: NADIA,
        actorName: 'Nadia Farouk',
        action: 'staff.invite',
        entity: 'staff',
        entityId: '019396aa-0000-7000-8000-00000000cccc',
        before: null,
        after: { email: 'mariam@tourpass.test', passwordHash: '[redacted]' },
        ip: '41.33.12.9',
        createdAt: '2026-12-29T08:30:00.000Z',
      },
      {
        id: '019396aa-0000-7000-8000-000000000002',
        actorType: 'system',
        actorId: null,
        actorName: null,
        action: 'booking.cancel',
        entity: 'booking',
        entityId: null,
        before: { status: 'held' },
        after: { status: 'cancelled' },
        ip: null,
        createdAt: '2026-12-29T03:00:00.000Z',
      },
    ],
    nextCursor: 'MjAyNi0xMi0yOQ',
  },
};

async function render(language: Language, data: AuditLogView = view): Promise<string> {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [
      {
        path: '/',
        id: SESSION_ROUTE_ID,
        loader: () => ({}),
        children: [{ id: 'audit', path: AUDIT_PATH.slice(1), Component: AuditPage, loader: () => data }],
      },
    ],
    {
      initialEntries: [AUDIT_PATH],
      hydrationData: { loaderData: { [SESSION_ROUTE_ID]: {}, audit: data } },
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

describe('TP-75: the activity log', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('offers a control for each of the four filters, each with a label', async () => {
      const html = await render(language);

      for (const id of ['audit-actor', 'audit-action', 'audit-entity', 'audit-from', 'audit-to']) {
        expect(html).toContain(`id="${id}"`);
        expect(html).toContain(`for="${id}"`);
      }

      // The staff filter is a real choice, not a box to type a uuid into.
      expect(html).toContain(`value="${NADIA}"`);
      expect(html).toContain('Nadia Farouk');
      expect(html).toContain(copy.audit.filters.apply);
    });

    it('submits the filters to the address, so a view can be kept and sent', async () => {
      const html = await render(language);

      // `method="get"` is what puts the filters in the query string: no state, a working back
      // button, and a link a colleague can open.
      expect(html).toContain('method="get"');
      for (const name of ['actorId', 'action', 'entity', 'fromDay', 'toDay']) {
        expect(html).toContain(`name="${name}"`);
      }
    });

    it('says who, when and from which address — criterion 2', async () => {
      const html = await render(language);

      expect(html).toContain('Nadia Farouk');
      expect(html).toContain('staff.invite');
      expect(html).toContain('41.33.12.9');
      // A job has no name and no address, and both say so rather than rendering blank.
      expect(html).toContain(copy.audit.actor.system);
      expect(html).toContain(copy.audit.detail.noIp);
    });

    it('shows what changed and marks a masked value rather than printing it', async () => {
      const html = await render(language);

      expect(html).toContain('mariam@tourpass.test');
      expect(html).toContain('cancelled');
      // The row carries `[redacted]`; the screen says "hidden" in the reader's own language, and
      // the marker itself is never printed as if it were the value.
      expect(html).toContain(copy.audit.detail.masked);
      expect(html).not.toContain('[redacted]');
    });

    it('carries every filter into the next page, and the cursor with it', async () => {
      const html = await render(language, { ...view, filters: { action: 'staff.invite' } });

      expect(html).toContain('action=staff.invite');
      expect(html).toContain(`cursor=${view.page.nextCursor!}`);
      expect(html).toContain(copy.audit.more);
    });

    it('offers nothing further when the log has no more pages', async () => {
      const html = await render(language, { ...view, page: { ...view.page, nextCursor: null } });

      expect(html).not.toContain(copy.audit.more);
    });

    it('says plainly when nothing matches', async () => {
      const html = await render(language, { ...view, page: { rows: [], nextCursor: null } });

      expect(html).toContain(copy.audit.none);
    });

    it('links back to the settings hub it is a panel of', async () => {
      const html = await render(language);

      expect(html).toContain(`href="${SETTINGS_PATH}"`);
    });

    it('leaks no translation key', async () => {
      const html = await render(language);

      expect(html).not.toMatch(/audit\.[a-z]/iu);
    });
  });

  it('writes every figure in Arabic digits, and an address in Latin either way', async () => {
    const html = await render('ar');

    // The date goes through `formatCairoMoment`, so the day and the hour are Arabic-Indic.
    expect(html).toMatch(/[\u0660-\u0669]/u);
    // An address inside an RTL paragraph reads backwards without this, which is the defect
    // `TP-39` found on the traveller form.
    expect(html).toContain('dir="ltr"');
  });
});

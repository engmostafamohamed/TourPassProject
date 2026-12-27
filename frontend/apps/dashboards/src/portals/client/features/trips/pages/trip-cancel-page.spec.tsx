import type { CancellationPreview } from '@tourpass/api-client/client/models';
import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { TRIP_CANCEL_PATH, tripCancelPath } from '../paths';

import { TripCancelPage } from './trip-cancel-page';

/**
 * `UC-B13` — cancelling a trip (`TP-52`, test `TP-323`).
 *
 * Rendered, not asserted about. What is checked is what the person actually receives: the refund
 * the server decided, the sentence saying why, the confirm button only when cancelling is
 * offered, and **no translation key printed anywhere** in either language.
 *
 * The loader is not run: `hydrationData` hands the route its data the way the browser does after
 * a server render, so the page renders synchronously from a preview this file states exactly.
 */

const PREVIEW: CancellationPreview = {
  ref: 'TP-LUXA-5231',
  status: 'confirmed',
  programmeTitle: { en: 'Luxor and Aswan in five days', ar: 'الأقصر وأسوان في خمسة أيام' },
  startDate: '2027-01-02',
  currency: 'USD',
  totalMinor: 138_000,
  paidMinor: 27_600,
  refundMinor: 27_600,
  pctBack: 100,
  reason: 'free_window',
  tier: null,
  problem: null,
  freeCancellationHours: 24,
};

function render(language: Language, preview: CancellationPreview | null = PREVIEW): string {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [{ id: 'cancel', path: TRIP_CANCEL_PATH, Component: TripCancelPage, loader: () => preview }],
    {
      initialEntries: [tripCancelPath(preview?.ref ?? 'TP-NONE-0000')],
      hydrationData: { loaderData: { cancel: preview } },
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

describe('TP-52: the cancellation page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('criterion 1: shows the refund before anything is confirmed', () => {
      const html = render(language);

      expect(html).toContain(copy.cancel.refundLabel);
      // $276, which is what the server said comes back. Nothing here works out a percentage.
      expect(html).toContain(language === 'en' ? '$276' : '٢٧٦');
      // And the button is in the same render, never a moment later.
      expect(html).toContain(copy.cancel.confirm);
    });

    it('criterion 1: says which trip, and when it leaves', () => {
      const html = render(language);

      expect(html).toContain(PREVIEW.programmeTitle[language]);
      expect(html).toContain(language === 'en' ? 'January' : 'يناير');
    });

    it('criterion 3: says why the refund came to what it did', () => {
      // Always, not only when it is nothing: somebody getting everything back is being told the
      // free window exists and that they are inside it.
      const html = render(language);

      expect(html).toContain(language === 'en' ? 'free-cancellation window' : 'الإلغاء المجاني');
      expect(html).toContain(language === 'en' ? '24' : '٢٤');
    });

    it('criterion 3: names the tier when a tier decided it', () => {
      const html = render(language, {
        ...PREVIEW,
        reason: 'tier',
        pctBack: 50,
        refundMinor: 27_600,
        tier: { days: 30, pct: 50 },
        freeCancellationHours: 0,
      });

      expect(html).toContain(language === 'en' ? '30 days' : '٣٠');
      expect(html).toContain(language === 'en' ? '50%' : '٥٠');
    });

    it('criterion 3: says why nothing is coming back', () => {
      const html = render(language, { ...PREVIEW, refundMinor: 0, pctBack: 0, reason: 'window_closed' });

      expect(html).toContain(language === 'en' ? '$0' : '٠');
      expect(html).toContain(
        language === 'en' ? 'free-cancellation window has closed' : 'انتهت مدة الإلغاء المجاني',
      );
      // Still offers to cancel: a refund and a seat are different questions, and somebody may
      // want the date freed even with nothing coming back.
      expect(html).toContain(copy.cancel.confirm);
    });

    it('criterion 4: a trip that has started offers no way to cancel it', () => {
      const html = render(language, { ...PREVIEW, problem: 'trip_started', refundMinor: 0, pctBack: 0 });

      expect(html).toContain(copy.cancel.problem.tripStarted);
      // No button, and no figures either — there is nothing to decide.
      expect(html).not.toContain(copy.cancel.confirm);
      expect(html).not.toContain(copy.cancel.refundLabel);
    });

    it('says what cancelling costs before asking, and offers the way out', () => {
      const html = render(language);

      expect(html).toContain(copy.cancel.warning);
      expect(html).toContain(copy.cancel.keepTrip);
      expect(html).toContain(`href="/trips/${PREVIEW.ref}"`);
    });

    it('says nothing about a trip this account does not have', () => {
      const html = render(language, null);

      expect(html).toContain(copy.trip.missingTitle);
      expect(html).not.toContain(copy.cancel.confirm);
    });

    it('prints no translation key anywhere', () => {
      for (const preview of [
        PREVIEW,
        { ...PREVIEW, reason: 'tier' as const, tier: { days: 30, pct: 50 } },
        { ...PREVIEW, reason: 'nothing_paid' as const, refundMinor: 0, paidMinor: 0 },
        { ...PREVIEW, reason: 'window_closed' as const, refundMinor: 0 },
        { ...PREVIEW, problem: 'already_cancelled' as const },
        { ...PREVIEW, problem: 'trip_started' as const },
        null,
      ]) {
        const html = render(language, preview);

        expect(html).not.toContain('cancel.');
        expect(html).not.toContain('trip.');
        expect(html).not.toContain('{{');
      }
    });
  });
});

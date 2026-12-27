import type { Trip } from '@tourpass/api-client/client/models';
import { formatMoney, type Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { TRIP_PATH, tripPath } from '../paths';

import { TripPage } from './trip-page';

/**
 * `TP-49`. The page the confirmation email opens.
 *
 * Rendered, not asserted about — `CLAUDE.md` records three times over that a frontend rename, a
 * wrong class or a missing translation key type-checks and passes every other test. What is
 * checked here is what the person actually receives: the figures the server sent, in the right
 * language, with nothing printed as a translation key and **no margin anywhere on the page**.
 *
 * The loader is not run: `hydrationData` hands the route its data the way the browser does after
 * a server render, so the page renders synchronously from a trip this file can state exactly.
 */

const TRIP: Trip = {
  ref: 'TP-LUXA-5231',
  status: 'confirmed',
  paymentStatus: 'deposit_paid',
  programmeSlug: 'luxaswan5',
  programmeTitle: { en: 'Luxor and Aswan in five days', ar: 'الأقصر وأسوان في خمسة أيام' },
  startDate: '2026-12-26',
  endDate: '2026-12-30',
  adults: 2,
  children: 0,
  infants: 0,
  singleRooms: 1,
  travellers: [
    { fullName: 'Nadia Farouk', ageGroup: 'adult' },
    { fullName: 'Omar Farouk', ageGroup: 'adult' },
  ],
  addons: [
    {
      code: 'balloon',
      name: { en: 'Balloon ride', ar: 'رحلة بالون' },
      qty: 2,
      totalMinor: 24_000,
      onDate: null,
    },
    {
      code: 'guide',
      name: { en: 'Private guide', ar: 'مرشد خاص' },
      qty: 1,
      totalMinor: 27_500,
      onDate: '2026-12-28',
    },
  ],
  currency: 'USD',
  totalMinor: 189_500,
  paidMinor: 37_900,
  outstandingMinor: 151_600,
  balanceDueOn: '2026-12-12',
  canCancel: true,
};

function render(language: Language, trip: Trip | null = TRIP, search = ''): string {
  void i18next.changeLanguage(language);

  const router = createMemoryRouter(
    [{ id: 'trip', path: TRIP_PATH, Component: TripPage, loader: () => trip }],
    {
      initialEntries: [`${tripPath(trip?.ref ?? 'TP-NONE-0000')}${search}`],
      hydrationData: { loaderData: { trip } },
    },
  );

  return renderToStaticMarkup(<RouterProvider router={router} />);
}

/** The same trip with nothing left to pay. */
const settled: Trip = { ...TRIP, paymentStatus: 'paid', paidMinor: TRIP.totalMinor, outstandingMinor: 0 };

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-49: the trip page', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('shows the reference, the trip and where it stands', () => {
      const html = render(language);

      expect(html).toContain(TRIP.ref);
      expect(html).toContain(TRIP.programmeTitle[language]);
      expect(html).toContain(copy.trip.status.confirmed);
    });

    it('names everyone travelling, in the order they were entered', () => {
      const html = render(language);

      expect(html.indexOf('Nadia Farouk')).toBeGreaterThan(-1);
      expect(html.indexOf('Omar Farouk')).toBeGreaterThan(html.indexOf('Nadia Farouk'));
      expect(html).toContain(copy.trip.ageGroup.adult);
      expect(html).toContain(copy.trip.singleRoomsOne);
    });

    it('lists the extras with what each came to', () => {
      const html = render(language);

      expect(html).toContain(TRIP.addons[0]?.name[language]);
      expect(html).toContain(TRIP.addons[1]?.name[language]);
      // $240 and $275, the figures the server sent — nothing on this page multiplies a price.
      expect(html).toContain(language === 'en' ? '$240' : '٢٤٠');
      expect(html).toContain(language === 'en' ? '$275' : '٢٧٥');
    });

    it('shows the three figures and the day the rest falls due', () => {
      const html = render(language);

      expect(html).toContain(copy.trip.total);
      expect(html).toContain(copy.trip.paid);
      expect(html).toContain(copy.trip.owed);
      // $1,895 agreed, $379 paid, $1,516 owed. The last is the server's own `outstandingMinor`;
      // a page that subtracted for itself would be the frontend deciding money.
      expect(html).toContain(language === 'en' ? '$1,895' : '١٬٨٩٥');
      expect(html).toContain(language === 'en' ? '$379' : '٣٧٩');
      expect(html).toContain(language === 'en' ? '$1,516' : '١٬٥١٦');
      expect(html).toContain(language === 'en' ? 'December' : 'ديسمبر');
    });

    it('never shows what anything costs TourPass', () => {
      // `cost_minor` is on every `booking_addons` row and is absent from the contract, so there is
      // nothing on this page to leak. Asserted from the screen's end as well as the API's, because
      // the day somebody adds it to the response this is where it would appear.
      expect(render(language).toLowerCase()).not.toContain('cost');
    });

    it('prints no translation key', () => {
      // The fault `TP-39` found live: `t(`trip.status.${status}`)` renders the key path itself
      // when a member of the family is missing, with every other check green.
      expect(render(language)).not.toMatch(/trip\.[a-zA-Z]/);
    });

    it('says so plainly when this account has no such trip', () => {
      const html = render(language, null);

      expect(html).toContain(copy.trip.missingTitle);
      expect(html).toContain(copy.trip.back);
      // Nothing about whether the reference exists: the page cannot say, and must not guess.
      expect(html).not.toContain(TRIP.ref);
    });
  });

  it('says nothing is owed instead of a due date once it is paid', () => {
    const html = render('en', settled);

    expect(html).toContain(en.trip.settled);
    expect(html).not.toContain(en.trip.dueOn.replace('{{day}}', ''));
  });
});

describe('TP-50: paying the balance from the trip', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('TP-50 offers the balance while something is owed', () => {
      const html = render(language);

      expect(html).toContain('<button');
      expect(html).toContain(formatMoney(TRIP.outstandingMinor, TRIP.currency, language));
    });

    it('TP-50 criterion 3: offers nothing once the trip is paid', () => {
      const html = render(language, settled);

      // The whole of criterion 3 on this side. Asserted on the page and not only on the
      // component, because the page is what decides to draw it at all.
      expect(html).not.toContain('<button');
      expect(html).toContain(copy.trip.settled);
    });

    it('TP-50 says it is confirming when the provider sends the customer back', () => {
      const html = render(language, TRIP, '?paying=1');

      expect(html).toContain(copy.pay.confirmingTitle);
      expect(html).toContain('role="status"');
    });

    it('TP-50 says nothing of the kind without that hint', () => {
      expect(render(language)).not.toContain(copy.pay.confirmingTitle);
    });

    it('TP-50 drops the notice once the webhook has landed', () => {
      // The redirect usually beats the callback, so `?paying=1` is the ordinary case — but not
      // always. A trip that already reads as paid must not also say we are still confirming it:
      // the figures are the truth and the hint is only a hint.
      const html = render(language, settled, '?paying=1');

      expect(html).not.toContain(copy.pay.confirmingTitle);
      expect(html).toContain(copy.trip.settled);
    });

    it('TP-50 prints no translation key', () => {
      expect(render(language, TRIP, '?paying=1')).not.toMatch(/pay\.[a-zA-Z]/);
    });
  });
});

describe('the way to cancel it', () => {
  it('TP-52 offers cancelling when the server says it may be cancelled', () => {
    const html = render('en');

    expect(html).toContain('Cancel this trip');
    expect(html).toContain(`href="/trips/${TRIP.ref}/cancel"`);
  });

  it('TP-52 offers nothing at all when the server says it may not', () => {
    // Criterion 4. **The server decides** — a trip that has started, or one already cancelled,
    // comes back with `canCancel: false`, and this page never compares its own dates.
    const html = render('en', { ...TRIP, canCancel: false });

    expect(html).not.toContain('Cancel this trip');
    expect(html).not.toContain('/cancel"');
  });

  it('TP-52 offers it in Arabic too', () => {
    expect(render('ar')).toContain('إلغاء هذه الرحلة');
  });
});

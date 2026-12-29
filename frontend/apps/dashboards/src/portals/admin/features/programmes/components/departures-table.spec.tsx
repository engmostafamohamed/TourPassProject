import { formatDay, type Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { DEPARTURES, PROGRAMME } from '../fixtures';
import { DeparturesTable } from './departures-table';

/**
 * Every date, and the one row being edited (`UC-S04` criteria 2–4, `TP-57`).
 *
 * **Every status is on the screen**, which is the whole difference from the public list: the one
 * person who must see a closed date is the one who closed it. And `seatsLeft` is printed as the
 * server sent it — the fixture has a departure where two seats are under a live waitlist offer, so
 * a table that computed `seats − seatsSold` would print 2 where the truth is 0.
 */

function render(language: Language = 'en'): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <DeparturesTable
      programme={PROGRAMME}
      dates={DEPARTURES}
      onChanged={() => undefined}
      onConflict={() => undefined}
    />,
  );
}

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-57: the departures table', () => {
  it('TP-57 shows a closed departure, which the public list never does', () => {
    const html = render();

    // The date is printed in the reader's own language, not as the ISO string the API sends:
    // `formatDay` is the one reader of a trip date on this side, and printing the raw column
    // would put Latin digits beside the Arabic-Indic counts in the same row.
    expect(html).toContain(formatDay('2027-01-16', 'en'));
    expect(html).toContain(en.programmes.dates.statuses.closed);
  });

  it('TP-57 prints the free seats the server sent, not its own arithmetic', () => {
    const html = render();
    const guaranteed = DEPARTURES.departures[1];

    // 16 seats, 14 sold and 0 free, because two sit under a live offer. A table doing the
    // subtraction itself would print 2.
    expect(guaranteed?.seatsLeft).toBe(0);
    expect(html).toContain('<td>14</td>');
    expect(html).not.toContain('<td>2</td>');
  });

  it('TP-57 says how many are waiting on each row, so nobody opens an empty list', () => {
    const html = render();

    expect(html).toContain(en.programmes.dates.waiting.replace('{{count}}', '3'));
    expect(html).toContain(en.programmes.dates.waiting.replace('{{count}}', '0'));
  });

  it('TP-57 names the guide a date already has, and says so when it has none', () => {
    const html = render();

    expect(html).toContain('Hani Shawqi');
    expect(html).toContain(en.programmes.dates.noGuide);
  });

  it('TP-57 opens no row until one is asked for', () => {
    const html = render();

    expect(html).not.toContain('id="departure-seats"');
    expect(html).not.toContain(en.programmes.dates.saveDeparture);
  });

  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    it(`TP-57 leaks no translation key in ${language}`, () => {
      const html = render(language);

      expect(html).not.toContain('programmes.dates');
      expect(html).not.toContain('errors.');
    });
  });

  it('TP-57 writes no Latin digit in the Arabic copy outside the dates themselves', () => {
    const html = render('ar');
    const cells = [...html.matchAll(/<td[^>]*>([^<]*)<\/td>/gu)].map((match) => match[1] ?? '');
    const counts = cells.filter((cell) => /^[\d٠-٩]+$/u.test(cell.trim()));

    expect(counts.length).toBeGreaterThan(0);
    for (const cell of counts) expect(cell).not.toMatch(/[0-9]/u);
  });
});

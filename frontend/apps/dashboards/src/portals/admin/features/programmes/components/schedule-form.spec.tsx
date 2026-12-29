import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { DEPARTURES, PROGRAMME, SCHEDULE } from '../fixtures';
import { ScheduleForm } from './schedule-form';

/**
 * When a programme departs (`UC-S04` criterion 1, `TP-57`).
 *
 * The two things worth asserting are the two a careless version loses. **Nothing is hidden on the
 * strength of the mode**: the fixture is `weekly`, and every field for every other mode has to be
 * on the screen, because a form that showed only the current mode's fields would be deciding what
 * the server decides and would clear a planner's weekdays when they looked at `daily`. And **the
 * blackout note** is the only place anybody is told that a date already generated inside one keeps
 * its row.
 */

function render(language: Language = 'en'): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <ScheduleForm
      programme={PROGRAMME}
      dates={DEPARTURES}
      onSaved={() => undefined}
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

describe('TP-57: the schedule form', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it(`TP-57 offers all four modes in ${language}`, () => {
      const html = render(language);

      for (const mode of ['dates', 'weekly', 'daily', 'request'] as const) {
        expect(html).toContain(copy.programmes.dates.modes[mode]);
      }
    });

    it(`TP-57 says a blacked-out date keeps its row, in ${language}`, () => {
      expect(render(language)).toContain(copy.programmes.dates.blackoutsNote);
    });

    it(`TP-57 leaks no translation key in ${language}`, () => {
      const html = render(language);

      expect(html).not.toContain('programmes.dates');
      expect(html).not.toContain('errors.');
    });
  });

  it('TP-57 shows every field, whatever the mode, so switching mode loses nothing', () => {
    const html = render();

    for (const id of [
      'schedule-mode',
      'schedule-weekday-0',
      'schedule-weekday-6',
      'schedule-seats',
      'schedule-cutoff',
      'schedule-horizon',
      'schedule-min-pax',
      'schedule-max-pax',
      'schedule-runs-from',
      'schedule-runs-until',
      'schedule-paused',
    ]) {
      expect(html).toContain(`id="${id}"`);
    }
  });

  it('TP-57 labels every control it draws', () => {
    const html = render();
    const inputs = [...html.matchAll(/<(?:input|select)[^>]*\bid="([^"]+)"/gu)].map((match) => match[1]);
    const labels = [...html.matchAll(/<label[^>]*\bfor="([^"]+)"/gu)].map((match) => match[1]);

    expect(inputs.length).toBeGreaterThan(0);
    expect([...inputs].sort()).toEqual([...labels].sort());
  });

  /**
   * One row per blackout the programme has, and **not** its values.
   *
   * `react-hook-form` writes a default into an uncontrolled input from its ref callback, which
   * happens in a browser — so a prefilled value is never in static markup (`TP-425` recorded the
   * same thing about the reset form's email). What server rendering can say is that the row is
   * drawn at all, which is what a fresh `useFieldArray` would get wrong.
   */
  it('TP-57 draws a row for every blackout the programme already has', () => {
    const html = render();

    expect(SCHEDULE.blackouts).toHaveLength(1);
    expect(html).toContain('name="schedule.blackouts.0.fromDate"');
    expect(html).toContain('name="schedule.blackouts.0.toDate"');
    expect(html).toContain('name="schedule.blackouts.0.reason"');
    expect(html).not.toContain('schedule.blackouts.1.');
  });

  /** `TP-52`'s lesson: a number inside Arabic prose arrives through `formatNumber`. */
  it('TP-57 writes no Latin digit in the Arabic copy', () => {
    const html = render('ar');
    const prose = html.replace(/<[^>]*>/gu, ' ');

    expect(prose).not.toMatch(/\d/u);
  });
});

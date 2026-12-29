import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { PROGRAMME } from '../fixtures';
import { ItineraryForm } from './itinerary-form';

/**
 * The day-by-day plan (`UC-S03` criterion 1, `TP-56`).
 *
 * Two things are asserted that nothing else can see:
 *
 * - **every control has a label**, which `CLAUDE.md` asks for and which type-checks, lints and
 *   builds perfectly well when it is missing — a planner filling in nine boxes per day is the
 *   screen where that matters most;
 * - **the day's number comes from its position and is not a field**, so a form holding a "day
 *   number" input would be the defect, not the missing one.
 */

function render(language: Language = 'en'): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <ItineraryForm programme={PROGRAMME} onSaved={() => undefined} onConflict={() => undefined} />,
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

describe('TP-56: the itinerary form', () => {
  it('TP-56 gives every control a label', () => {
    const html = render();
    const controls = [...html.matchAll(/<(?:input|textarea|select)[^>]*\sid="([^"]+)"/gu)].map(
      (match) => match[1],
    );
    const labelled = [...html.matchAll(/<label[^>]*\sfor="([^"]+)"/gu)].map((match) => match[1]);

    expect(controls.length).toBeGreaterThan(0);
    expect([...controls].sort()).toEqual([...labelled].sort());
  });

  it('TP-56 numbers each day from its position and offers no day-number field', () => {
    const html = render();

    expect(html).toContain('Day 1');
    expect(html).toContain('Day 2');
    // The position is the number. A control for it would let two cards claim day 3.
    expect(html).not.toMatch(/name="days\.\d+\.dayNo"/u);
  });

  it('TP-56 cannot move the first day up or the last day down', () => {
    const html = render();
    // One at each end of a two-day plan: the first "move earlier" and the last "move later".
    expect(html.match(/disabled=""/gu)).toHaveLength(2);
  });

  it('TP-56 writes the English boxes left to right and the Arabic ones right to left', () => {
    const html = render('ar');

    expect(html).toMatch(/id="day-0-title-en"[^>]*dir="ltr"|dir="ltr"[^>]*id="day-0-title-en"/u);
    expect(html).toMatch(/id="day-0-title-ar"[^>]*dir="rtl"|dir="rtl"[^>]*id="day-0-title-ar"/u);
  });

  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    it(`TP-56 leaks no translation key in ${language}`, () => {
      const html = render(language);

      expect(html).not.toContain('programmes.itinerary');
      expect(html).not.toContain('programmes.form');
    });
  });
});

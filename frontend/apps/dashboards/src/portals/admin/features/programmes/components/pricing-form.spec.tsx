import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import type { ProgrammePricingSheet } from '../api';
import { PRICING, PROGRAMME } from '../fixtures';
import { PricingForm } from './pricing-form';

/**
 * What a programme charges (`UC-S05`, `TP-58`).
 *
 * Three things are asserted that a careless version gets wrong, and each of them is invisible to
 * the typechecker:
 *
 * 1. **Every payment-term field shows the company's figure as its placeholder**, because that is
 *    the only thing on the screen that tells an empty field from a zero (`D72`). A form that
 *    printed 20 as a *value* would turn the company default into an override the next person
 *    cannot undo.
 * 2. **The single-room group is absent on a day trip**, not disabled — a day trip has no night.
 * 3. **No Latin digit anywhere in the Arabic page**, which is how a number that skipped
 *    `formatNumber` shows itself (`TP-103`, `TP-39`).
 */

function render(language: Language = 'en', sheet: ProgrammePricingSheet = PRICING): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <PricingForm
      programme={PROGRAMME}
      sheet={sheet}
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

describe('TP-58: the pricing form', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it(`TP-58 shows every group in ${language}`, () => {
      const html = render(language);

      for (const title of [
        copy.programmes.price.childTitle,
        copy.programmes.price.singleTitle,
        copy.programmes.price.seasonsTitle,
        copy.programmes.price.tiersTitle,
        copy.programmes.price.vehicleTitle,
        copy.programmes.price.dealTitle,
        copy.programmes.price.termsTitle,
        copy.programmes.price.previewTitle,
      ]) {
        expect(html).toContain(title);
      }
    });

    it(`TP-58 names every control in ${language}`, () => {
      const html = render(language);
      const inputs = [...html.matchAll(/<(?:input|select)[^>]*\sid="([^"]+)"/gu)].map((m) => m[1]);
      const labels = [...html.matchAll(/<label[^>]*\sfor="([^"]+)"/gu)].map((m) => m[1]);

      // `CLAUDE.md` asks for a label on every control, and a missing one type-checks, lints,
      // builds and looks right to anybody who can see the field.
      expect(inputs.length).toBeGreaterThan(10);
      expect([...inputs].sort()).toEqual([...labels].sort());
    });

    it(`TP-58 prints no translation key in ${language}`, () => {
      expect(render(language)).not.toContain('programmes.price.');
    });
  });

  it('TP-58 shows the company figure as the placeholder of each payment term', () => {
    const html = render('en');

    // The fixture's terms are null on all three, so the company's 20, 14 and 3 are placeholders
    // and not values: a planner clearing the field has to be able to see what it falls back to.
    for (const [id, figure] of [
      ['price-deposit', '20'],
      ['price-balance-days', '14'],
      ['price-reminder-days', '3'],
    ] as const) {
      const tag = html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`, 'u'))?.[0];

      expect(tag).toBeDefined();
      expect(tag).toContain(`placeholder="${figure}"`);
    }

    expect(html).toContain('Empty follows the company: 20.');
  });

  it('TP-58 still shows the placeholder when the programme has its own figure', () => {
    // **A filled field cannot be asserted here and that is a property of the renderer, not a gap.**
    // `react-hook-form` writes `defaultValues` into an uncontrolled input from its ref callback,
    // which happens in a browser — static markup carries no `value` either way (`TP-425` recorded
    // the same thing about a prefilled address). What *is* assertable is that the placeholder and
    // the hint keep naming the company's figure, so a planner who clears the field can always see
    // what it falls back to. The resolution itself is `payment-terms.spec.ts`'s, where it is a
    // pure function and provable.
    const own: ProgrammePricingSheet = {
      ...PRICING,
      terms: { depositPct: 50, balanceDueDays: 30, reminderDays: 7 },
    };
    const html = render('en', own);

    expect(html.match(/<input[^>]*id="price-deposit"[^>]*>/u)?.[0]).toContain('placeholder="20"');
    expect(html).toContain('Empty follows the company: 20.');
  });

  it('TP-58 offers no single room on a day trip', () => {
    const dayTrip: ProgrammePricingSheet = { ...PRICING, programmeType: 'day' };
    const html = render('en', dayTrip);

    // Absent, not disabled: there is no night, so the question does not arise. The stored values
    // are kept, which is why the group comes back when the kind does.
    expect(html).not.toContain(en.programmes.price.singleTitle);
    expect(html).not.toContain('price-single-amount');
    expect(html).toContain(en.programmes.price.childTitle);
  });

  it('TP-58 says a rolling deal shows no countdown', () => {
    const rolling: ProgrammePricingSheet = { ...PRICING, deal: { ...PRICING.deal, rolling: true } };

    expect(render('en', rolling)).toContain(en.programmes.price.dealRollingHint);
  });

  it('TP-58 hides the fields of every rule that is switched off', () => {
    const nothing: ProgrammePricingSheet = {
      ...PRICING,
      pricing: {
        child: { on: false, ageFrom: 2, ageTo: 11, pct: 70 },
        single: { on: false, amountMinor: 0 },
        seasons: [],
        tiers: [],
        vehicle: { on: false, amountMinor: 0, capacity: 4 },
      },
      deal: { offPct: 0, endsAt: null, rolling: false, seatLimit: null, active: false },
    };
    const html = render('en', nothing);

    for (const field of [
      'price-child-pct',
      'price-single-amount',
      'price-vehicle-amount',
      'price-deal-off',
    ]) {
      expect(html).not.toContain(field);
    }

    // The switches are still there, which is how any of it is ever turned on.
    for (const toggle of ['price-child-on', 'price-vehicle-on', 'price-deal-active']) {
      expect(html).toContain(toggle);
    }
  });

  it('TP-58 shows nothing from the preview until it is asked for', () => {
    // The panel is a question, not a setting: it prices rules nobody has saved, so there is no
    // answer to show before somebody presses the button.
    const html = render('en');

    expect(html).toContain(en.programmes.price.showTheEffect);
    expect(html).not.toContain(en.programmes.price.previewTotal);
  });

  it('TP-58 writes no Latin digit into the Arabic page', () => {
    const html = render('ar');
    const text = html.replace(/<[^>]*>/gu, ' ').replace(/&[a-z]+;/gu, ' ');

    expect(text).not.toMatch(/[0-9]/u);
  });
});

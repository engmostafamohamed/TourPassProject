import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { WAITLIST } from '../fixtures';
import { WaitlistPanel } from './waitlist-panel';

/**
 * One departure's waitlist (`UC-S04` criterion 4, `TP-57`).
 *
 * Three rules are asserted here because all three are easy to "improve" away: there is **no
 * position number**, a `booked` entry has **no remove button**, and the address is `dir="ltr"`
 * inside an Arabic page.
 */

function render(waitlist: typeof WAITLIST | null = WAITLIST, language: Language = 'en'): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <WaitlistPanel waitlist={waitlist} onRemove={() => undefined} onClose={() => undefined} />,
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

describe('TP-57: the waitlist panel', () => {
  it('TP-57 lists everybody in the order they joined', () => {
    const html = render();
    const order = WAITLIST.entries.map((entry) => html.indexOf(entry.name));

    expect(order.every((at) => at > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  /**
   * `TP-78` offers a freed seat to whoever still fits and **skips** a party too large rather than
   * stopping at it, so a party of five is not second in line — they are not in that line at all.
   */
  it('TP-57 publishes no position in the queue', () => {
    const html = render();
    const headings = [...html.matchAll(/<th[^>]*>([^<]*)<\/th>/gu)].map((match) => match[1]);

    expect(headings).toEqual([
      en.programmes.dates.who,
      en.programmes.dates.party,
      en.programmes.dates.joined,
      en.programmes.dates.entryStatus,
      en.programmes.dates.actions,
    ]);
  });

  it('TP-57 offers no removal for a party that has booked', () => {
    const html = render();
    const removals = html.split(en.programmes.dates.removeEntry).length - 1;
    const removable = WAITLIST.entries.filter(
      (entry) => entry.status !== 'booked' && entry.status !== 'removed',
    );

    expect(removable).toHaveLength(2);
    expect(removals).toBe(2);
  });

  it('TP-57 says when a held offer lapses, and nothing where none is held', () => {
    const html = render();
    const held = WAITLIST.entries.filter((entry) => entry.offerExpiresAt !== null);

    expect(held).toHaveLength(1);
    expect(html.split(en.programmes.dates.heldUntil.split('{{at}}')[0] ?? '').length - 1).toBe(1);
  });

  it('TP-57 tells "not read yet" apart from "nobody is waiting"', () => {
    expect(render(null)).toContain(en.programmes.dates.loadingWaitlist);
    expect(render(null)).not.toContain(en.programmes.dates.noWaitlist);
    expect(render({ ...WAITLIST, entries: [] })).toContain(en.programmes.dates.noWaitlist);
  });

  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    it(`TP-57 runs the address left to right in ${language}`, () => {
      const html = render(WAITLIST, language);
      const first = WAITLIST.entries[0];

      // The address has to be inside the `dir="ltr"` span, not merely somewhere on the page:
      // `+20 100 123 4567` reads as `4567 123 100 20+` in an RTL paragraph (`TP-39`).
      expect(html).toMatch(
        new RegExp(`dir="ltr"[^>]*>[^<]*${(first?.email ?? '').replace('.', '\\.')}`, 'u'),
      );
    });

    it(`TP-57 leaks no translation key in ${language}`, () => {
      const html = render(WAITLIST, language);

      expect(html).not.toContain('programmes.dates');
    });
  });

  it('TP-57 writes the party size in Arabic digits on an Arabic page', () => {
    const html = render(WAITLIST, 'ar');
    const cells = [...html.matchAll(/<td[^>]*>([\d٠-٩]+)<\/td>/gu)].map((match) => match[1] ?? '');

    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) expect(cell).not.toMatch(/[0-9]/u);
  });
});

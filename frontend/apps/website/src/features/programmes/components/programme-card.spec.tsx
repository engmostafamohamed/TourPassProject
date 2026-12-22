import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { inLanguage, renderIn } from '@/test/intl';

import type { ProgrammeListItem } from '../api';
import { ProgrammeCard } from './programme-card';

/**
 * The card a visitor reads before anything else on the site.
 *
 * Everything asserted here is something `UC-W02`'s acceptance criteria name and nothing else
 * checks: the price arrives already formatted, an unreviewed programme says "New" rather than
 * nought stars, and the length reads as a sentence. All three are decided in this file and were
 * only ever seen by looking at a running page.
 */

/** A fully-populated programme; each test changes only the field it is about. */
function programme(changes: Partial<ProgrammeListItem> = {}): ProgrammeListItem {
  return {
    slug: 'cairo4',
    title: { en: 'Cairo in four days', ar: 'القاهرة في أربعة أيام' },
    blurb: null,
    type: 'package',
    typeName: { en: 'Package', ar: 'باقة' },
    cities: [
      { slug: 'cairo', name: { en: 'Cairo', ar: 'القاهرة' } },
      { slug: 'giza', name: { en: 'Giza', ar: 'الجيزة' } },
    ],
    days: 4,
    nights: 3,
    priceFromMinor: 19000,
    currency: 'USD',
    featured: false,
    rating: 4.6,
    reviewCount: 12,
    ...changes,
  };
}

async function render(changes: Partial<ProgrammeListItem> = {}, locale: Language = 'en'): Promise<string> {
  const language = inLanguage(locale);

  return renderIn(language, await ProgrammeCard({ programme: programme(changes) }));
}

describe('ProgrammeCard', () => {
  it('links to the programme it is about', async () => {
    expect(await render()).toContain('href="/programs/cairo4"');
  });

  it('names the programme and the cities it visits', async () => {
    const markup = await render();

    expect(markup).toContain('Cairo in four days');
    expect(markup).toContain('Cairo · Giza');
  });

  it('prices it in the currency the API sent, already formatted', async () => {
    const markup = await render();

    expect(markup).toContain('$190');
    // The minor units never reach the markup: `19000` on a page reads as the price.
    expect(markup).not.toContain('19000');
  });

  it('says "New" instead of nought stars when nobody has reviewed it', async () => {
    const markup = await render({ rating: null, reviewCount: 0 });

    expect(markup).toContain('New');
    expect(markup).not.toContain('0.0');
  });

  it('counts one review in the singular', async () => {
    expect(await render({ rating: 5, reviewCount: 1 })).toContain('(1 review)');
    expect(await render({ rating: 5, reviewCount: 2 })).toContain('(2 reviews)');
  });

  it('calls a one-day trip with no night a day trip', async () => {
    expect(await render({ days: 1, nights: 0 })).toContain('Day trip');
    expect(await render({ days: 4, nights: 3 })).toContain('4 days, 3 nights');
  });

  it('badges a featured programme and leaves the rest unbadged', async () => {
    expect(await render({ featured: true })).toContain('Featured');
    expect(await render({ featured: false })).not.toContain('Featured');
  });

  it('TP-39 reads the whole card in Arabic, price and length and all', async () => {
    const markup = await render({ rating: 4.9, reviewCount: 1900 }, 'ar');

    expect(markup).toContain('القاهرة في أربعة أيام');
    expect(markup).toContain('القاهرة · الجيزة');
    // Arabic-Indic digits throughout, from `ar-EG`: the price, the rating and the count.
    expect(markup).toContain('٤ أيام');
    expect(markup).toContain('٤٫٩');
    expect(markup).not.toContain('days');
    expect(markup).not.toMatch(/programmes\.[a-zA-Z]/);
  });

  it('TP-39 keeps an Arabic reader in Arabic when they open the trip', async () => {
    expect(await render({}, 'ar')).toContain('href="/ar/programs/cairo4"');
  });
});

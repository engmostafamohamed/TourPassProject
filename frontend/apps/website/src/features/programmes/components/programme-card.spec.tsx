import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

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

function render(changes: Partial<ProgrammeListItem> = {}): string {
  return renderToStaticMarkup(<ProgrammeCard programme={programme(changes)} />);
}

describe('ProgrammeCard', () => {
  it('links to the programme it is about', () => {
    expect(render()).toContain('href="/programs/cairo4"');
  });

  it('names the programme and the cities it visits', () => {
    const markup = render();

    expect(markup).toContain('Cairo in four days');
    expect(markup).toContain('Cairo · Giza');
  });

  it('prices it in the currency the API sent, already formatted', () => {
    const markup = render();

    expect(markup).toContain('$190');
    // The minor units never reach the markup: `19000` on a page reads as the price.
    expect(markup).not.toContain('19000');
  });

  it('says "New" instead of nought stars when nobody has reviewed it', () => {
    const markup = render({ rating: null, reviewCount: 0 });

    expect(markup).toContain('New');
    expect(markup).not.toContain('0.0');
  });

  it('counts one review in the singular', () => {
    expect(render({ rating: 5, reviewCount: 1 })).toContain('(1 review)');
    expect(render({ rating: 5, reviewCount: 2 })).toContain('(2 reviews)');
  });

  it('calls a one-day trip with no night a day trip', () => {
    expect(render({ days: 1, nights: 0 })).toContain('Day trip');
    expect(render({ days: 4, nights: 3 })).toContain('4 days, 3 nights');
  });

  it('badges a featured programme and leaves the rest unbadged', () => {
    expect(render({ featured: true })).toContain('Featured');
    expect(render({ featured: false })).not.toContain('Featured');
  });
});

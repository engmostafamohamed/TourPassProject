import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { City } from '../api';
import { CityCard } from './city-card';

/**
 * `UC-W15`'s first acceptance criterion — *"every city shows with its photo"* — and the half of
 * it that is harder to get right: the cities the prototype never bundled a photograph for.
 *
 * Until `TP-455` this was checked by starting the site and counting `<img>` tags in the page
 * source. That proves the day it was run and nothing afterwards.
 */

function city(changes: Partial<City> = {}): City {
  return {
    slug: 'luxor',
    name: { en: 'Luxor', ar: 'الأقصر' },
    programmeCount: 3,
    photo: {
      url: 'https://cdn.example.test/catalog/photos/karnak-temple.jpg',
      alt: { en: 'The hypostyle hall at Karnak', ar: 'بهو الأعمدة في الكرنك' },
      width: 1000,
      height: 746,
    },
    ...changes,
  };
}

function render(changes: Partial<City> = {}, tone = 0): string {
  return renderToStaticMarkup(<CityCard city={city(changes)} tone={tone} />);
}

describe('CityCard', () => {
  it('shows the photograph the API addressed, at its real size', () => {
    const markup = render();

    // The whole address, exactly as it arrived: this app never joins a base URL to a key, so
    // moving the bucket is one variable on the API and no rebuild here.
    expect(markup).toContain('src="https://cdn.example.test/catalog/photos/karnak-temple.jpg"');
    expect(markup).toContain('width="1000"');
    expect(markup).toContain('height="746"');
    // Without these the page jumps as each photograph arrives.
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain('alt="The hypostyle hall at Karnak"');
  });

  it('keeps the tinted slot, and no image, for a city with no photograph', () => {
    const markup = render({ slug: 'hurghada', name: { en: 'Hurghada', ar: 'الغردقة' }, photo: null });

    expect(markup).not.toContain('<img');
    expect(markup).toContain('Photo');
    // The word is decoration standing in for a picture; a screen reader has the heading already.
    expect(markup).toContain('aria-hidden="true"');
  });

  it('links to that city alone, with no type filter', () => {
    // The criterion is "filtered to that city with the type filter cleared", and the filter is
    // cleared by not being in the link at all.
    expect(render()).toContain('href="/programs?city=luxor"');
  });

  it('counts one programme in the singular and says so plainly when there are none', () => {
    expect(render({ programmeCount: 1 })).toContain('1 programme<');
    expect(render({ programmeCount: 3 })).toContain('3 programmes');
    expect(render({ programmeCount: 0 })).toContain('nothing on sale today');
  });

  it('gives the same city the same tint every render, and different cities different ones', () => {
    // The server's HTML and the browser's have to agree, so the tint is the card's position
    // and never a random choice.
    expect(render({}, 2)).toBe(render({}, 2));
    expect(render({}, 2)).not.toBe(render({}, 3));
    // Five tints, so the sixth card wears the first one again rather than no class at all.
    expect(render({}, 5)).toBe(render({}, 0));
  });
});

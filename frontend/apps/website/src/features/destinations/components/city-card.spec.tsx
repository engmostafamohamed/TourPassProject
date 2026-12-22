import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { inLanguage, renderIn } from '@/test/intl';

import type { City } from '../api';
import { CityCard } from './city-card';

/**
 * `UC-W15`'s first acceptance criterion — *"every city shows with its photo"* — and the half of
 * it that is harder to get right: the cities the prototype never bundled a photograph for.
 *
 * Until `TP-455` this was checked by starting the site and counting `<img>` tags in the page
 * source. That proves the day it was run and nothing afterwards.
 *
 * `CityCard` is a server component, so it is **awaited** and then rendered: an async component
 * is a promise of a tree, and `renderToStaticMarkup` cannot take one. `inLanguage` sets the
 * language the awaited call reads, because the component runs before `renderIn` is reached.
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

async function render(changes: Partial<City> = {}, tone = 0, locale: Language = 'en'): Promise<string> {
  const language = inLanguage(locale);

  return renderIn(language, await CityCard({ city: city(changes), tone }));
}

describe('CityCard', () => {
  it('shows the photograph the API addressed, at its real size', async () => {
    const markup = await render();

    // The whole address, exactly as it arrived: this app never joins a base URL to a key, so
    // moving the bucket is one variable on the API and no rebuild here.
    expect(markup).toContain('src="https://cdn.example.test/catalog/photos/karnak-temple.jpg"');
    expect(markup).toContain('width="1000"');
    expect(markup).toContain('height="746"');
    // Without these the page jumps as each photograph arrives.
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain('alt="The hypostyle hall at Karnak"');
  });

  it('keeps the tinted slot, and no image, for a city with no photograph', async () => {
    const markup = await render({
      slug: 'hurghada',
      name: { en: 'Hurghada', ar: 'الغردقة' },
      photo: null,
    });

    expect(markup).not.toContain('<img');
    expect(markup).toContain('Photo');
    // The word is decoration standing in for a picture; a screen reader has the heading already.
    expect(markup).toContain('aria-hidden="true"');
  });

  it('links to that city alone, with no type filter', async () => {
    // The criterion is "filtered to that city with the type filter cleared", and the filter is
    // cleared by not being in the link at all.
    expect(await render()).toContain('href="/programs?city=luxor"');
  });

  it('TP-39 keeps the reader in their own language when they follow the link', async () => {
    // `localePrefix: 'as-needed'`: English is the bare path, Arabic carries its prefix. A link
    // written by hand would drop the reader back into English on the next page.
    expect(await render({}, 0, 'ar')).toContain('href="/ar/programs?city=luxor"');
  });

  it('TP-39 reads the city, its photograph and its count in Arabic', async () => {
    const markup = await render({}, 0, 'ar');

    expect(markup).toContain('الأقصر');
    expect(markup).toContain('alt="بهو الأعمدة في الكرنك"');
    // Arabic-Indic digits, from `ar-EG`: a count in Latin digits beside Arabic words is the
    // thing that gives a half-translated page away.
    expect(markup).toContain('٣');
    expect(markup).not.toContain('programme');
  });

  it('counts one programme in the singular and says so plainly when there are none', async () => {
    expect(await render({ programmeCount: 1 })).toContain('1 programme<');
    expect(await render({ programmeCount: 3 })).toContain('3 programmes');
    expect(await render({ programmeCount: 0 })).toContain('nothing on sale today');
  });

  it('gives the same city the same tint every render, and different cities different ones', async () => {
    // The server's HTML and the browser's have to agree, so the tint is the card's position
    // and never a random choice.
    expect(await render({}, 2)).toBe(await render({}, 2));
    expect(await render({}, 2)).not.toBe(await render({}, 3));
    // Five tints, so the sixth card wears the first one again rather than no class at all.
    expect(await render({}, 5)).toBe(await render({}, 0));
  });
});

import { describe, expect, it, vi } from 'vitest';

import { inLanguage, renderIn, textOf } from '@/test/intl';

import type * as ContentApi from '../api';
import type { ContentPage as Page } from '../api';
import { ContentPage } from './content-page';

/**
 * `UC-W06`: a written page opens at its URL in English and in Arabic.
 *
 * The API is stubbed, because what this file is about is everything the page decides **after**
 * the answer arrives: which blocks are drawn and in what order, which language each text is read
 * in, and what happens to a page nobody has published.
 *
 * `notFound()` throws \u2014 that is how Next stops a render \u2014 so a draft is asserted as the
 * throw it really is rather than as a screen, which only the router can draw.
 */

const { fetchContentPage, notFound } = vi.hoisted(() => ({
  fetchContentPage: vi.fn<() => Promise<Page | null>>(),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof ContentApi>()),
  fetchContentPage,
}));

vi.mock('next/navigation', () => ({ notFound }));

const ABOUT: Page = {
  slug: 'about',
  sections: ['intro', 'story', 'values'],
  texts: {
    'about.kicker': { en: 'About us', ar: 'من نحن' },
    'about.title': { en: 'Built by the people who run the trips.', ar: 'أسّسها من ينفذون الرحلات بأنفسهم.' },
    'about.body': { en: 'We contract the boats.', ar: 'نتعاقد على المراكب.' },
    'about.storyTitle': { en: 'Started with one minibus.', ar: 'بدأنا بميكروباص واحد.' },
    'about.storyP1': { en: 'The company began in 2019.', ar: 'بدأت الشركة عام ٢٠١٩.' },
    'about.storyP2': { en: 'Today we operate in ten cities.', ar: 'اليوم نعمل في عشر مدن.' },
    'about.value1.title': { en: 'We run it', ar: 'ننفذها بأنفسنا' },
    'about.value1.body': { en: 'Our own guides.', ar: 'مرشدونا نحن.' },
  },
};

async function render(page: Page | null, locale: 'en' | 'ar' = 'en'): Promise<string> {
  fetchContentPage.mockResolvedValue(page);
  const language = inLanguage(locale);

  return renderIn(language, await ContentPage({ slug: 'about' }));
}

describe('ContentPage', () => {
  it('draws the blocks the API asked for, in the order it asked for them', async () => {
    const markup = await render(ABOUT);
    const words = textOf(markup);

    expect(words).toContain('About us');
    expect(words.indexOf('Built by the people who run the trips.')).toBeLessThan(
      words.indexOf('Started with one minibus.'),
    );
    expect(words.indexOf('Started with one minibus.')).toBeLessThan(words.indexOf('We run it'));
  });

  it('reads the Arabic of every text on an Arabic page', async () => {
    const words = textOf(await render(ABOUT, 'ar'));

    expect(words).toContain('من نحن');
    expect(words).toContain('بدأت الشركة عام ٢٠١٩.');
    expect(words).toContain('مرشدونا نحن.');
    expect(words).not.toContain('The company began in 2019.');
  });

  it('answers a draft with the router\u2019s own missing page', async () => {
    // Not an error screen: a page nobody has published is a page that is not there, and
    // "something went wrong" would send a visitor to report a working product.
    await expect(render(null)).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalled();
  });

  it('draws a block the texts do not fill, as nothing at all', async () => {
    // The API says the page has values; the rows for them are not there. Each block answers
    // `null` for itself rather than leaving a heading over an empty row.
    const markup = await render({
      ...ABOUT,
      texts: { 'about.kicker': ABOUT.texts['about.kicker']!, 'about.title': ABOUT.texts['about.title']! },
    });

    expect(textOf(markup)).toBe('About usBuilt by the people who run the trips.');
  });

  it('draws nothing for the contact form until TP-40 writes it', async () => {
    const markup = await render({ slug: 'contact', sections: ['intro', 'form'], texts: ABOUT.texts });

    expect(markup).not.toContain('<form');
  });

  it('prints no translation key, in either language', async () => {
    for (const locale of ['en', 'ar'] as const) {
      const markup = await render(ABOUT, locale);

      expect(markup).not.toMatch(/content\.[a-zA-Z]+/u);
    }
  });
});

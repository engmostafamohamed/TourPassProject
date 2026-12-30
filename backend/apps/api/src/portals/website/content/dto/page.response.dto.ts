import { z } from 'zod';

import { CONTENT_PAGE_SLUGS } from '../../../../modules/cms/index.js';
import { translated } from '../../../../platform/http/index.js';

/**
 * What `GET /pages/:slug` answers with: the blocks to draw and the words to draw in them.
 *
 * **Both languages, like every other read in this portal.** A city, a place, a programme and a
 * deal all answer `{ en, ar }` and the page picks the one it is rendering; a `?lang=` parameter
 * here would be a second convention in the same portal for the same question, which is how two
 * answers to one question come about. The page is rendered on the server anyway, so the half it
 * does not use never reaches a browser.
 *
 * **`texts` is a flat map and deliberately not a shape per page.** The table is one row per key
 * and locale (`cms.prisma`, `@@id([textKey, locale])`) and `tour-i18n.js` describes the same
 * thing — *"a flat map keyed by the text's path"*. A typed shape per page would mean a contract
 * change and a regenerated client every time somebody adds a fourth value to the About page,
 * which is the one thing a page of words must not need. The page decides which keys it reads.
 */
export const pageResponseSchema = z
  .object({
    slug: z
      .enum(CONTENT_PAGE_SLUGS as [string, ...string[]])
      .describe('Which page this is. The same word the website routes on.'),
    sections: z
      .array(z.string())
      .describe(
        'The blocks to draw, in order. Staff can hide one or move it, so a page is not always ' +
          'its template: a block the page has no component for is dropped by the API, never sent.',
      )
      .meta({ example: ['intro', 'photo', 'story', 'values'] }),
    texts: z
      .record(z.string(), translated)
      .describe(
        'Every text this page has, keyed without the page prefix — `title`, `value1.body`, ' +
          '`item3.q`. A key with no Arabic falls back to the English, so a page saved in one ' +
          'language still reads (tour-i18n.js).',
      )
      .meta({
        example: {
          kicker: { en: 'About us', ar: 'من نحن' },
          title: { en: 'Built by the people who run the trips.', ar: 'أسّسها من ينفذون الرحلات بأنفسهم.' },
        },
      }),
  })
  .meta({
    id: 'ContentPage',
    example: {
      slug: 'about',
      sections: ['intro', 'photo', 'story', 'values'],
      texts: { kicker: { en: 'About us', ar: 'من نحن' } },
    },
  });

export type PageResponseDto = z.infer<typeof pageResponseSchema>;

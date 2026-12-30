import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { isContentPageSlug, sectionsOf, type ContentPageSlug, type SectionId } from '../../domain/page.js';

export interface ContentPage {
  slug: ContentPageSlug;
  /** The blocks to draw, in the page's own order. */
  sections: SectionId[];
  /**
   * Every text this page has, keyed without the page's prefix: `title`, `value1.body`, `item3.q`.
   *
   * A flat map rather than a shape per page, because that is what the table is and what
   * `tour-i18n.js` describes: *"a flat map keyed by the text's path"*. A typed shape here would
   * mean a migration every time somebody adds a fourth value to the About page, which is the one
   * thing a page of words should not need.
   */
  texts: Record<string, { en: string; ar: string }>;
}

/**
 * One content page and its words, in both languages.
 *
 * **A key with no Arabic falls back to the English**, which is `tour-i18n.js`'s own architecture
 * in its own words: English and Arabic are written into the data, any other language is a layer
 * over the English, and a half-translated page still reads. Ours has only the two, so the
 * fallback fires when somebody has saved an English string and not yet its Arabic — which is
 * exactly the state the admin leaves a page in between two saves. It happens here and not on the
 * page, because the page should not have to know a key can be missing.
 *
 * A `draft` page answers `null`, and so does a slug nothing has ever written a row for. The
 * website turns both into its 404: whether a page exists here is not something to tell a visitor
 * before it is published.
 */
@Injectable()
export class GetPageQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(slug: string): Promise<ContentPage | null> {
    if (!isContentPageSlug(slug)) return null;

    const page = await this.prisma.page.findUnique({
      where: { slug },
      select: { sections: true, status: true },
    });
    if (page === null || page.status !== 'published') return null;

    const rows = await this.prisma.cmsText.findMany({
      where: { surface: 'website', textKey: { startsWith: `${slug}.` }, locale: { in: ['en', 'ar'] } },
      select: { textKey: true, locale: true, value: true },
    });

    // Keyed as the row is keyed, `<slug>.<what>`, and **not** with the prefix stripped. The
    // shorter key reads better in a caller, and it would make one text two names: the admin
    // editor (`UC-S22`) shows `about.storyP1`, the row is `about.storyP1`, and a page would
    // have been answering `storyP1`. A thing with two names is the fault this repository has
    // recorded eleven times, in the one place where both names are on screen at once.
    const english = new Map<string, string>();
    const arabic = new Map<string, string>();
    for (const row of rows) {
      (row.locale === 'en' ? english : arabic).set(row.textKey, row.value);
    }

    const texts: Record<string, { en: string; ar: string }> = {};
    for (const [key, en] of english) texts[key] = { en, ar: arabic.get(key) ?? en };
    // A key saved in Arabic alone is still a key somebody wrote, and there is nothing to fall
    // back to — so it answers in Arabic twice rather than disappearing.
    for (const [key, ar] of arabic) texts[key] ??= { en: ar, ar };

    return { slug, sections: sectionsOf(slug, page.sections), texts };
  }
}

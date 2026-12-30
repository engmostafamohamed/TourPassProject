/**
 * What the website asks about its own written pages.
 *
 * One endpoint, `GET /pages/:slug`, which answers the blocks the page is made of and every
 * text on it keyed by `<slug>.<what>`. The words are rows in `cms_texts`, not strings in this
 * bundle, so a change staff publish in the admin shows without a deploy \u2014 which is
 * `UC-W06`'s second acceptance criterion and the reason none of this copy is in `en.json`.
 */

import { getJsonOrNull } from '../../core/lib/api';

/** A block on a content page, in the prototype's own vocabulary (`design/site-layout.js`). */
export type SectionId = 'intro' | 'story' | 'values' | 'list' | 'perks' | 'posts' | 'form';

/** The six pages this story builds. The four legal ones are drafts until somebody writes them. */
export type ContentPageSlug = 'about' | 'guides' | 'careers' | 'journal' | 'faq' | 'contact';

/** One page, as `GET /pages/:slug` returns it. Mirrors the API's own shape. */
export interface ContentPage {
  slug: string;
  /** In the order the page is drawn. A block the API does not send is not drawn at all. */
  sections: SectionId[];
  /** Keyed `<slug>.<what>`, e.g. `about.storyP1`. Arabic falls back to the English. */
  texts: Record<string, { en: string; ar: string }>;
}

/** The page, or `null` when nothing published answers to that slug. */
export async function fetchContentPage(slug: ContentPageSlug): Promise<ContentPage | null> {
  return getJsonOrNull<ContentPage>(`/pages/${slug}`, `The ${slug} page`);
}

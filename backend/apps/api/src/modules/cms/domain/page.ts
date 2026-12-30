/**
 * The website's content pages: the ones whose words are edited rather than computed.
 *
 * Ported from `design/site-layout.js`, whose `PAGES` list names every page of the prototype and
 * the sections each is built from. Four of those pages are **not** here, and that is the split
 * this file exists to draw: `home`, `programs`, `destinations` and a programme's own page are
 * built from live catalogue data — a city's programme count, a deal's countdown, a departure's
 * seats — and have their own routes and their own queries. These six hold words a staff member
 * types, so their sections are rows and their copy is `cms_texts`.
 *
 * `styleguide` and `notfound` are left out too. The first is a page of the prototype's own
 * components; the second is the framework's.
 */

/** A block on a content page. The order is the page's, and the words are each block's own. */
export type SectionId = 'intro' | 'story' | 'values' | 'list' | 'perks' | 'posts' | 'form';

export type ContentPageSlug =
  | 'about'
  | 'guides'
  | 'careers'
  | 'journal'
  | 'faq'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'cancellation'
  | 'cookies';

/**
 * Each page and the blocks it is built from, in the prototype's own order.
 *
 * `journal` is the prototype's `blog`: the slug is ours because the menu calls it the Journal in
 * both languages (`tour-strings.js` `blogKicker` is *"Journal"* / «يوميات»), and a slug a visitor
 * reads should be the word they were shown.
 *
 * The last four have **no counterpart in the prototype at all** — it publishes no legal pages. The
 * sections are what a legal document needs and nothing more; the words are not ours to write
 * (`UC-W06` criterion 3, and `D27`).
 */
export const CONTENT_PAGES: Readonly<Record<ContentPageSlug, readonly SectionId[]>> = {
  about: ['intro', 'story', 'values'],
  guides: ['intro', 'list'],
  careers: ['intro', 'perks'],
  journal: ['intro', 'posts'],
  faq: ['intro', 'list'],
  contact: ['intro', 'form'],
  privacy: ['intro', 'story'],
  terms: ['intro', 'story'],
  cancellation: ['intro', 'story'],
  cookies: ['intro', 'story'],
};

/**
 * Two blocks of the prototype are deliberately **not** here, and each is a fact about the
 * product rather than something left undone.
 *
 * (`form` was the third until `TP-40` built it. Contact's list reads `['intro', 'form']` now, and
 * the block is what the contact page draws the form for — so staff switching it off takes the
 * form off the page and leaves the ways to reach the team standing.)
 *
 * - **`photo`**, on About and on Careers. `MediaAsset` reaches a programme, a city, a place, a
 *   document, an invoice and a post — and **no page**. There is no column to hang one on, so a
 *   `photo` block would be a section the API sends and nothing draws, which is the gap `sectionsOf`
 *   exists to prevent. The same shape of finding as `TP-440`'s, where neither a city nor a place
 *   could hold a photograph until a migration gave them one.
 * - **`roles`**, on Careers. The prototype lists open roles and `tour-strings.js` carries **no
 *   copy for them at all** — `careersBody` names the jobs in a sentence and that is all there is.
 *   A block with nothing in it is worse than no block.
 */

export const CONTENT_PAGE_SLUGS = Object.keys(CONTENT_PAGES) as ContentPageSlug[];

/** The four a launch needs, which the prototype does not have and we have not written. */
export const LEGAL_PAGES: readonly ContentPageSlug[] = ['privacy', 'terms', 'cancellation', 'cookies'];

export function isContentPageSlug(value: string): value is ContentPageSlug {
  return Object.hasOwn(CONTENT_PAGES, value);
}

/**
 * The sections a stored page may claim, filtered to the ones this slug is allowed and kept in the
 * page's own order.
 *
 * A row's `sections` is `jsonb` and nothing in the database constrains it, so a page edited to
 * hold a block its template has no component for would render as a gap with nothing saying why —
 * the same shape as `site-layout.js`'s own `norm`, which drops anything it does not know.
 */
export function sectionsOf(slug: ContentPageSlug, stored: unknown): SectionId[] {
  const allowed = CONTENT_PAGES[slug];
  if (!Array.isArray(stored)) return [...allowed];

  const chosen = stored.filter((s): s is SectionId => allowed.includes(s as SectionId));
  return chosen.filter((s, i) => chosen.indexOf(s) === i);
}

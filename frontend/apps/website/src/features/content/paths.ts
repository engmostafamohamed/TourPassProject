/**
 * Where each written page lives.
 *
 * The header and the footer link here rather than writing `/about` out again, so a renamed
 * route is renamed once. `journal` is the slug and `/journal` is the address: the prototype
 * calls the page `blog` in `site-layout.js` and labels it "Journal" everywhere a visitor reads
 * it (`navBlog`), and the word in the address is the word they were shown.
 */

import type { ContentPageSlug } from './api';

export const CONTENT_PATHS: Readonly<Record<ContentPageSlug, string>> = {
  about: '/about',
  guides: '/guides',
  careers: '/careers',
  journal: '/journal',
  faq: '/faq',
  contact: '/contact',
};

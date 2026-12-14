/**
 * The words the frame wears on every page: the menu and the footer.
 *
 * Copied from `design/tour-strings.js`. They sit here rather than inside the header and the
 * footer so that one file holds the site's chrome and a translator has one place to look.
 *
 * English only for now. Arabic arrives with `TP-39` (`UC-W07`), which also turns the page
 * `dir="rtl"`; every string here has its Arabic twin in the prototype, ready to come across,
 * and when `messages/en.json` and `messages/ar.json` arrive this file is what they replace.
 */

export const nav = {
  overview: 'Overview',
  programmes: 'Programs',
  destinations: 'Destinations',
  pages: 'Pages',
  contact: 'Contact',
  about: 'About',
  guides: 'Guides',
  careers: 'Careers',
  journal: 'Journal',
  faq: 'FAQ',
  bookNow: 'Book now',
  signIn: 'Sign in',
} as const;

export const footer = {
  tagline: 'Tours in Egypt, run by the people who guide them.',
  rights: 'TourPass. Ministry of Tourism licence 4127.',
} as const;

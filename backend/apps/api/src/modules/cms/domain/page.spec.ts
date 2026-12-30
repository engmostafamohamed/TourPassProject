import { describe, expect, it } from 'vitest';

import { CONTENT_PAGES, CONTENT_PAGE_SLUGS, LEGAL_PAGES, isContentPageSlug, sectionsOf } from './page.js';

describe('the content pages', () => {
  it('holds the six the prototype publishes and the four a launch needs', () => {
    expect(CONTENT_PAGE_SLUGS).toEqual([
      'about',
      'guides',
      'careers',
      'journal',
      'faq',
      'contact',
      'privacy',
      'terms',
      'cancellation',
      'cookies',
    ]);
  });

  it('leaves the computed pages out', () => {
    // home, programs, destinations and a programme are catalogue reads with their own queries;
    // styleguide is a page of the prototype's own components and notfound is the framework's.
    for (const slug of ['home', 'programs', 'destinations', 'styleguide', 'notfound']) {
      expect(isContentPageSlug(slug), slug).toBe(false);
    }
  });

  it('gives every page at least an intro, because every template draws one first', () => {
    for (const slug of CONTENT_PAGE_SLUGS) {
      expect(CONTENT_PAGES[slug][0], slug).toBe('intro');
    }
  });

  it('names the four legal pages as pages of their own', () => {
    for (const slug of LEGAL_PAGES) {
      expect(isContentPageSlug(slug), slug).toBe(true);
    }
  });
});

describe('the sections a stored page may claim', () => {
  it("falls back to the page's own order when nothing is stored", () => {
    expect(sectionsOf('about', null)).toEqual(['intro', 'story', 'values']);
    expect(sectionsOf('about', 'not an array')).toEqual(['intro', 'story', 'values']);
  });

  it('keeps the order the row asks for', () => {
    expect(sectionsOf('about', ['values', 'intro'])).toEqual(['values', 'intro']);
  });

  it('drops a block this page has no template for', () => {
    // `jsonb` constrains nothing, so a page edited to hold `posts` would otherwise render a gap.
    expect(sectionsOf('about', ['intro', 'posts', 'story'])).toEqual(['intro', 'story']);
  });

  it('drops a block asked for twice, which would draw it twice', () => {
    expect(sectionsOf('faq', ['intro', 'list', 'list'])).toEqual(['intro', 'list']);
  });

  it('answers an empty list for a row that claims nothing we know', () => {
    // Not the default: a page saved with every section hidden is a page with every section
    // hidden, which is what `site-layout.js`'s `off` and `hide` are for.
    expect(sectionsOf('contact', ['posts'])).toEqual([]);
  });

  it('offers no block this product has no component for', () => {
    // `photo` and `roles` are the prototype's and are left out on purpose: there is no column to
    // hang a page's photograph on, and no copy at all for the open roles. A section the API sends
    // and nothing draws is a gap with nothing saying why.
    expect(sectionsOf('about', ['photo'])).toEqual([]);
    expect(sectionsOf('careers', ['roles'])).toEqual([]);
  });

  it('offers the contact form, which TP-40 built a component for', () => {
    // It was on the list above until `UC-W08`. `ContentPage` still draws nothing for it — the
    // form sits beside the words rather than under them, so Contact has a page of its own (`D71`)
    // — but the block is real and the API is right to send it.
    expect(sectionsOf('contact', ['intro', 'form'])).toEqual(['intro', 'form']);
  });
});

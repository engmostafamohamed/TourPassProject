import { describe, expect, it, vi } from 'vitest';

import { CONTENT_PATHS } from '@/features/content';
import { inLanguage, renderIn, textOf } from '@/test/intl';

import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/**
 * The links to the written pages (`UC-W06`).
 *
 * The footer has carried a comment since `TP-440` saying it lists **only pages that exist** \u2014
 * *"a link to a page that 404s is worse than no link, so they arrive with the page they point
 * at"*. This is that rule, asserted rather than written down: six pages exist now, and the four
 * legal ones do not, so they must not be linked from anywhere.
 *
 * **The settings read is stubbed, and leaving it alone was a real fault rather than a tidying
 * question.** `SiteHeader` fetches the enabled currencies, and `apiBase()` falls back to
 * `localhost:4000` \u2014 so on a machine with the API running the fetch *succeeds* and
 * `currencyToShow` then calls `cookies()`, which throws outside a request scope. In CI, where
 * nothing is listening, the fetch rejects, the header's own `.catch` leaves the switch undrawn,
 * and the spec passes. That is this repository's recurring fault in the mirror \u2014 green where
 * CI runs and red on a developer's machine \u2014 and either way the result says more about what
 * was listening than about the header.
 */

vi.mock('@/core/lib/currency', () => ({
  // Refused, which is the header's own documented case: a failure leaves the currency switch
  // undrawn and nothing else. Resolving it instead renders `CurrencySwitcher`, a client component
  // that calls `useRouter()` \u2014 "expected app router to be mounted" \u2014 and this spec is
  // about the menu, not about the switch, which `currency-switcher` covers.
  fetchSettings: () => Promise.reject(new Error('No API in a test, which is the point.')),
  currencyToShow: () => Promise.resolve('USD'),
}));

// The header carries `LanguageSwitcher`, which reads the address so that switching language
// keeps the page and its query string (`TP-460`). Outside a request there is no address at all,
// and `useSearchParams()` answers `null`; `language-switcher.spec.tsx` stubs the same two.
vi.mock('next/navigation', () => ({
  usePathname: () => '/about',
  useSearchParams: () => new URLSearchParams(''),
  // `next-intl` builds its own navigation from these two the moment `@/i18n/navigation` is
  // imported, so a stub that leaves them out fails the whole file at collection rather than in
  // a test \u2014 which is the one failure mode that names no assertion.
  redirect: () => undefined,
  permanentRedirect: () => undefined,
}));

async function header(locale: 'en' | 'ar' = 'en'): Promise<string> {
  const language = inLanguage(locale);

  return renderIn(language, await SiteHeader());
}

async function footer(locale: 'en' | 'ar' = 'en'): Promise<string> {
  const language = inLanguage(locale);

  return renderIn(language, await SiteFooter());
}

describe('the written pages are reachable', () => {
  it('puts all six in the header, behind a menu that needs no JavaScript', async () => {
    const markup = await header();

    for (const path of Object.values(CONTENT_PATHS)) {
      expect(markup).toContain(`href="${path}"`);
    }

    expect(markup).toContain('<details');
    expect(markup).toContain('<summary');
  });

  it('puts all six in the footer', async () => {
    const markup = await footer();

    for (const path of Object.values(CONTENT_PATHS)) {
      expect(markup).toContain(`href="${path}"`);
    }
  });

  it('links each of them by its own word, in Arabic too', async () => {
    const words = textOf(await footer('ar'));

    for (const word of ['من نحن', 'المرشدون', 'المدونة', 'الوظائف', 'الأسئلة الشائعة', 'اتصل بنا']) {
      expect(words).toContain(word);
    }
  });

  it('links no page nobody has published', async () => {
    // The four legal pages are seeded as drafts with no words in them (`UC-W06` criterion 3), so
    // every one of these addresses 404s. They appear the day somebody publishes them.
    const markup = `${await header()}${await footer()}`;

    for (const path of ['/privacy', '/terms', '/cancellation', '/cookies']) {
      expect(markup).not.toContain(path);
    }
  });

  // There is no sixth test for the `/ar` prefix on these links. Outside a request `next-intl`
  // renders `href` without one and adds it when the page is served, so an assertion here would
  // measure the harness. `language-switcher.spec.tsx` is where prefixing is tested (`TP-460`).
});

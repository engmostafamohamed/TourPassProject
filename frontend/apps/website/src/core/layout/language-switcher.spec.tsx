import { describe, expect, it, vi } from 'vitest';

import { renderIn } from '@/test/intl';

/**
 * `TP-460`: switching language keeps the page the visitor is on, **search and all**.
 *
 * The fault this pins is one nothing else could see. `typecheck`, `lint` and every other test
 * passed while the switch on a live page sent `/book/luxaswan5?offer=<token>` to
 * `/ar/book/luxaswan5`, throwing away the waitlist offer the email had granted, and sent
 * `/programs?city=luxor` back to all twelve programmes. The href was a valid address to a real
 * page; it was simply not the page being read.
 *
 * **`next/navigation` is the only thing stubbed.** `next-intl`'s own `usePathname` and `Link`
 * then run on top of it exactly as they do in the browser, so what is asserted includes the
 * thing most likely to fail silently: that `Link` passes a query string through to the `href`
 * it renders rather than parsing the address and dropping it.
 *
 * **English comes out prefixed — `/en/programs`, not `/programs` — and that is `next-intl`'s own
 * behaviour, not a fault here.** `localePrefix: 'as-needed'` leaves English unprefixed for an
 * ordinary link, but a `Link` given an explicit `locale` always writes the prefix, so the
 * middleware takes the language from the address rather than from the cookie it is about to
 * replace. The asserted values are the ones a browser is actually given; `/en/...` then settles
 * on the canonical `/...` in one hop.
 */
function stubNavigation(pathname: string, search: string): void {
  vi.doMock('next/navigation', () => ({
    usePathname: () => pathname,
    useSearchParams: () => new URLSearchParams(search),
    useParams: () => ({}),
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
    useSelectedLayoutSegment: () => null,
    useSelectedLayoutSegments: () => [],
    // `createNavigation` wraps these as it loads, so they have to exist even though
    // a rendered switch never calls one.
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
  }));
}

async function render(pathname: string, search = '', locale: 'en' | 'ar' = 'en'): Promise<string> {
  vi.resetModules();
  stubNavigation(pathname, search);

  const { LanguageSwitcher } = await import('./language-switcher');

  return renderIn(locale, <LanguageSwitcher />);
}

/** Every `href` the switch offers, in the order it draws them. */
function hrefs(markup: string): string[] {
  return [...markup.matchAll(/href="([^"]*)"/gu)].map(([, href]) => href!.replace(/&amp;/gu, '&'));
}

describe('LanguageSwitcher', () => {
  it('keeps the waitlist offer when the language changes', async () => {
    const markup = await render('/book/luxaswan5', 'offer=Zm9vYmFy');

    expect(hrefs(markup)).toEqual(['/en/book/luxaswan5?offer=Zm9vYmFy', '/ar/book/luxaswan5?offer=Zm9vYmFy']);
  });

  it('keeps a filtered list filtered', async () => {
    const markup = await render('/programs', 'city=luxor&type=day');

    expect(hrefs(markup)).toEqual(['/en/programs?city=luxor&type=day', '/ar/programs?city=luxor&type=day']);
  });

  it('keeps a repeated parameter, which an object would collapse to one', async () => {
    const markup = await render('/programs', 'city=luxor&city=aswan');

    expect(hrefs(markup)).toEqual([
      '/en/programs?city=luxor&city=aswan',
      '/ar/programs?city=luxor&city=aswan',
    ]);
  });

  it('adds no question mark to a page that has no search', async () => {
    const markup = await render('/destinations');

    expect(hrefs(markup)).toEqual(['/en/destinations', '/ar/destinations']);
    expect(markup).not.toContain('?');
  });

  it('marks the language being read and names each one in its own script', async () => {
    const markup = await render('/programs', 'city=luxor', 'ar');

    expect(markup).toContain('العربية');
    expect(markup).toContain('English');
    // The Arabic link is the current one, so it is the one carrying `aria-current`. React
    // renders `Link`'s own props before the ones passed through, so the attributes are matched
    // in the order the markup actually has them rather than the order the JSX writes them.
    expect(markup).toMatch(/<a[^>]*aria-current="true"[^>]*href="\/ar\/programs\?city=luxor"/u);
  });
});

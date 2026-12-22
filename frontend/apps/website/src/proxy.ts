import createMiddleware from 'next-intl/middleware';

import { routing } from './i18n/routing';

/**
 * Picks the language for every page request.
 *
 * **`proxy.ts`, not `middleware.ts`.** Next 16.5 deprecated the older name and says so on every
 * build; the file, the default export and `config` are otherwise unchanged. Left as a warning it
 * would be noise in the log until the major release that removes it, and then a site with no
 * language routing at all.
 *
 * It is also what **remembers** it, which is `UC-W07`'s fourth acceptance criterion: `next-intl`
 * writes the chosen locale to a `NEXT_LOCALE` cookie and reads it before the browser's
 * `Accept-Language`, so a visitor who switched to Arabic on their phone lands in Arabic next
 * time without the address carrying it. The currency is remembered beside it, in its own cookie,
 * by `core/lib/currency-choice.ts`.
 */
export default createMiddleware(routing);

export const config = {
  /**
   * Every path except Next's own files and anything with a dot in it.
   *
   * The dot is what keeps `/favicon.ico` and the photographs out: those are files, not pages,
   * and sending one through the locale middleware would answer it with a redirect to
   * `/ar/favicon.ico`.
   */
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};

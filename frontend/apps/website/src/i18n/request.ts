import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';

import { routing } from './routing';

/**
 * What a server component gets when it asks for a translation.
 *
 * `hasLocale` rather than a cast: the locale arrives from the URL, so `/xx/programmes` is a
 * value a stranger chose. An unknown one falls back to English instead of failing — a bad link
 * must not be a blank page.
 *
 * Numbers and dates are **not** formatted through `next-intl`. Its formatter uses the routing
 * locale, which is `ar`, and `Intl` gives plain `ar` Latin digits while `ar-EG` gives Arabic
 * ones — so the site would have read `1,900` on an Arabic page. `@tourpass/shared`'s formatters
 * take the language and look the Intl locale up in `LANGUAGE_LOCALE`, which is the one place
 * that knows `ar` means `ar-EG`.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    timeZone: 'Africa/Cairo',
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});

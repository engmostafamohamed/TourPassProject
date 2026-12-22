/**
 * The visitor's choice of currency: its shape, where it is kept, and how it travels in a URL.
 *
 * **Its own file because every line of it is safe in a browser.** `currency.ts` asks the API and
 * reads the cookie through `next/headers`, which cannot be imported into a client bundle at all
 * — and `tsc` cannot see that, nor can a test: the build is the only thing that reports it, which
 * is `TP-440`'s lesson in a new form. A price calculator is a client component and needs
 * `currencyParam`; a switcher is a client component and needs to set the cookie; both needed one
 * import out of a module that happened to hold a server call as well.
 */

/** One currency a visitor may pick, as `GET /settings` returns it: no rate, ever. */
export interface PublicCurrency {
  code: string;
  name: { en: string; ar: string };
}

/** What `GET /settings` answers with. */
export interface PublicSettings {
  currencies: PublicCurrency[];
  defaultCurrency: string;
}

/**
 * `UC-W07`'s fourth criterion, and the reason it is a cookie rather than `localStorage`: these
 * pages render on the **server**, and a server that cannot read the preference renders dollars
 * and then flickers. The language is remembered the same way, by `next-intl`'s `NEXT_LOCALE`.
 */
export const CURRENCY_COOKIE = 'tp-currency';

/** A year. A visitor who chose pounds in March should still see pounds in November. */
const REMEMBER_FOR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Remembers the choice, in the browser.
 *
 * **Not inside the component**, although it is only ever called from one. `document` is a global
 * and `react-hooks/immutability` refuses an assignment to one from a component body — rightly:
 * a component renders, and what a click does belongs somewhere a renderer cannot reach. Written
 * from the browser rather than by the server, because nothing is submitted: the switch changes a
 * preference, and asking the server to set it would mean a round trip before the refresh that
 * follows it anyway.
 *
 * `samesite=lax` and no `secure`: it carries a currency code and nothing about anybody, and the
 * site runs on plain HTTP in development.
 */
export function rememberCurrency(code: string): void {
  document.cookie = `${CURRENCY_COOKIE}=${code}; path=/; max-age=${String(REMEMBER_FOR_SECONDS)}; samesite=lax`;
}

/**
 * `currency=EGP`, for a query string, or nothing when no currency is known.
 *
 * It appends the currency even when it is the default, and that is deliberate: the alternative
 * would be a `'USD'` written here to compare against, which is the hard-coded list this whole
 * story exists to remove. The API's own fallback is what handles a code it does not know.
 */
export function currencyParam(currency: string | undefined): string {
  return currency ? `currency=${encodeURIComponent(currency)}` : '';
}

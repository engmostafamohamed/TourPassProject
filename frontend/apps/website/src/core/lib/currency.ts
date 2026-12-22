import { cookies } from 'next/headers';

import { getJson } from './api';
import { CURRENCY_COOKIE, type PublicSettings } from './currency-choice';

/**
 * Which currency this visitor reads prices in, and which ones they may choose.
 *
 * **The API decides, not this file.** `GET /settings` answers with the enabled list and the
 * default; nothing here holds a currency code, a rate or a rounding step, because `UC-W07`'s
 * third acceptance criterion is that enabling a currency takes no code change and no deploy. A
 * list written here would be a second copy of the settings row and would need a release.
 *
 * **Server only.** `cookies()` comes from `next/headers`, so nothing here may be imported by a
 * client component; the half that both sides need is `currency-choice.ts`.
 */

export async function fetchSettings(): Promise<PublicSettings> {
  return getJson<PublicSettings>('/settings', 'The site settings');
}

/**
 * What to show prices in: what they chose, if it is still enabled, else the default.
 *
 * A currency switched off in the Admin leaves stale cookies behind in every browser that had
 * picked it. Checking against the live list here means those visitors quietly return to the
 * default instead of asking for a currency the API no longer knows — which it would answer in
 * dollars anyway, so the page would disagree with its own switch.
 */
export async function currencyToShow(settings: PublicSettings): Promise<string> {
  const chosen = (await cookies()).get(CURRENCY_COOKIE)?.value;
  const enabled = settings.currencies.some((currency) => currency.code === chosen);

  return enabled && chosen ? chosen : settings.defaultCurrency;
}

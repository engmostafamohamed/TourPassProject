/**
 * What the home page and the deal bar ask the API for.
 *
 * `GET /deals`, as the contract documents it at `/api/docs/website`. Nothing here invents a
 * number: the price before and after is computed by the pricing module and arrives finished,
 * because the browser decides no money (D7).
 *
 * The home page's other three requests belong to the features that own them — the programmes
 * to `features/programmes`, the cities and places to `features/destinations` — and the page
 * calls all four at once.
 */

import { getJson } from '../../core/lib/api';
import { currencyParam } from '../../core/lib/currency-choice';

/** One live deal, priced, as `GET /deals` returns it. */
export interface DealOffer {
  programmeSlug: string;
  programmeTitle: { en: string; ar: string };
  offPct: number;
  /** When the price goes back up, or null for a deal that runs until seats run out. */
  endsAt: string | null;
  seatsLeft: number | null;
  wasMinor: number;
  nowMinor: number;
  currency: string;
}

export async function fetchDeals(currency?: string): Promise<DealOffer[]> {
  const query = currencyParam(currency);

  return getJson<DealOffer[]>(`/deals${query ? `?${query}` : ''}`, 'The deals');
}

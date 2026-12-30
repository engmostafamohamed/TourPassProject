import { apiBase } from '../../core/lib/api';
import { currencyParam } from '../../core/lib/currency-choice';
import { paramsFromFilters, type ProgrammeFilters } from './filters';

/** One programme as the list endpoint returns it. Mirrors the API's own shape. */
export interface ProgrammeListItem {
  slug: string;
  title: { en: string; ar: string };
  blurb: { en: string; ar: string } | null;
  type: string;
  typeName: { en: string; ar: string };
  cities: { slug: string; name: { en: string; ar: string } }[];
  days: number;
  nights: number;
  priceFromMinor: number;
  currency: string;
  featured: boolean;
  rating: number | null;
  reviewCount: number;
}

export interface ProgrammeList {
  items: ProgrammeListItem[];
  total: number;
}

export interface ProgrammeDay {
  dayNo: number;
  title: { en: string; ar: string };
  body: { en: string; ar: string } | null;
}

export interface ProgrammeDetail extends ProgrammeListItem {
  highlights: string[];
  includes: string[];
  excludes: string[];
  itinerary: ProgrammeDay[];
  guide: { name: string; languages: string[]; rating: number | null } | null;
  terms: { depositPct: number; balanceDueDays: number; freeCancellationHours: number };
  gallery: { storageKey: string; alt: { en: string; ar: string } | null }[];
  seo: { title: { en: string; ar: string }; description: { en: string; ar: string } };
}

/**
 * One programme, or null when there is no such published programme.
 *
 * A 404 from the API is not an error here — it is the answer, and the page turns it into
 * Next's own not-found. Anything else is a failure and is allowed to throw.
 */
export async function fetchProgramme(slug: string, currency?: string): Promise<ProgrammeDetail | null> {
  const query = currencyParam(currency);
  const url = `${apiBase()}/programmes/${encodeURIComponent(slug)}${query ? `?${query}` : ''}`;
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`The programme could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeDetail;
}

export interface DepartureOption {
  date: string;
  seatsLeft: number;
  full: boolean;
  guaranteed: boolean;
  bookable: boolean;
  waitlistOpen: boolean;
  /** Room for the group asked about, and null when none was. The server decides it, not us. */
  fitsGroup: boolean | null;
  priceOverrideMinor: number | null;
}

/** Why a group may not book at all, whatever date it picks. */
export type GroupProblem = 'below_minimum' | 'above_maximum';

export interface Departures {
  onRequest: boolean;
  paused: boolean;
  /** How large a booking may be, so the traveller counts stop in the right place. */
  limits: { minPax: number; maxPax: number };
  groupProblem: GroupProblem | null;
  items: DepartureOption[];
}

/**
 * The open departures for one programme.
 *
 * Asked for separately from the programme itself: seats change while somebody reads the page
 * and the itinerary does not, so this is the half that will be refreshed on its own.
 *
 * Given `travellers`, the answer also says which dates have room for that many and whether that
 * many may book at all. Both are the server's rulings: the ceiling is the lower of the seats
 * left and the booking maximum, and a page checking only the seats would offer a date it
 * cannot sell.
 */
export async function fetchDepartures(
  slug: string,
  travellers?: number,
  currency?: string,
): Promise<Departures> {
  const query = [travellers === undefined ? '' : `travellers=${String(travellers)}`, currencyParam(currency)]
    .filter(Boolean)
    .join('&');
  const url = `${apiBase()}/programmes/${encodeURIComponent(slug)}/departures${query ? `?${query}` : ''}`;
  const response = await fetch(url, { cache: 'no-store', headers: { accept: 'application/json' } });

  if (!response.ok) {
    throw new Error(`The departures could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as Departures;
}

/**
 * The programmes matching a set of filters.
 *
 * `no-store`: seats, prices and what is published change during the day, and a cached list is
 * how a visitor books a departure that filled an hour ago. Caching belongs here later as a
 * short revalidate with a tag the publish step clears — a decision, not a default.
 */
export async function fetchProgrammes(filters: ProgrammeFilters, currency?: string): Promise<ProgrammeList> {
  const params = paramsFromFilters(filters);
  if (currency) params.set('currency', currency);
  const query = params.toString();
  const url = `${apiBase()}/programmes${query ? `?${query}` : ''}`;

  const response = await fetch(url, { cache: 'no-store', headers: { accept: 'application/json' } });

  if (!response.ok) {
    // The page turns this into an "we could not load these" state. The detail goes to the
    // server log, never to the visitor.
    throw new Error(`The programme list could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeList;
}

/** A programme by name alone, for a form that asks which trip a question is about. */
export interface ProgrammeNamed {
  slug: string;
  title: { en: string; ar: string };
}

/**
 * Every published programme, by name, for a picker.
 *
 * `60` is the API's own ceiling for one request, so a catalogue larger than that cannot be listed
 * whole here — a caller that has one particular slug to show checks for it and reads that
 * programme on its own (`features/contact/pages/contact-page.tsx`). It asks for the names and
 * throws the rest away rather than reusing `fetchProgrammes`, whose answer carries prices and
 * seats a picker has no use for and whose default page is twelve.
 */
export async function fetchProgrammeNames(): Promise<ProgrammeNamed[]> {
  const response = await fetch(`${apiBase()}/programmes?limit=60`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`The programme names could not be loaded (${String(response.status)}).`);
  }

  const list = (await response.json()) as ProgrammeList;

  return list.items.map((item) => ({ slug: item.slug, title: item.title }));
}

export interface ProgrammeReview {
  id: string;
  rating: number;
  body: string | null;
  reply: string | null;
  featured: boolean;
  /** The traveller's first name: all a public page is given, and all it needs. */
  author: string;
  /** An instant in UTC. The day shown is Cairo's, decided here rather than by the API (D12). */
  writtenAt: string;
}

export interface ProgrammeReviews {
  items: ProgrammeReview[];
  total: number;
  rating: { average: number | null; count: number };
}

/**
 * What travellers said about one programme.
 *
 * Its own request, like the departures: this is the part that grows with every trip, and the
 * page is worth showing without it if it fails.
 */
export async function fetchProgrammeReviews(slug: string): Promise<ProgrammeReviews> {
  const response = await fetch(`${apiBase()}/programmes/${encodeURIComponent(slug)}/reviews`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`The reviews could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeReviews;
}

/** One extra a visitor may add to the trip. Mirrors the API's own shape. */
export interface ProgrammeAddon {
  code: string;
  name: { en: string; ar: string };
  description: { en: string; ar: string } | null;
  kind: string;
  /** What the price is per: the only thing that says how to multiply it. */
  unit: string;
  priceMinor: number;
  stars: number | null;
  selectedByDefault: boolean;
  /** Cannot be removed. **Not** the same as already being in the base price — see the API's note. */
  locked: boolean;
  /** Add-ons sharing a group are one-of. Null for one that competes with nothing. */
  exclusiveGroup: string | null;
  /** The nights still on offer, for an add-on sold by the night, and null for one that is not. */
  nights: { date: string; seatsLeft: number }[] | null;
}

/**
 * The extras one programme offers.
 *
 * Its own request, like the departures: an event add-on's nights sell out while somebody is
 * reading the page. An add-on sold by the night with none left is not returned at all.
 */
export async function fetchProgrammeAddons(slug: string, currency?: string): Promise<ProgrammeAddon[]> {
  const query = currencyParam(currency);
  const url = `${apiBase()}/programmes/${encodeURIComponent(slug)}/addons${query ? `?${query}` : ''}`;
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`The extras could not be loaded (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeAddon[];
}

export interface AddonLine {
  code: string;
  unit: string;
  qty: number;
  /** Days **or** nights, whichever the unit is priced by, and 1 for a unit priced by neither. */
  days: number;
  totalMinor: number;
}

/**
 * What a voucher code did to this quote.
 *
 * **A code that cannot be used comes back here rather than as an error**, so the page always has
 * a price to show and a reason to print beside the box (`UC-B06`).
 */
export interface QuotedVoucher {
  /** The code as it is stored, so it reads the way it was issued however it was typed. */
  code: string;
  applied: boolean;
  /** Why it was not applied, or null when it was. `voucherMessage` turns it into words. */
  refusal: string | null;
  /** What it takes off, in `currency`. 0 whenever `refusal` is set. */
  discountMinor: number;
}

export interface ProgrammeQuote {
  /** The departure quoted, or null for the standard price. */
  date: string | null;
  currency: string;
  /** What the amounts were priced at. 1 while USD is the only currency enabled (D26). */
  rate: number;

  adults: number;
  /** Children charged. 0 on a programme with no child rule, whatever was asked for. */
  children: number;
  infants: number;
  singleRooms: number;
  pax: number;

  listPriceMinor: number;
  adultFullMinor: number;
  adultMinor: number;
  childFullMinor: number;
  childMinor: number;
  /** The ages a child falls between, and null where no child price is charged at all. */
  childAges: { from: number; to: number } | null;

  seasonPct: number;
  tierPct: number;
  dealOffPct: number;
  /** True when the trip is sold by the vehicle, so `adultMinor` is a share and not a price. */
  perVehicle: boolean;
  vehicles: number;

  tripMinor: number;
  singleSupplementMinor: number;
  beforeDiscountMinor: number;
  /** The extras picked, priced line by line. The deal does not come off them. */
  addons: AddonLine[];
  addonsMinor: number;
  /** The code asked about and what became of it, or null when none was sent (`UC-B06`). */
  voucher: QuotedVoucher | null;
  /** Everything, extras included and the voucher taken off — what the booking will charge. */
  totalMinor: number;

  depositPct: number;
  depositMinor: number;
  balanceMinor: number;
  balanceDueOn: string | null;
  /** The departure is nearer than the balance window, so the rest is due straight away. */
  balanceDueNow: boolean;

  deal: { offPct: number; endsAt: string | null; seatsLeft: number | null } | null;
  departure: { seatsLeft: number; guaranteed: boolean } | null;
}

/** Who is travelling, as the page asks for them. Everything optional: the API has defaults. */
export interface QuoteRequest {
  date?: string | null;
  adults?: number;
  children?: number;
  infants?: number;
  singleRooms?: number;
  /** Codes, each optionally with how many travellers it is for: `['soundlight:2', 'insurance']`. */
  addons?: string[];
  /** A voucher code, or empty for none. The server says whether it may be used (`UC-B06`). */
  voucher?: string;
}

/**
 * What a trip costs for a chosen date and group.
 *
 * The page never computes a price and never sends one (D7). Every number it shows — the list
 * price, what each rule took off, the deposit and the day the balance falls due — comes from
 * here, so the figure on the screen is the figure the booking will charge.
 */
export async function fetchQuote(
  slug: string,
  request: QuoteRequest = {},
  currency?: string,
): Promise<ProgrammeQuote> {
  const query = new URLSearchParams();
  if (currency) query.set('currency', currency);
  if (request.date) query.set('date', request.date);
  if (request.adults !== undefined) query.set('adults', String(request.adults));
  if (request.children !== undefined) query.set('children', String(request.children));
  if (request.infants !== undefined) query.set('infants', String(request.infants));
  if (request.singleRooms !== undefined) query.set('singleRooms', String(request.singleRooms));
  if (request.addons !== undefined && request.addons.length > 0) {
    query.set('addons', request.addons.join(','));
  }
  if (request.voucher) query.set('voucher', request.voucher);

  const suffix = query.size > 0 ? `?${query.toString()}` : '';
  const response = await fetch(`${apiBase()}/programmes/${encodeURIComponent(slug)}/quote${suffix}`, {
    cache: 'no-store',
    headers: { accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`The price could not be worked out (${String(response.status)}).`);
  }

  return (await response.json()) as ProgrammeQuote;
}

/**
 * The filters, and the URL they live in.
 *
 * They live in the URL because a filtered list is a thing people send each other, bookmark and
 * come back to — and because the back button has to work. That is the acceptance criterion
 * ("the filters are kept in the URL"), not a preference.
 *
 * One module converts in both directions so the two cannot disagree: a filter that is written
 * into the URL and read back out differently is a page that changes under you when you reload.
 */

export interface ProgrammeFilters {
  type?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minNights?: number;
  maxNights?: number;
  search?: string;
  featured?: boolean;
}

/** The query keys, in the order they are written, so one set of filters is always one URL. */
const KEYS = [
  'type',
  'city',
  'minPrice',
  'maxPrice',
  'minNights',
  'maxNights',
  'search',
  'featured',
] as const;

const NUMERIC = new Set(['minPrice', 'maxPrice', 'minNights', 'maxNights']);

/**
 * Reads filters out of a URL.
 *
 * Anything unreadable is dropped rather than guessed at: a hand-edited URL should show the
 * unfiltered list, not a 400 page or a silently different filter.
 */
export function filtersFromParams(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
): ProgrammeFilters {
  const get = (key: string): string | undefined => {
    if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const filters: ProgrammeFilters = {};

  for (const key of KEYS) {
    const raw = get(key)?.trim();
    if (!raw) continue;

    if (NUMERIC.has(key)) {
      const amount = Number(raw);
      if (Number.isFinite(amount) && amount >= 0) filters[key as 'minPrice'] = amount;
      continue;
    }
    if (key === 'featured') {
      if (raw === 'true') filters.featured = true;
      continue;
    }
    filters[key as 'type'] = raw;
  }

  return filters;
}

/** Writes filters back into a query string. An empty filter leaves no key behind. */
export function paramsFromFilters(filters: ProgrammeFilters): URLSearchParams {
  const params = new URLSearchParams();

  for (const key of KEYS) {
    const value = filters[key];
    if (value === undefined || value === '' || value === false) continue;
    params.set(key, String(value));
  }

  return params;
}

/** The path to a filtered list, for a link or a router push. */
export function programmesHref(filters: ProgrammeFilters): string {
  const query = paramsFromFilters(filters).toString();
  return query ? `/programs?${query}` : '/programs';
}

/** True when nothing is narrowed, which is what the empty state offers to get back to. */
export function hasAnyFilter(filters: ProgrammeFilters): boolean {
  return KEYS.some((key) => filters[key] !== undefined && filters[key] !== '' && filters[key] !== false);
}

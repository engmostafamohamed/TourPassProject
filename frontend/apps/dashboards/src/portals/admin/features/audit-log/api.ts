import { ApiError } from '@tourpass/api-client';
import { auditLogControllerList, staffControllerList } from '@tourpass/api-client/admin';
import type { AuditLogControllerListParams, AuditPage, AuditRow } from '@tourpass/api-client/admin/models';

import { dayBound } from './cairo-day.js';

/**
 * What the activity log asks of the API (`UC-S23`).
 *
 * Every filter is passed straight through: the server decides what narrows the log and what a
 * page is, and this file only names the calls. **Nothing here pages by number**, because the
 * endpoint does not offer one — `audit_log` is written to while it is being read, so a page
 * number would show the same row twice as new ones arrive.
 */

export type { AuditPage, AuditRow };
export type AuditFilterValues = AuditLogControllerListParams;

export const listAudit = async (params: AuditFilterValues = {}): Promise<AuditPage> =>
  auditLogControllerList(params);

/**
 * The first page, as a **loader**, with the filters read off the address.
 *
 * The filters live in the query string so a reader can keep a view, send it to a colleague and
 * use the browser's own back button — which is what somebody tracing a change actually does.
 * It is also what makes this page testable as a function of its address.
 */
export async function loadAudit({ request }: { request: Request }): Promise<AuditLogView> {
  const filters = filtersFrom(new URL(request.url).searchParams);
  const page = await listAudit(filters);

  return { filters, page, staff: await choosableStaff(page) };
}

export interface AuditLogView {
  filters: AuditFilterValues;
  page: AuditPage;
  /** Who the staff filter may be set to, newest name first. */
  staff: { id: string; name: string }[];
}

/**
 * The people the staff filter offers.
 *
 * **The whole team when this reader may see it, and otherwise whoever is on this page.**
 * `GET /staff` needs `team.view`, which is a different permission from `settings.audit` — today
 * only the owner holds both, and a custom role could hold the second without the first. Letting
 * the list fail would turn criterion 1 into a 403 on a page that is otherwise fine; falling back
 * to the actors already in front of the reader keeps the filter usable, which is how somebody
 * tracing a change uses it anyway: they are looking at the row they want more of.
 *
 * Any other failure is thrown on, because a log that cannot be read is news and not a detail.
 */
async function choosableStaff(page: AuditPage): Promise<{ id: string; name: string }[]> {
  try {
    const team = await staffControllerList();

    return team.staff.map((member) => ({ id: member.id, name: member.name }));
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 403) throw error;

    return actorsOn(page);
  }
}

/** The named actors on one page, each once, in the order they appear. */
export function actorsOn(page: AuditPage): { id: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const row of page.rows) {
    if (row.actorId !== null && row.actorName !== null && !seen.has(row.actorId)) {
      seen.set(row.actorId, row.actorName);
    }
  }

  return [...seen].map(([id, name]) => ({ id, name }));
}

/**
 * The address, read into filters.
 *
 * Only the keys the endpoint accepts, and a blank is dropped rather than sent: `?entity=` would
 * be a filter for the empty string, which the server refuses as a malformed entity — so a reader
 * who clears a box would see an error instead of the whole log.
 */
export function filtersFrom(search: URLSearchParams): AuditFilterValues {
  const read = (key: string): string | undefined => {
    const value = search.get(key)?.trim();

    return value === undefined || value === '' ? undefined : value;
  };

  const limit = read('limit');

  return {
    ...(read('actorType') ? { actorType: read('actorType') as AuditFilterValues['actorType'] } : {}),
    ...(read('actorId') ? { actorId: read('actorId') } : {}),
    ...(read('action') ? { action: read('action') } : {}),
    ...(read('entity') ? { entity: read('entity') } : {}),
    ...(read('entityId') ? { entityId: read('entityId') } : {}),
    // `fromDay`/`toDay` are what the form sends, because a `date` input holds a day and no zone
    // at all. The endpoint takes an instant, so the page is what turns a Cairo day into the two
    // instants that bound it — reading the input as UTC would move a reader's day by two hours,
    // or three in summer (`D12`). An instant already in the address wins, so a link somebody was
    // sent keeps exactly the window it was made with.
    ...(read('from') ? { from: read('from') } : dayBound(read('fromDay'), 'start')),
    ...(read('to') ? { to: read('to') } : dayBound(read('toDay'), 'end')),
    ...(limit !== undefined && Number.isFinite(Number(limit)) ? { limit: Number(limit) } : {}),
    ...(read('cursor') ? { cursor: read('cursor') } : {}),
  };
}

/**
 * Filters back into an address.
 *
 * `cursor` is dropped whenever anything else changes, and that is the one rule worth stating: a
 * cursor is a position in **one** filtered list, so carrying it across a filter change would ask
 * the server to carry on from a row the new list may not contain.
 */
export function searchFrom(filters: AuditFilterValues): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }

  return search.toString();
}

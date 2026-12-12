/**
 * Which programmes a visitor may see, and when.
 *
 * One rule, in one place, because the cost of getting it wrong is a draft programme — wrong
 * price, half-written Arabic, no photos — on a public page. `status` alone is not the answer:
 * a `scheduled` programme is published *at a moment*, and until that moment it is a draft to
 * everyone outside the admin.
 *
 * The prototype has no equivalent: it publishes a whole snapshot at once. This is ours, and it
 * is tested rather than trusted.
 */

/** The statuses `programmes.status` can hold, mirrored from the Prisma enum. */
export type ProgrammeStatus = 'draft' | 'scheduled' | 'published' | 'archived';

/** What the rule needs to know about a programme. Nothing else, so it stays testable. */
export interface Publishable {
  status: ProgrammeStatus;
  /** When a `scheduled` programme becomes visible. Ignored for every other status. */
  publishAt: Date | null;
}

/**
 * True when a visitor may see it.
 *
 * `archived` is deliberately not "published once, so still visible": an archived programme is
 * withdrawn, and a link to it should stop working.
 */
export function isVisibleToVisitors(programme: Publishable, now: Date): boolean {
  if (programme.status === 'published') return true;
  if (programme.status !== 'scheduled') return false;

  return programme.publishAt !== null && programme.publishAt.getTime() <= now.getTime();
}

/**
 * The same rule as something the database can run, so the list query filters in SQL rather
 * than reading every programme and discarding most of them in Node.
 *
 * It is written beside `isVisibleToVisitors` on purpose: two copies of a rule in two files
 * drift, and a drift here publishes a draft. `visibility.spec.ts` runs the pair against the
 * same cases.
 */
export type VisibilityClause = { status: 'published' } | { status: 'scheduled'; publishAt: { lte: Date } };

export function visibleToVisitorsWhere(now: Date): { OR: VisibilityClause[] } {
  return {
    OR: [{ status: 'published' }, { status: 'scheduled', publishAt: { lte: now } }],
  };
}

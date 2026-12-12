import { describe, expect, it } from 'vitest';

import { isVisibleToVisitors, visibleToVisitorsWhere, type Publishable } from './visibility.js';

const NOW = new Date('2026-12-12T10:00:00Z');
const BEFORE = new Date('2026-12-01T00:00:00Z');
const AFTER = new Date('2027-01-01T00:00:00Z');

/**
 * The cases both forms must agree on. Each says what a visitor sees, which is the only
 * question this rule answers.
 */
const CASES: { name: string; programme: Publishable; visible: boolean }[] = [
  { name: 'published', programme: { status: 'published', publishAt: null }, visible: true },
  {
    name: 'published, with a publishAt already passed',
    programme: { status: 'published', publishAt: BEFORE },
    visible: true,
  },
  { name: 'draft', programme: { status: 'draft', publishAt: null }, visible: false },
  {
    name: 'draft, even with a publishAt in the past',
    programme: { status: 'draft', publishAt: BEFORE },
    visible: false,
  },
  {
    name: 'scheduled, and the moment has come',
    programme: { status: 'scheduled', publishAt: BEFORE },
    visible: true,
  },
  {
    name: 'scheduled for later',
    programme: { status: 'scheduled', publishAt: AFTER },
    visible: false,
  },
  {
    name: 'scheduled for this exact moment',
    programme: { status: 'scheduled', publishAt: NOW },
    visible: true,
  },
  {
    name: 'scheduled with no date, which is a half-finished edit',
    programme: { status: 'scheduled', publishAt: null },
    visible: false,
  },
  { name: 'archived', programme: { status: 'archived', publishAt: BEFORE }, visible: false },
];

describe('what a visitor may see', () => {
  it.each(CASES)('$name', ({ programme, visible }) => {
    expect(isVisibleToVisitors(programme, NOW)).toBe(visible);
  });

  /**
   * The function and the Prisma filter are two statements of one rule, and the one that
   * matters in production is the filter. Running the cases through a small interpreter of the
   * clause is what stops them drifting — a drift here puts a draft on a public page.
   */
  it.each(CASES)('the database filter agrees: $name', ({ programme, visible }) => {
    const where = visibleToVisitorsWhere(NOW);

    const matches = where.OR.some((clause) => {
      if (clause.status !== programme.status) return false;
      if (clause.status === 'published') return true;
      return programme.publishAt !== null && programme.publishAt <= clause.publishAt.lte;
    });

    expect(matches).toBe(visible);
  });
});

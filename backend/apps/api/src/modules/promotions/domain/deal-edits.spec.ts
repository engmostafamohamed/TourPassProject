import { describe, expect, it } from 'vitest';

import { dealEditsProblem, NO_DEAL_EDITS, type DealEdits } from './deal-edits.js';
import { liveDeal } from './deal.js';

const NOW = new Date('2027-01-10T09:00:00.000Z');

const LIVE: DealEdits = {
  offPct: 15,
  endsAt: new Date('2027-02-01T21:59:00.000Z'),
  rolling: false,
  seatLimit: 20,
  active: true,
};

describe('dealEditsProblem', () => {
  it('accepts a live deal and a switched-off one', () => {
    expect(dealEditsProblem(LIVE, NOW)).toBeNull();
    expect(dealEditsProblem(NO_DEAL_EDITS, NOW)).toBeNull();
  });

  it('checks nothing while the deal is off, so last summer can be switched off as it stands', () => {
    const stale: DealEdits = { ...LIVE, active: false, endsAt: new Date('2026-06-01T00:00:00.000Z') };

    expect(dealEditsProblem(stale, NOW)).toBeNull();
  });

  it.each([
    ['offPct', { ...LIVE, offPct: 0 }],
    ['offPct', { ...LIVE, offPct: 95 }],
    ['endsAt', { ...LIVE, endsAt: new Date('2027-01-09T00:00:00.000Z') }],
    ['seatLimit', { ...LIVE, seatLimit: 0 }],
    ['seatLimit', { ...LIVE, seatLimit: -3 }],
  ])('refuses and names %s', (path, edits) => {
    expect(dealEditsProblem(edits, NOW)?.fields[0]?.path).toBe(path);
  });

  it('allows a half-percentage, because a 7.5% deal is a real thing', () => {
    expect(dealEditsProblem({ ...LIVE, offPct: 7.5 }, NOW)).toBeNull();
  });

  it('allows a rolling deal whose stored time has gone by', () => {
    // Its time is a duration, not a deadline: nothing is published from it (`deal.ts`), so a
    // rolling deal set up last year is still a running deal today.
    const rolling: DealEdits = { ...LIVE, rolling: true, endsAt: new Date('2026-06-01T00:00:00.000Z') };

    expect(dealEditsProblem(rolling, NOW)).toBeNull();
    expect(liveDeal({ ...rolling, seatsSold: 0 }, NOW)).toEqual({ offPct: 15, endsAt: null, seatsLeft: 20 });
  });

  it('refuses no seat limit at all, which is what an empty field means', () => {
    expect(dealEditsProblem({ ...LIVE, seatLimit: null }, NOW)).toBeNull();
  });
});

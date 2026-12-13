import { describe, expect, it } from 'vitest';

import { liveDeal, NO_DEAL, type DealRow } from './deal.js';

const NOW = new Date('2026-12-14T12:00:00.000Z');

const deal = (over: Partial<DealRow> = {}): DealRow => ({
  offPct: 22,
  endsAt: new Date('2026-12-20T00:00:00.000Z'),
  rolling: false,
  seatLimit: null,
  seatsSold: 0,
  active: true,
  ...over,
});

describe('liveDeal', () => {
  it('runs a deal that is on and has not finished', () => {
    expect(liveDeal(deal(), NOW)).toEqual({
      offPct: 22,
      endsAt: new Date('2026-12-20T00:00:00.000Z'),
      seatsLeft: null,
    });
  });

  it('has nothing to run when there is no deal', () => {
    expect(liveDeal(null, NOW)).toEqual(NO_DEAL);
  });

  it('does not run one that has been switched off', () => {
    expect(liveDeal(deal({ active: false }), NOW)).toEqual(NO_DEAL);
  });

  it('does not run one that has finished', () => {
    expect(liveDeal(deal({ endsAt: new Date('2026-12-14T11:59:59.000Z') }), NOW)).toEqual(NO_DEAL);
  });

  it('ends it on the second, not after a grace period', () => {
    expect(liveDeal(deal({ endsAt: NOW }), NOW)).toEqual(NO_DEAL);
  });

  it('does not run one of 0%, which is a price and not an offer', () => {
    expect(liveDeal(deal({ offPct: 0 }), NOW)).toEqual(NO_DEAL);
  });

  it('reports the seats left at the discounted price', () => {
    expect(liveDeal(deal({ seatLimit: 6, seatsSold: 2 }), NOW).seatsLeft).toBe(4);
  });

  it('does not run one whose seats are gone', () => {
    expect(liveDeal(deal({ seatLimit: 6, seatsSold: 6 }), NOW)).toEqual(NO_DEAL);
  });

  it('never reports fewer than no seats', () => {
    expect(liveDeal(deal({ seatLimit: 6, seatsSold: 9 }), NOW)).toEqual(NO_DEAL);
  });

  describe('a rolling deal', () => {
    it('runs with no end date, rather than a countdown that restarts', () => {
      const live = liveDeal(deal({ rolling: true, endsAt: new Date('2026-01-01T00:00:00.000Z') }), NOW);
      expect(live.offPct).toBe(22);
      expect(live.endsAt).toBeNull();
    });

    it('is still stopped by being switched off', () => {
      expect(liveDeal(deal({ rolling: true, active: false }), NOW)).toEqual(NO_DEAL);
    });

    it('is still stopped by selling out', () => {
      expect(liveDeal(deal({ rolling: true, seatLimit: 4, seatsSold: 4 }), NOW)).toEqual(NO_DEAL);
    });
  });
});

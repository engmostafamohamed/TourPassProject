import { describe, expect, it } from 'vitest';

import { amountsDue, daysBefore } from './deposit.js';

/** Well before every departure these tests quote, so nothing is accidentally overdue. */
const NOW = new Date('2026-12-14T09:00:00.000Z');

/** 23:00 UTC is already the 14th in Cairo, which is the case the UTC day got wrong. */
const LATE_THE_NIGHT_BEFORE = new Date('2026-12-13T23:00:00.000Z');

describe('amountsDue', () => {
  it('splits a total into a deposit and a balance that meet again', () => {
    const due = amountsDue(134_000, 20, 14, '2027-03-06', NOW);
    expect(due.depositMinor).toBe(26_800);
    expect(due.balanceMinor).toBe(107_200);
    expect(due.depositMinor + due.balanceMinor).toBe(134_000);
  });

  it('still meets the total when the deposit rounds up', () => {
    // 20% of $1591 is $318.20 → a $318 deposit and a $1273 balance.
    const due = amountsDue(159_100, 20, 14, null, NOW);
    expect(due.depositMinor).toBe(31_800);
    expect(due.balanceMinor).toBe(127_300);
    expect(due.depositMinor + due.balanceMinor).toBe(159_100);
  });

  it('asks for everything up front at 100%', () => {
    const due = amountsDue(52_000, 100, 14, '2027-03-06', NOW);
    expect(due.depositMinor).toBe(52_000);
    expect(due.balanceMinor).toBe(0);
  });

  it('dates the balance from the departure', () => {
    expect(amountsDue(52_000, 20, 14, '2027-03-06', NOW).balanceDueOn).toBe('2027-02-20');
    expect(amountsDue(52_000, 20, 14, '2027-03-06', NOW).balanceDueNow).toBe(false);
  });

  it('has no due date before a departure is chosen', () => {
    expect(amountsDue(52_000, 20, 14, null, NOW).balanceDueOn).toBeNull();
    expect(amountsDue(52_000, 20, 14, null, NOW).balanceDueNow).toBe(false);
  });

  it('never dates the balance in the past: a trip inside the window is due now', () => {
    // Departing in five days, with a fourteen-day window — the date it "should" carry is gone.
    const due = amountsDue(52_000, 20, 14, '2026-12-19', NOW);
    expect(due.balanceDueOn).toBe('2026-12-14');
    expect(due.balanceDueNow).toBe(true);
  });

  it('counts today as the day it is in Cairo, not in UTC', () => {
    const due = amountsDue(52_000, 20, 14, '2026-12-19', LATE_THE_NIGHT_BEFORE);
    expect(due.balanceDueOn).toBe('2026-12-14');
    expect(due.balanceDueNow).toBe(true);
  });

  it('is not due now on the very day it falls due', () => {
    const due = amountsDue(52_000, 20, 14, '2026-12-28', NOW);
    expect(due.balanceDueOn).toBe('2026-12-14');
    expect(due.balanceDueNow).toBe(false);
  });
});

describe('daysBefore', () => {
  it('counts back over the end of a month', () => {
    expect(daysBefore('2027-03-06', 14)).toBe('2027-02-20');
  });

  it('counts back over the end of a year', () => {
    expect(daysBefore('2027-01-05', 14)).toBe('2026-12-22');
  });

  it('counts back over a leap day', () => {
    expect(daysBefore('2028-03-01', 1)).toBe('2028-02-29');
  });

  it('is the departure day itself at 0', () => {
    expect(daysBefore('2027-03-06', 0)).toBe('2027-03-06');
  });

  it('never counts forwards', () => {
    expect(daysBefore('2027-03-06', -5)).toBe('2027-03-06');
  });
});

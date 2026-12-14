import { describe, expect, it } from 'vitest';

import { remainingOf, secondsUntil } from './countdown';

const NOW = Date.parse('2026-12-14T10:00:00.000Z');

describe('how long a deal has left', () => {
  it('counts whole seconds to the end', () => {
    expect(secondsUntil('2026-12-14T10:00:30.000Z', NOW)).toBe(30);
    expect(secondsUntil('2026-12-15T10:00:00.000Z', NOW)).toBe(86400);
  });

  it('gives null once the deal has ended, and at the exact moment it does', () => {
    // The bar draws no clock for either: a countdown reading 00:00:00:00 is a deal that is
    // over, and the server has already stopped returning it.
    expect(secondsUntil('2026-12-14T10:00:00.000Z', NOW)).toBeNull();
    expect(secondsUntil('2026-12-14T09:59:59.000Z', NOW)).toBeNull();
  });

  it('rounds down, so the clock never shows a second that has not finished', () => {
    expect(secondsUntil('2026-12-14T10:00:01.900Z', NOW)).toBe(1);
  });
});

describe('reading the clock', () => {
  it('splits into days, hours, minutes and seconds', () => {
    // 18h 59m 48s — the figure the prototype's own ticker shows.
    expect(remainingOf(18 * 3600 + 59 * 60 + 48)).toEqual({
      days: '00',
      hours: '18',
      minutes: '59',
      seconds: '48',
    });
  });

  it('pads every field to two digits, so the bar does not jump as they change', () => {
    expect(remainingOf(5)).toEqual({ days: '00', hours: '00', minutes: '00', seconds: '05' });
  });

  it('carries days past the first one', () => {
    expect(remainingOf(3 * 86400 + 3600)).toMatchObject({ days: '03', hours: '01' });
  });
});

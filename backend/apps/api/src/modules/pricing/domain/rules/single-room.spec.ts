import { describe, expect, it } from 'vitest';

import { singleRoomsFor, singleSupplementOf, type SingleRoomRule } from './single-room.js';

const RULE: SingleRoomRule = { amountMinor: 24_000 };

describe('singleRoomsFor', () => {
  it('charges the rooms asked for', () => {
    expect(singleRoomsFor(1, 2, RULE)).toBe(1);
  });

  it('charges none when nobody is alone', () => {
    expect(singleRoomsFor(0, 2, RULE)).toBe(0);
  });

  it('never charges more rooms than there are adults', () => {
    expect(singleRoomsFor(5, 2, RULE)).toBe(2);
  });

  it('never goes negative', () => {
    expect(singleRoomsFor(-1, 2, RULE)).toBe(0);
  });

  it('charges nothing on a programme with no single-room rule', () => {
    expect(singleRoomsFor(2, 2, null)).toBe(0);
  });
});

describe('singleSupplementOf', () => {
  it('is the amount per room', () => {
    expect(singleSupplementOf(2, RULE)).toBe(48_000);
  });

  it('is nothing without a rule', () => {
    expect(singleSupplementOf(2, null)).toBe(0);
  });
});

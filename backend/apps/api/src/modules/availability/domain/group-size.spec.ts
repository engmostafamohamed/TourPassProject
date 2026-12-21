import { describe, expect, it } from 'vitest';

import {
  FALLBACK_MAX_PAX,
  dateHasRoomFor,
  groupLimitsOf,
  groupSizeProblem,
  largestGroupFor,
  type GroupLimits,
} from './group-size.js';

/** What all twelve seeded programmes carry: 1 to 12 travellers, on 16 seats. */
const seeded: GroupLimits = { minPax: 1, maxPax: 12 };

describe('groupSizeProblem', () => {
  it('TP-42 allows a group inside the limits', () => {
    expect(groupSizeProblem(seeded, 1)).toBeNull();
    expect(groupSizeProblem(seeded, 7)).toBeNull();
    expect(groupSizeProblem(seeded, 12)).toBeNull();
  });

  it('TP-42 refuses a group below the trip minimum', () => {
    expect(groupSizeProblem({ minPax: 4, maxPax: 12 }, 3)).toBe('below_minimum');
  });

  it('TP-42 refuses a group above the booking maximum', () => {
    expect(groupSizeProblem(seeded, 13)).toBe('above_maximum');
  });

  it('TP-42 allows exactly the minimum and exactly the maximum', () => {
    expect(groupSizeProblem({ minPax: 4, maxPax: 12 }, 4)).toBeNull();
    expect(groupSizeProblem({ minPax: 4, maxPax: 12 }, 12)).toBeNull();
  });

  it('TP-42 refuses nobody at all on a trip that needs at least one', () => {
    expect(groupSizeProblem(seeded, 0)).toBe('below_minimum');
  });

  it('TP-42 reports the minimum first when a group is somehow outside both', () => {
    // Only reachable from a programme saved with maxPax below minPax, which the admin should
    // refuse. The minimum is the more useful of the two to say out loud.
    expect(groupSizeProblem({ minPax: 6, maxPax: 4 }, 2)).toBe('below_minimum');
  });
});

describe('largestGroupFor', () => {
  it('TP-42 is the booking maximum while seats are plentiful', () => {
    expect(largestGroupFor(seeded, 16)).toBe(12);
  });

  it('TP-42 is the seats left once they fall below the maximum', () => {
    expect(largestGroupFor(seeded, 3)).toBe(3);
  });

  it('TP-42 is nothing on a full date', () => {
    expect(largestGroupFor(seeded, 0)).toBe(0);
  });

  it('TP-42 never offers a negative number of places on an oversold date', () => {
    expect(largestGroupFor(seeded, -2)).toBe(0);
  });
});

describe('dateHasRoomFor', () => {
  it('TP-42 has room for a group the seats can take', () => {
    expect(dateHasRoomFor(seeded, 9, 4)).toBe(true);
    expect(dateHasRoomFor(seeded, 4, 4)).toBe(true);
  });

  it('TP-42 has no room for a group larger than the seats left', () => {
    expect(dateHasRoomFor(seeded, 3, 4)).toBe(false);
  });

  it('TP-42 has no room for a group over the booking maximum, however many seats are free', () => {
    expect(dateHasRoomFor(seeded, 16, 13)).toBe(false);
  });

  it('TP-42 has no room on a full date', () => {
    expect(dateHasRoomFor(seeded, 0, 1)).toBe(false);
  });

  it('TP-42 has no room for nobody: a booking for zero travellers is not a booking', () => {
    expect(dateHasRoomFor(seeded, 16, 0)).toBe(false);
  });

  it('TP-42 ignores the trip minimum, which is not about this date', () => {
    // A group of two on a trip that needs four fits the coach perfectly well. What stops them
    // is `groupSizeProblem`, and saying "full" here would send them to the next date instead.
    expect(dateHasRoomFor({ minPax: 4, maxPax: 12 }, 16, 2)).toBe(true);
  });
});

describe('TP-453 the limits a programme sells under', () => {
  it('reads them off the schedule row', () => {
    expect(groupLimitsOf({ minPax: 4, maxPax: 16 })).toEqual({ minPax: 4, maxPax: 16 });
  });

  it("falls back to 1 and 12 with no schedule, as the prototype's + buttons do", () => {
    expect(groupLimitsOf(null)).toEqual({ minPax: 1, maxPax: FALLBACK_MAX_PAX });
    expect(FALLBACK_MAX_PAX).toBe(12);
  });

  it('is the one place both readers get them from', () => {
    // The departures list reported `groupProblem` from these and the booking endpoint enforced
    // nothing at all, so a party of twenty was told it did not fit and could book anyway.
    const limits = groupLimitsOf({ minPax: 2, maxPax: 12 });

    expect(groupSizeProblem(limits, 20)).toBe('above_maximum');
    expect(groupSizeProblem(limits, 1)).toBe('below_minimum');
  });
});

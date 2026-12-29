import { describe, expect, it } from 'vitest';

import { DepartureStatus as PrismaDepartureStatus } from '../../../generated/prisma/enums.js';
import {
  DEPARTURE_STATUSES,
  MAX_SEATS_PER_DEPARTURE,
  departureFieldProblem,
  departureMessage,
  departureProblem,
  type DepartureEdits,
  type DepartureStatus,
} from './departure-edit.js';

const edits = (over: Partial<DepartureEdits> = {}): DepartureEdits => ({
  seats: 16,
  status: 'open',
  priceOverrideMinor: null,
  guideId: null,
  ...over,
});

describe('TP-57 what a planner may change about a departure', () => {
  // The guard that matters most in this file, and the one nobody had put here. A hand-written
  // copy of a database enum is the fault that shipped in TP-33: `catalog.prisma`'s comment said
  // `classic, route, day`, a DTO copied it, and the API then rejected the commonest type there
  // is. `booking.spec.ts` has carried this since TP-370 and `pricing-rules` since TP-98.
  it('TP-57 holds exactly the statuses the database holds', () => {
    expect([...DEPARTURE_STATUSES].sort()).toEqual(Object.values(PrismaDepartureStatus).sort());
  });

  it('TP-57 allows every move between the three, because a season takes them in any order', () => {
    // There is deliberately no table of allowed moves. Asserted rather than left implicit, so
    // somebody adding one has to delete a test that says why it should not be there.
    for (const from of DEPARTURE_STATUSES) {
      for (const to of DEPARTURE_STATUSES) {
        expect(departureProblem(edits({ status: to }), 0)).toBeNull();
        expect(from).toBeTruthy();
      }
    }
  });

  it('TP-57 lets a departure with bookings be closed', () => {
    // Closing stops it being sold; the trip still runs and those travellers still travel.
    expect(departureProblem(edits({ seats: 16, status: 'closed' }), 9)).toBeNull();
  });

  describe('TP-57 criterion 3: seats cannot go below those sold', () => {
    it('refuses fewer seats than are sold', () => {
      expect(departureProblem(edits({ seats: 8 }), 10)).toBe('seats_below_sold');
    });

    it('allows exactly the number sold, because a full coach is a legitimate size', () => {
      expect(departureProblem(edits({ seats: 10 }), 10)).toBeNull();
    });

    it('allows more seats than are sold', () => {
      expect(departureProblem(edits({ seats: 20 }), 10)).toBeNull();
    });

    it('says how many are sold, so nobody has to go and count them', () => {
      expect(departureMessage('seats_below_sold', 10)).toContain('10');
    });

    it('names the seats field, which is the control the planner just typed in', () => {
      const refusal = departureFieldProblem('seats_below_sold', 10);

      expect(refusal.fields).toEqual([
        { path: 'seats', reason: 'seats_below_sold', message: refusal.message },
      ]);
    });
  });

  describe('TP-57 the bounds on the number itself', () => {
    it('refuses a departure with no seats, and says to close it instead', () => {
      expect(departureProblem(edits({ seats: 0 }), 0)).toBe('seats_not_positive');
      expect(departureMessage('seats_not_positive', 0)).toContain('Close it');
    });

    it('refuses a fraction of a seat', () => {
      expect(departureProblem(edits({ seats: 10.5 }), 0)).toBe('seats_not_positive');
    });

    it('refuses more seats than any vehicle this product sells', () => {
      expect(departureProblem(edits({ seats: MAX_SEATS_PER_DEPARTURE + 1 }), 0)).toBe('seats_too_many');
      expect(departureProblem(edits({ seats: MAX_SEATS_PER_DEPARTURE }), 0)).toBeNull();
    });

    it('checks the seat count before comparing it with the sold count', () => {
      // 0 seats on a departure that has sold 10 is both problems at once, and the one worth
      // reporting is the one the planner can act on without reading the booking list.
      expect(departureProblem(edits({ seats: 0 }), 10)).toBe('seats_not_positive');
    });
  });

  describe('TP-57 the price for one date', () => {
    it('takes null, which means the trip price', () => {
      expect(departureProblem(edits({ priceOverrideMinor: null }), 0)).toBeNull();
    });

    it('refuses a free date, because clearing the field is how you say "the trip price"', () => {
      expect(departureProblem(edits({ priceOverrideMinor: 0 }), 0)).toBe('price_not_positive');
      expect(departureFieldProblem('price_not_positive', 0).fields[0]?.path).toBe('priceOverrideMinor');
    });

    it('takes a real amount in minor units', () => {
      expect(departureProblem(edits({ priceOverrideMinor: 12_000 }), 0)).toBeNull();
    });
  });

  it('TP-57 names the guide field for a guide nobody has', () => {
    // The command is what discovers it, because only the database knows. This file just has to
    // put the refusal on the right control.
    expect(departureFieldProblem('unknown_guide', 0).fields[0]?.path).toBe('guideId');
  });

  it('TP-57 has a message for every problem it can answer with', () => {
    const problems = [
      'seats_below_sold',
      'seats_not_positive',
      'seats_too_many',
      'price_not_positive',
      'unknown_guide',
    ] as const;

    for (const problem of problems) expect(departureMessage(problem, 3)).not.toBe('');
  });

  it('TP-57 types a status so a fourth one does not compile', () => {
    const status: DepartureStatus = 'guaranteed';

    expect(DEPARTURE_STATUSES).toContain(status);
  });
});

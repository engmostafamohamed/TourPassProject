import { describe, expect, it } from 'vitest';

import { openingGroup, seatsFor } from './group';

describe('seatsFor', () => {
  it('TP-42 counts the adults', () => {
    expect(seatsFor({ adults: 3, children: 0, infants: 0, singleRooms: 0 })).toBe(3);
  });

  it('TP-42 counts a child, who takes a seat whether or not they are charged for one', () => {
    // The quote zeroes a child on a programme with no child rule (D43), and all twelve seeded
    // programmes are such a programme. An unpaid child still sits somewhere, so the seat is
    // asked for. This is the whole reason the function exists rather than reading `quote.pax`.
    expect(seatsFor({ adults: 2, children: 2, infants: 0, singleRooms: 0 })).toBe(4);
  });

  it('TP-42 does not count a baby, who travels on a lap', () => {
    expect(seatsFor({ adults: 2, children: 0, infants: 2, singleRooms: 0 })).toBe(2);
  });

  it('TP-42 does not count a single room, which is a room and not a person', () => {
    expect(seatsFor({ adults: 2, children: 0, infants: 0, singleRooms: 2 })).toBe(2);
  });
});

describe('openingGroup', () => {
  it("TP-42 opens on two adults, as the prototype's form does", () => {
    expect(openingGroup({ minPax: 1, maxPax: 12 })).toEqual({
      adults: 2,
      children: 0,
      infants: 0,
      singleRooms: 0,
    });
  });

  it('TP-42 opens at the trip minimum when that is more than two', () => {
    // Otherwise the form greets a visitor with "this trip needs at least four travellers"
    // before they have touched anything.
    expect(openingGroup({ minPax: 4, maxPax: 12 }).adults).toBe(4);
  });

  it('TP-42 opens at the maximum on a trip that will not take two', () => {
    expect(openingGroup({ minPax: 1, maxPax: 1 }).adults).toBe(1);
  });
});

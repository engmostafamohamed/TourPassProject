import { describe, expect, it } from 'vitest';

import { WaitlistStatus as PrismaWaitlistStatus } from '../../../generated/prisma/enums.js';
import type { GroupLimits } from './group-size.js';
import { WAITLIST_STATUSES, alreadyWaiting, waitlistJoinProblem } from './waitlist.js';

const limits: GroupLimits = { minPax: 1, maxPax: 12 };

/** A date with room, open and inside its cut-off — the case every test below varies one field of. */
const open = { bookable: true, status: 'open' as const, seatsLeft: 8, limits, pax: 2 };

describe('WAITLIST_STATUSES', () => {
  // The guard that matters most in this file. The list is hand-written so the domain reads
  // without a database, and this is what stops it drifting from the column it describes.
  it('TP-47 is exactly the WaitlistStatus enum the database has', () => {
    expect([...WAITLIST_STATUSES].sort()).toEqual(Object.values(PrismaWaitlistStatus).sort());
  });
});

describe('waitlistJoinProblem', () => {
  it('TP-47 refuses a party that has room, because the answer is to book', () => {
    expect(waitlistJoinProblem(open)).toBe('seats_available');
  });

  it('TP-47 accepts a party that does not fit, although the date is not empty', () => {
    // The whole reason this file exists: four people, two seats. The prototype offers this
    // family nothing at all — its form opens only on a date with no seats whatsoever.
    expect(waitlistJoinProblem({ ...open, seatsLeft: 2, pax: 4 })).toBeNull();
  });

  it('TP-47 accepts anybody on a date with no seats left', () => {
    expect(waitlistJoinProblem({ ...open, seatsLeft: 0, pax: 1 })).toBeNull();
  });

  it('TP-47 refuses a closed date before saying anything about seats', () => {
    // **A closed date with room left** is the only case that proves the order, and the first
    // version of this test used a closed date with no seats — where the seats check is false
    // anyway, so swapping the two lines passed. Here both would fire, and the one reported must
    // be the closed date: a visitor told "there is room, go and book" about a departure past its
    // cut-off is sent to a form that will refuse them.
    expect(waitlistJoinProblem({ ...open, seatsLeft: 8, status: 'closed' })).toBe('date_closed');
    expect(waitlistJoinProblem({ ...open, seatsLeft: 8, bookable: false })).toBe('date_closed');
  });

  it('TP-47 refuses a full date that is also past its cut-off', () => {
    expect(waitlistJoinProblem({ ...open, seatsLeft: 0, bookable: false })).toBe('date_closed');
  });

  it('TP-47 reads the booking ceiling, not only the seats', () => {
    // 20 seats free and a booking maximum of 12: a party of 13 cannot book this date however
    // empty it is, so it is one the waitlist is for. `largestGroupFor` is what decides, and a
    // rule that compared `seatsLeft` alone would send them away.
    expect(waitlistJoinProblem({ ...open, seatsLeft: 20, pax: 13 })).toBeNull();
    expect(waitlistJoinProblem({ ...open, seatsLeft: 20, pax: 12 })).toBe('seats_available');
  });

  it('TP-47 treats a guaranteed departure like an open one', () => {
    // `guaranteed` says the trip runs whatever happens; it says nothing about room.
    expect(waitlistJoinProblem({ ...open, status: 'guaranteed', seatsLeft: 0 })).toBeNull();
    expect(waitlistJoinProblem({ ...open, status: 'guaranteed' })).toBe('seats_available');
  });
});

describe('alreadyWaiting', () => {
  it('TP-47 blocks a second entry for somebody waiting, offered or booked', () => {
    expect(alreadyWaiting('waiting')).toBe(true);
    expect(alreadyWaiting('offered')).toBe(true);
    expect(alreadyWaiting('booked')).toBe(true);
  });

  it('TP-47 lets somebody who stopped waiting come back', () => {
    expect(alreadyWaiting('expired')).toBe(false);
    expect(alreadyWaiting('removed')).toBe(false);
  });

  it('TP-47 names exactly two statuses as no longer waiting', () => {
    // Asserted as the whole set rather than one status at a time, so a sixth status added to the
    // enum fails here instead of quietly falling through as "not waiting" — which would hand
    // somebody a second row on the same departure the unique index then refuses with a 500.
    expect(WAITLIST_STATUSES.filter((status) => !alreadyWaiting(status))).toEqual(['expired', 'removed']);
  });
});

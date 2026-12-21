import { describe, expect, it } from 'vitest';

import { TravellerAgeGroup } from '../../../generated/prisma/enums.js';
import {
  AGE_GROUPS,
  countByAgeGroup,
  leadTravellerProblem,
  openingParty,
  partyProblem,
  seatsFor,
  type LeadTraveller,
  type PartyCount,
  type Traveller,
} from './travellers.js';

const lead = (over: Partial<LeadTraveller> = {}): LeadTraveller => ({
  fullName: 'Sarah Whitfield',
  email: 'sarah@example.com',
  phone: '+201001234567',
  ...over,
});

const adult = (fullName = 'Sarah Whitfield'): Traveller => ({ fullName, ageGroup: 'adult' });
const child = (fullName = 'Tom Whitfield'): Traveller => ({ fullName, ageGroup: 'child' });
const baby = (fullName = 'Ada Whitfield'): Traveller => ({ fullName, ageGroup: 'infant' });
const party = (over: Partial<PartyCount> = {}): PartyCount => ({
  adults: 2,
  children: 0,
  infants: 0,
  ...over,
});

describe('the age groups', () => {
  it('TP-44 holds exactly the age groups the database holds', () => {
    // The `TP-370` guard. A domain file that copies a database enum drifts from it silently —
    // `TP-33` found a DTO rejecting the commonest programme type there is for exactly this.
    expect([...AGE_GROUPS].sort()).toEqual(Object.values(TravellerAgeGroup).sort());
  });
});

describe('leadTravellerProblem', () => {
  it('TP-44 accepts a lead traveller with a name and an address', () => {
    expect(leadTravellerProblem(lead())).toBeNull();
  });

  it('TP-44 requires a name', () => {
    expect(leadTravellerProblem(lead({ fullName: '' }))).toBe('lead_name_missing');
    expect(leadTravellerProblem(lead({ fullName: '   ' }))).toBe('lead_name_missing');
  });

  it('TP-44 accepts a one-word name, because people have them', () => {
    // A rule demanding two words refuses anyone with one name, and refuses "Ng" twice over.
    expect(leadTravellerProblem(lead({ fullName: 'Ng' }))).toBeNull();
  });

  it.each(['sarah', 'sarah@', '@example.com', 'sarah@example', 'sarah @example.com'])(
    'TP-44 refuses %s as an address',
    (email) => {
      expect(leadTravellerProblem(lead({ email }))).toBe('lead_email_invalid');
    },
  );

  it('TP-44 does not judge the phone: one rule for a number, and it lives with the customer', () => {
    // Two opinions about what a number is would be two answers to "is this the same person".
    expect(leadTravellerProblem(lead({ phone: 'not a number at all' }))).toBeNull();
  });
});

describe('partyProblem', () => {
  it('TP-44 accepts a party that matches the quote', () => {
    expect(partyProblem([adult(), adult('Mark Whitfield')], party())).toBeNull();
  });

  it('TP-44 requires every traveller to be named, not just the lead', () => {
    // This is the criterion the prototype does not meet: it fills the rest in as "Traveller 2".
    expect(partyProblem([adult(), adult('')], party())).toBe('traveller_name_missing');
  });

  it('TP-44 refuses a party of the wrong size', () => {
    expect(partyProblem([adult()], party())).toBe('party_size_wrong');
    expect(partyProblem([adult(), adult('Mark'), adult('Ann')], party())).toBe('party_size_wrong');
  });

  it('TP-44 counts an infant, who takes no seat but is still coming', () => {
    const expected = party({ adults: 2, infants: 1 });

    expect(partyProblem([adult(), adult('Mark'), baby()], expected)).toBeNull();
  });

  it('TP-44 refuses a party of the right size whose age groups do not match the quote', () => {
    // The one worth having. Three adults where the quote priced two adults and a child adds up
    // to three seats and the wrong money, and nothing further down would notice.
    const expected = party({ adults: 2, children: 1 });

    expect(partyProblem([adult(), adult('Mark'), adult('Ann')], expected)).toBe('age_groups_do_not_match');
  });

  it('TP-44 refuses a child sent where an infant was priced', () => {
    const expected = party({ adults: 1, infants: 1 });

    expect(partyProblem([adult(), child()], expected)).toBe('age_groups_do_not_match');
  });
});

describe('countByAgeGroup', () => {
  it('TP-44 counts each group', () => {
    expect(countByAgeGroup([adult(), adult('Mark'), child(), baby()])).toEqual({
      adults: 2,
      children: 1,
      infants: 1,
    });
  });
});

describe('openingParty', () => {
  it('TP-44 puts the lead traveller first, already named', () => {
    const rows = openingParty({ fullName: 'Sarah Whitfield' }, party({ adults: 2 }));

    expect(rows[0]).toEqual({ fullName: 'Sarah Whitfield', ageGroup: 'adult' });
  });

  it('TP-44 leaves everybody else blank rather than inventing a name', () => {
    // "Traveller 2" is what the prototype ships, and a name nobody typed is a name nobody checked.
    const rows = openingParty({ fullName: 'Sarah Whitfield' }, party({ adults: 3 }));

    expect(rows.slice(1).every((row) => row.fullName === '')).toBe(true);
  });

  it('TP-44 makes one row per traveller, in age-group order', () => {
    const rows = openingParty({ fullName: 'Sarah' }, party({ adults: 2, children: 1, infants: 1 }));

    expect(rows.map((row) => row.ageGroup)).toEqual(['adult', 'adult', 'child', 'infant']);
  });

  it('TP-44 opens a party the quote would accept', () => {
    const expected = party({ adults: 2, children: 1, infants: 1 });
    const rows = openingParty({ fullName: 'Sarah' }, expected);

    // Only the names are missing, which is exactly what the form is for.
    expect(countByAgeGroup(rows)).toEqual(expected);
    expect(partyProblem(rows, expected)).toBe('traveller_name_missing');
  });
});

describe('TP-453 how many seats a party takes', () => {
  it('counts the adults', () => {
    expect(seatsFor({ adults: 3, children: 0 })).toBe(3);
  });

  it('counts a child, charged or not — the decision of D48', () => {
    // None of the twelve seeded programmes configures a child rule, so `quote.pax` is 2 for this
    // family and the coach still has to carry four people.
    expect(seatsFor({ adults: 2, children: 2 })).toBe(4);
  });

  it('agrees with the website, which has said so since TP-42', () => {
    // frontend/apps/website/src/features/booking/group.ts exports its own `seatsFor` with the
    // same rule. The website asked for four seats and the API took two; this is the end that
    // was wrong.
    expect(seatsFor({ adults: 2, children: 2 })).toBe(2 + 2);
  });

  it('leaves an infant out: a baby travels on a lap', () => {
    expect(seatsFor({ adults: 2, children: 0, infants: 2 } as never)).toBe(2);
  });

  it('never returns a negative seat count', () => {
    expect(seatsFor({ adults: -4, children: -1 })).toBe(0);
  });

  it('is zero for nobody', () => {
    expect(seatsFor({ adults: 0, children: 0 })).toBe(0);
  });
});

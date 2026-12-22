import { describe, expect, it } from 'vitest';

import {
  keepNames,
  leadMessages,
  openingParty,
  partyIsReady,
  phoneMessage,
  unnamedTravellers,
  type Lead,
  type Traveller,
} from './travellers';

const lead = (over: Partial<Lead> = {}): Lead => ({
  fullName: 'Sarah Whitfield',
  email: 'sarah@example.com',
  phone: '01001234567',
  ...over,
});

describe('phoneMessage', () => {
  it.each(['01001234567', '1001234567', '+201001234567', '00201001234567', '010 0123 4567'])(
    'TP-44 accepts %s',
    (value) => {
      expect(phoneMessage(value)).toBeNull();
    },
  );

  it('TP-44 accepts an international number, as the API does', () => {
    expect(phoneMessage('+447700900123')).toBeNull();
  });

  it("TP-39 names the prototype's own sentence rather than writing it", () => {
    // The rule returns a key and the page turns it into a sentence; `messages.spec.ts` is what
    // proves the key exists in both languages. A rule that carried its own English could never
    // have been read in Arabic.
    expect(phoneMessage('0100123456')).toBe('phoneEgyptian');
  });

  it('TP-44 asks for the number rather than leaving the field silent', () => {
    expect(phoneMessage('')).toBe('phoneRequired');
  });

  it('TP-44 tells a number that is no number at all from one in the wrong country', () => {
    // Two different refusals: `+1 234` is too short to be anybody's number, while `0100123456`
    // is nine digits where Egypt wants ten. One sentence for both would help neither.
    expect(phoneMessage('+1234')).toBe('phoneNotANumber');
  });
});

describe('leadMessages', () => {
  it('TP-44 says nothing when the lead traveller is complete', () => {
    expect(leadMessages(lead())).toEqual({});
  });

  it('TP-44 names each field that is wrong, so the page can put the message under it', () => {
    const messages = leadMessages(lead({ fullName: '', email: 'sarah', phone: '0100' }));

    expect(messages.fullName).toBe('nameRequired');
    expect(messages.email).toBe('emailRequired');
    expect(messages.phone).toBe('phoneEgyptian');
  });
});

describe('unnamedTravellers', () => {
  it('TP-44 finds the rows still waiting for a name', () => {
    const party: Traveller[] = [
      { fullName: 'Sarah', ageGroup: 'adult' },
      { fullName: '', ageGroup: 'adult' },
      { fullName: '  ', ageGroup: 'child' },
    ];

    expect(unnamedTravellers(party)).toEqual([1, 2]);
  });
});

describe('openingParty', () => {
  it('TP-44 names the lead traveller and leaves the rest blank', () => {
    const rows = openingParty('Sarah Whitfield', { adults: 3, children: 0, infants: 0 });

    expect(rows[0]?.fullName).toBe('Sarah Whitfield');
    expect(rows.slice(1).every((row) => row.fullName === '')).toBe(true);
  });

  it('TP-44 makes one row per traveller, in age-group order', () => {
    const rows = openingParty('Sarah', { adults: 2, children: 1, infants: 1 });

    expect(rows.map((row) => row.ageGroup)).toEqual(['adult', 'adult', 'child', 'infant']);
  });
});

describe('partyIsReady', () => {
  it('TP-44 is false until every traveller has a name', () => {
    const rows = openingParty('Sarah Whitfield', { adults: 2, children: 0, infants: 0 });

    expect(partyIsReady(lead(), rows)).toBe(false);

    rows[1] = { fullName: 'Mark Whitfield', ageGroup: 'adult' };
    expect(partyIsReady(lead(), rows)).toBe(true);
  });

  it('TP-44 is false while the lead traveller has anything wrong', () => {
    const rows = [{ fullName: 'Sarah', ageGroup: 'adult' as const }];

    expect(partyIsReady(lead({ email: 'sarah' }), rows)).toBe(false);
  });
});

describe('keepNames', () => {
  const named = (fullName: string, ageGroup: Traveller['ageGroup'] = 'adult'): Traveller => ({
    fullName,
    ageGroup,
  });

  it('TP-44 keeps the names already typed when a traveller is added', () => {
    // The point of the function. Raising the adults from two to three must not blank the two
    // names somebody has just entered.
    const before = [named('Sarah'), named('Mark')];
    const after = openingParty('Sarah', { adults: 3, children: 0, infants: 0 });

    expect(keepNames(before, after).map((row) => row.fullName)).toEqual(['Sarah', 'Mark', '']);
  });

  it('TP-44 keeps the names when a traveller is removed', () => {
    const before = [named('Sarah'), named('Mark'), named('Ann')];
    const after = openingParty('Sarah', { adults: 2, children: 0, infants: 0 });

    expect(keepNames(before, after).map((row) => row.fullName)).toEqual(['Sarah', 'Mark']);
  });

  it('TP-44 never shuffles a name onto a row of another age group', () => {
    // A child's name landing on an adult row is worse than a blank: it is wrong and it looks
    // filled in.
    const before = [named('Sarah'), named('Tom', 'child')];
    const after = openingParty('Sarah', { adults: 2, children: 0, infants: 0 });
    const rows = keepNames(before, after);

    expect(rows.map((row) => row.fullName)).toEqual(['Sarah', '']);
    expect(rows.every((row) => row.ageGroup === 'adult')).toBe(true);
  });

  it('TP-44 keeps each group in its own order', () => {
    const before = [named('Sarah'), named('Mark'), named('Tom', 'child'), named('Ada', 'infant')];
    const after = openingParty('Sarah', { adults: 2, children: 1, infants: 1 });

    expect(keepNames(before, after).map((row) => row.fullName)).toEqual(['Sarah', 'Mark', 'Tom', 'Ada']);
  });
});

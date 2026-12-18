import { describe, expect, it } from 'vitest';

import { BOOKING_REF, REFS_PER_PROGRAMME, bookingRefFor, refPrefixFor } from './booking-ref.js';

describe('refPrefixFor', () => {
  it.each([
    ['abusimbel', 'ABUS'],
    ['alexandria2', 'ALEX'],
    ['eg11', 'EG11'],
    ['cairo4', 'CAIR'],
  ])('TP-41 takes four characters of %s as %s', (slug, prefix) => {
    expect(refPrefixFor(slug)).toBe(prefix);
  });

  it('TP-41 matches the references already in the seed', () => {
    // `TP-ABUS-2640` and `TP-ALEX-2658` are real rows. A new booking on the same programme has
    // to be recognisably the same kind of thing.
    expect(refPrefixFor('abusimbel')).toBe('ABUS');
  });

  it('TP-41 drops a hyphen rather than letting it into the shape', () => {
    // `TP-AB-C-1234` would break every reader of the format, including this module's own regex.
    expect(refPrefixFor('ab-cdef')).toBe('ABCD');
  });

  it('TP-41 falls back to TRIP for a slug with nothing usable in it', () => {
    expect(refPrefixFor('---')).toBe('TRIP');
    expect(refPrefixFor('')).toBe('TRIP');
  });

  it('TP-41 takes a short slug whole', () => {
    expect(refPrefixFor('eg')).toBe('EG');
  });
});

describe('bookingRefFor', () => {
  it('TP-41 makes a reference of the shape the issue names', () => {
    expect(bookingRefFor('eg11', () => 0.5)).toMatch(BOOKING_REF);
  });

  it('TP-41 never produces fewer or more than four digits', () => {
    // The ends of the range, which is where an off-by-one would show.
    expect(bookingRefFor('eg11', () => 0)).toBe('TP-EG11-1000');
    expect(bookingRefFor('eg11', () => 0.999_999_9)).toBe('TP-EG11-9999');
  });

  it('TP-41 is random, not a running count', () => {
    // The prototype uses `3200 + bookings.length`, which tells anybody who books how many
    // bookings TourPass has ever taken, and gives two simultaneous bookings the same reference.
    const refs = new Set(Array.from({ length: 200 }, () => bookingRefFor('eg11')));

    expect(refs.size).toBeGreaterThan(150);
  });

  it('TP-41 stays inside the shape for every slug it is given', () => {
    for (const slug of ['eg11', 'ab-cdef', '---', 'a', 'luxaswan5']) {
      expect(bookingRefFor(slug)).toMatch(BOOKING_REF);
    }
  });

  it('TP-41 says how many references a programme has, because it is few', () => {
    expect(REFS_PER_PROGRAMME).toBe(9_000);
  });
});

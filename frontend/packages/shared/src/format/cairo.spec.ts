import { describe, expect, it } from 'vitest';

import { cairoInstant, cairoLocalValue, cairoOffset } from './cairo';

describe('TP-59 Cairo wall-clock time', () => {
  it('TP-59 reads the offset at the instant, not from a constant', () => {
    // The whole reason this is a function. Egypt went back to summer time in 2023, so January and
    // July are two different offsets and a constant is right for half the year.
    expect(cairoOffset(new Date('2027-01-15T12:00:00Z'))).toBe('+02:00');
    expect(cairoOffset(new Date('2027-07-15T12:00:00Z'))).toBe('+03:00');
  });

  it('TP-59 answers +00:00 for a date that is not one, rather than a plausible guess', () => {
    expect(cairoOffset(new Date('not a date'))).toBe('+00:00');
  });

  it('TP-59 reads a schedule picker as Cairo time and not as UTC', () => {
    // 09:00 in Cairo in January is 07:00 UTC. Read as UTC it would publish two hours early.
    expect(cairoInstant('2027-01-15T09:00')).toBe('2027-01-15T07:00:00.000Z');
  });

  it('TP-59 uses the offset of the time being named, not of today', () => {
    // Somebody scheduling a July launch from a desk in January has to get July's offset: 09:00
    // Cairo is 06:00 UTC in summer and 07:00 in winter.
    expect(cairoInstant('2027-07-15T09:00')).toBe('2027-07-15T06:00:00.000Z');
  });

  it('TP-59 answers null for an empty or unparseable control', () => {
    expect(cairoInstant('')).toBeNull();
    expect(cairoInstant('   ')).toBeNull();
    expect(cairoInstant('tomorrow at nine')).toBeNull();
  });

  it('TP-59 fills the control back in with the hour its reader scheduled', () => {
    // Not a slice of the ISO string, which is UTC: that would show 07:00 for a 09:00 launch.
    expect(cairoLocalValue('2027-01-15T07:00:00.000Z')).toBe('2027-01-15T09:00');
    expect(cairoLocalValue('2027-07-15T06:00:00.000Z')).toBe('2027-07-15T09:00');
  });

  it('TP-59 writes midnight as 00:00, which is what the control takes', () => {
    expect(cairoLocalValue('2027-01-14T22:00:00.000Z')).toBe('2027-01-15T00:00');
  });

  it('TP-59 round-trips a picked time through the API and back', () => {
    // The pair is each other's inverse, which is the property a shared link and a reopened form
    // both depend on (`TP-75`'s own argument for keeping them together).
    for (const local of ['2027-01-15T09:00', '2027-07-15T09:00', '2027-03-28T13:45']) {
      const instant = cairoInstant(local);

      expect(instant, local).not.toBeNull();
      expect(cairoLocalValue(instant as string), local).toBe(local);
    }
  });

  it('TP-59 answers an empty string for an instant that is not one', () => {
    expect(cairoLocalValue('')).toBe('');
    expect(cairoLocalValue('not an instant')).toBe('');
  });
});

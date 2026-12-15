import { describe, expect, it } from 'vitest';

import { normalizeEmail } from './email.js';

describe('normalizeEmail', () => {
  it('lower-cases, so one address is one account', () => {
    expect(normalizeEmail('Nour@Example.com')).toBe('nour@example.com');
    expect(normalizeEmail('NOUR@EXAMPLE.COM')).toBe('nour@example.com');
  });

  it('trims what a browser autofill or a paste leaves behind', () => {
    expect(normalizeEmail('  nour@example.com \n')).toBe('nour@example.com');
  });

  it("leaves the local part's own structure alone", () => {
    // One provider's conventions are not every provider's. `a.b@` and `ab@` may be the same
    // inbox at Gmail and are two different people elsewhere.
    expect(normalizeEmail('no.ur+trips@example.com')).toBe('no.ur+trips@example.com');
  });
});

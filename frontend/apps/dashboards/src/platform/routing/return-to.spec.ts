import { describe, expect, it } from 'vitest';

import { HOME_PATH, SIGN_IN_PATH, returnTo, signInPathFor } from './return-to.js';

/**
 * `TP-272`. The named test the issue's automated-test sub-task asks for.
 *
 * The second block is the one that matters: a sign-in form that honours any destination its
 * query string names is an open redirect, which is a phishing link with a real address bar.
 */

describe('TP-272: remembering where somebody was headed', () => {
  describe('signInPathFor', () => {
    it('carries the page they wanted', () => {
      expect(signInPathFor({ pathname: '/trips/abc' })).toBe('/sign-in?next=%2Ftrips%2Fabc');
    });

    it('keeps the query string, encoded', () => {
      expect(signInPathFor({ pathname: '/trips', search: '?sort=date' })).toBe(
        '/sign-in?next=%2Ftrips%3Fsort%3Ddate',
      );
    });

    it('remembers nothing for the home page, which is where it would go anyway', () => {
      expect(signInPathFor({ pathname: HOME_PATH })).toBe(SIGN_IN_PATH);
    });

    it('does not remember the sign-in page itself', () => {
      // Otherwise signing in returns them to the form they have just filled in.
      expect(signInPathFor({ pathname: SIGN_IN_PATH, search: '?next=%2Ftrips' })).toBe(SIGN_IN_PATH);
    });
  });

  describe('returnTo', () => {
    it('gives back the remembered path', () => {
      expect(returnTo('?next=%2Ftrips%2Fabc')).toBe('/trips/abc');
    });

    it('gives back the remembered path with its own query string', () => {
      expect(returnTo('?next=%2Ftrips%3Fsort%3Ddate')).toBe('/trips?sort=date');
    });

    it('falls back to the home page when nothing was remembered', () => {
      expect(returnTo('')).toBe(HOME_PATH);
      expect(returnTo('?other=1')).toBe(HOME_PATH);
    });

    it.each([
      ['an absolute URL', 'https://evil.example/sign-in'],
      ['a protocol-relative URL', '//evil.example/sign-in'],
      ['a backslash-escaped host', '/\\evil.example'],
      ['a javascript: URL', 'javascript:alert(1)'],
      ['a bare word', 'trips'],
      ['nothing at all', ''],
    ])('refuses %s and sends them home instead', (_what, wanted) => {
      const search = new URLSearchParams({ next: wanted });

      expect(returnTo(search)).toBe(HOME_PATH);
    });
  });
});

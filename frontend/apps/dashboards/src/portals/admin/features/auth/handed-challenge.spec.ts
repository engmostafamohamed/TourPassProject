import { describe, expect, it } from 'vitest';

import { handedChallenge } from './handed-challenge';

/**
 * `TP-54`. What the code screen will believe from the router's state.
 *
 * Its own spec because the answer decides whether a form renders at all, and because the state is
 * the one input here nothing type-checks: `useLocation().state` is `unknown`, and anything at all
 * can be navigated with.
 */
describe('TP-54 the challenge handed to the code step', () => {
  it('reads the token the password step handed over', () => {
    expect(handedChallenge({ challengeToken: 'abc', next: '?next=%2Fbookings' })).toEqual({
      challengeToken: 'abc',
      next: '?next=%2Fbookings',
    });
  });

  it('accepts a challenge with nowhere to go afterwards', () => {
    // The ordinary case: somebody opened `/sign-in` directly, so there is no `?next=`.
    expect(handedChallenge({ challengeToken: 'abc' })).toEqual({ challengeToken: 'abc', next: '' });
  });

  it.each([null, undefined, 'abc', 42, {}, { challengeToken: '' }, { challengeToken: 7 }])(
    'answers null for %j, so the page sends them back to the password',
    (state) => {
      // A reload, a bookmark, or somebody typing `/sign-in/verify`: there is nothing to spend, and
      // a code form that cannot work is worse than a redirect.
      expect(handedChallenge(state)).toBeNull();
    },
  );

  it('ignores a destination that is not a string rather than carrying it', () => {
    expect(handedChallenge({ challengeToken: 'abc', next: 12 })).toEqual({
      challengeToken: 'abc',
      next: '',
    });
  });
});

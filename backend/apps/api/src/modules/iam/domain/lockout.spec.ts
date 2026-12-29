import { describe, expect, it } from 'vitest';

import {
  afterFailedSignIn,
  canSignIn,
  MAX_FAILED_SIGN_INS,
  PRISMA_STAFF_STATUSES,
  STAFF_STATUSES,
  triesLeft,
} from './lockout.js';

describe('STAFF_STATUSES', () => {
  it('is exactly what the database can hold', () => {
    // The guard `booking.spec.ts` and `pricing-rules.spec.ts` carry: a fourth status added to
    // `iam.prisma` must fail a test rather than be silently ignored by every rule in this module.
    expect([...STAFF_STATUSES].sort()).toEqual([...PRISMA_STAFF_STATUSES].sort());
  });
});

describe('canSignIn', () => {
  it('is true for an active account and nothing else', () => {
    expect(canSignIn('active')).toBe(true);
    expect(canSignIn('locked')).toBe(false);
    expect(canSignIn('disabled')).toBe(false);
  });
});

describe('afterFailedSignIn', () => {
  it('counts up without locking while there are tries left', () => {
    for (let failed = 0; failed < MAX_FAILED_SIGN_INS - 1; failed++) {
      expect(afterFailedSignIn(failed, 'active')).toEqual({
        failedSignIns: failed + 1,
        status: 'active',
        justLocked: false,
      });
    }
  });

  it('locks on the fifth, which is criterion 2', () => {
    expect(afterFailedSignIn(MAX_FAILED_SIGN_INS - 1, 'active')).toEqual({
      failedSignIns: MAX_FAILED_SIGN_INS,
      status: 'locked',
      justLocked: true,
    });
  });

  it('alerts the owner once, not on every attempt after it', () => {
    // Otherwise a determined attacker turns the alert into a way of flooding the one mailbox that
    // is supposed to notice them.
    const again = afterFailedSignIn(MAX_FAILED_SIGN_INS, 'locked');

    expect(again.status).toBe('locked');
    expect(again.justLocked).toBe(false);
  });

  it('leaves a disabled account disabled', () => {
    // Locking it would say something untrue about why it cannot be used, and TP-72's unlock would
    // then quietly re-employ somebody who was let go.
    expect(afterFailedSignIn(MAX_FAILED_SIGN_INS, 'disabled')).toEqual({
      failedSignIns: MAX_FAILED_SIGN_INS + 1,
      status: 'disabled',
      justLocked: false,
    });
  });

  it('treats a negative count as none, rather than counting up from it', () => {
    expect(afterFailedSignIn(-3, 'active').failedSignIns).toBe(1);
  });
});

describe('triesLeft', () => {
  it('counts down to nought and stops there', () => {
    expect(triesLeft(0)).toBe(MAX_FAILED_SIGN_INS);
    expect(triesLeft(MAX_FAILED_SIGN_INS - 1)).toBe(1);
    expect(triesLeft(MAX_FAILED_SIGN_INS)).toBe(0);
    expect(triesLeft(MAX_FAILED_SIGN_INS + 10)).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';

import { hashInviteToken, INVITE_DAYS, inviteExpiry, inviteProblem, newInviteToken } from './invite.js';

const NOW = new Date('2026-12-29T10:00:00.000Z');

describe('the invite secret', () => {
  it('is long enough that nothing can be guessed, and url-safe', () => {
    const token = newInviteToken();

    // 32 bytes in base64url. It travels in a link, so a `+` or a `/` would be re-encoded by
    // whichever mail client rewrote it and arrive as a different string.
    expect(token).toMatch(/^[\w-]{43}$/u);
  });

  it('is different every time', () => {
    const tokens = new Set(Array.from({ length: 50 }, () => newInviteToken()));
    expect(tokens.size).toBe(50);
  });

  it('is stored as a hash, so the table is not a list of working links', () => {
    const token = newInviteToken();
    const hash = hashInviteToken(token);

    expect(hash).toMatch(/^[\da-f]{64}$/u);
    expect(hash).not.toContain(token);
    expect(hashInviteToken(token)).toBe(hash);
    expect(hashInviteToken(newInviteToken())).not.toBe(hash);
  });
});

describe('how long it lasts', () => {
  it('is a week, counted from when it was sent', () => {
    expect(inviteExpiry(NOW).toISOString()).toBe('2027-01-05T10:00:00.000Z');
    expect(INVITE_DAYS).toBe(7);
  });
});

describe('whether there is anything left to accept', () => {
  const live = { expiresAt: new Date('2026-12-30T10:00:00.000Z'), acceptedAt: null };

  it('says nothing is wrong with a live one', () => {
    expect(inviteProblem(live, NOW)).toBeNull();
  });

  it('refuses one that has been accepted, however long it had left', () => {
    expect(inviteProblem({ ...live, acceptedAt: NOW }, NOW)).toBe('already_used');
  });

  it('refuses one whose week is up', () => {
    const lapsed = { expiresAt: new Date('2026-12-28T10:00:00.000Z'), acceptedAt: null };
    expect(inviteProblem(lapsed, NOW)).toBe('expired');
  });

  it('refuses one expiring on this very instant', () => {
    expect(inviteProblem({ expiresAt: NOW, acceptedAt: null }, NOW)).toBe('expired');
  });

  it('reads used before expired, because used is the more useful thing to know', () => {
    // Somebody whose link has already been accepted has an account; somebody whose link lapsed
    // needs a new one. The caller tells neither apart to the browser, but a log line should.
    const both = { expiresAt: new Date('2026-12-28T10:00:00.000Z'), acceptedAt: NOW };
    expect(inviteProblem(both, NOW)).toBe('already_used');
  });
});

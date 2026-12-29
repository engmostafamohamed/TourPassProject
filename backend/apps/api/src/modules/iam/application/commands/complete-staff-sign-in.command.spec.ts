import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import type { SecretBox } from '../../../../platform/crypto/index.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { RecordAuditCommand } from '../../../audit/index.js';
import { CHALLENGE_MAX_ATTEMPTS, hashChallengeToken } from '../../domain/challenge.js';
import type { StaffStatusName } from '../../domain/lockout.js';
import { newTotpSecret, totpCodeFor } from '../../domain/totp.js';
import { CompleteStaffSignInCommand } from './complete-staff-sign-in.command.js';

interface Calls {
  challengeUpdates: Record<string, unknown>[];
  staffUpdates: Record<string, unknown>[];
  audited: string[];
}

interface ChallengeShape {
  attempts?: number;
  expiresAt?: Date;
  usedAt?: Date | null;
  status?: StaffStatusName;
  twoFactorOn?: boolean;
  secret?: string | null;
  lastTotpStep?: number | null;
}

const SECRET = newTotpSecret();
const TOKEN = 'a-challenge-token';

function commandOver(shape: ChallengeShape | null): {
  command: CompleteStaffSignInCommand;
  calls: Calls;
  seenTokenHash: () => string;
} {
  const calls: Calls = { challengeUpdates: [], staffUpdates: [], audited: [] };
  let seen = '';

  const tx = {
    staffSignInChallenge: {
      update: (args: { data: Record<string, unknown> }) => {
        calls.challengeUpdates.push(args.data);
        return Promise.resolve({});
      },
    },
    staff: {
      update: (args: { data: Record<string, unknown> }) => {
        calls.staffUpdates.push(args.data);
        return Promise.resolve({});
      },
    },
  };

  const row =
    shape === null
      ? null
      : {
          id: 'challenge-1',
          attempts: shape.attempts ?? 0,
          expiresAt: shape.expiresAt ?? new Date(Date.now() + 60_000),
          usedAt: shape.usedAt ?? null,
          staff: {
            id: 'staff-1',
            status: shape.status ?? 'active',
            twoFactorOn: shape.twoFactorOn ?? true,
            totpSecretEncrypted: shape.secret === undefined ? 'v1.encrypted' : shape.secret,
            lastTotpStep: shape.lastTotpStep ?? null,
          },
        };

  const prisma = {
    staffSignInChallenge: {
      findUnique: (args: { where: { tokenHash: string } }) => {
        seen = args.where.tokenHash;
        return Promise.resolve(row);
      },
    },
    $transaction: (work: (client: typeof tx) => Promise<unknown>) => work(tx),
  } as unknown as PrismaService;

  // The box itself is `platform/crypto/secret-box.spec.ts`; here it only has to hand back the
  // secret the code was generated from, so the check under test is the TOTP one.
  const secrets = { decrypt: () => SECRET } as unknown as SecretBox;

  const audit = {
    run: (_db: unknown, entry: { action: string }) => {
      calls.audited.push(entry.action);
      return Promise.resolve();
    },
  } as unknown as RecordAuditCommand;

  return {
    command: new CompleteStaffSignInCommand(prisma, secrets, audit),
    calls,
    seenTokenHash: () => seen,
  };
}

async function refusalOf(command: CompleteStaffSignInCommand, code: string): Promise<string> {
  try {
    await command.run({ challengeToken: TOKEN, code });
  } catch (error) {
    if (!isDomainError(error)) throw error;
    return error.code;
  }
  throw new Error('It signed them in; it was supposed to refuse.');
}

describe('TP-54 the code step', () => {
  it('signs them in on the right code', async () => {
    const { command, calls } = commandOver({});

    const staff = await command.run({ challengeToken: TOKEN, code: totpCodeFor(SECRET) });

    expect(staff).toEqual({ id: 'staff-1' });
    expect(calls.audited).toEqual(['staff.sign-in']);
  });

  it('looks the challenge up by its hash and never by the token', async () => {
    // The token is the credential. A `where: { token }` would mean a database read is enough to
    // sign anybody in, which is the same rule a session row follows.
    const { command, seenTokenHash } = commandOver({});

    await command.run({ challengeToken: TOKEN, code: totpCodeFor(SECRET) });

    expect(seenTokenHash()).toBe(hashChallengeToken(TOKEN));
    expect(seenTokenHash()).not.toContain(TOKEN);
  });

  it('spends the challenge and remembers the step', async () => {
    const { command, calls } = commandOver({});

    await command.run({ challengeToken: TOKEN, code: totpCodeFor(SECRET) });

    expect(calls.challengeUpdates[0]).toHaveProperty('usedAt');
    expect(calls.staffUpdates[0]).toMatchObject({ failedSignIns: 0 });
    expect(calls.staffUpdates[0]).toHaveProperty('lastTotpStep', expect.any(Number));
  });

  it('clears the failed-password count, so four typos and a code leave nothing behind', async () => {
    const { command, calls } = commandOver({});

    await command.run({ challengeToken: TOKEN, code: totpCodeFor(SECRET) });

    expect(calls.staffUpdates[0]).toMatchObject({ failedSignIns: 0 });
  });

  it('refuses the wrong digits and keeps the challenge alive for another try', async () => {
    const { command, calls } = commandOver({});

    expect(await refusalOf(command, '000000')).toBe('TWO_FACTOR_INVALID');
    expect(calls.challengeUpdates).toEqual([{ attempts: 1 }]);
    // Not spent: `usedAt` is what a successful request writes.
    expect(calls.challengeUpdates[0]).not.toHaveProperty('usedAt');
  });

  it('does not count a wrong code against the account\u2019s five wrong passwords', async () => {
    // Mixing them would let somebody who already has the password lock out the colleague by
    // guessing codes — and would send the owner an alert naming the wrong problem.
    const { command, calls } = commandOver({});

    await refusalOf(command, '000000');

    expect(calls.staffUpdates).toEqual([]);
  });

  it('records a wrong code as its own thing', async () => {
    const { command, calls } = commandOver({});

    await refusalOf(command, '000000');

    expect(calls.audited).toEqual(['staff.two-factor-failed']);
  });

  it.each([
    ['one that has expired', { expiresAt: new Date(Date.now() - 1000) }],
    ['one already used', { usedAt: new Date() }],
    ['one out of attempts', { attempts: CHALLENGE_MAX_ATTEMPTS }],
  ])('sends somebody back to the password for %s', async (_name, shape) => {
    const { command } = commandOver(shape);

    expect(await refusalOf(command, totpCodeFor(SECRET))).toBe('TWO_FACTOR_EXPIRED');
  });

  it('answers the same for a token that names nothing at all', async () => {
    // Forged, from an older build, or deleted because they started signing in again elsewhere.
    // All of them mean "start from the password", and saying which would tell a forger how far
    // their guess got.
    const { command } = commandOver(null);

    expect(await refusalOf(command, totpCodeFor(SECRET))).toBe('TWO_FACTOR_EXPIRED');
  });

  it('refuses an account locked in the five minutes since the password', async () => {
    const { command } = commandOver({ status: 'locked' });

    expect(await refusalOf(command, totpCodeFor(SECRET))).toBe('TWO_FACTOR_EXPIRED');
  });

  it('refuses when two-step was switched off between the two requests', async () => {
    // Otherwise the challenge would become a credential of its own, which it is not: it was
    // issued on the understanding that a code still had to follow it.
    const { command } = commandOver({ twoFactorOn: false });

    expect(await refusalOf(command, totpCodeFor(SECRET))).toBe('TWO_FACTOR_EXPIRED');
  });

  it('refuses when the secret has gone', async () => {
    const { command } = commandOver({ secret: null });

    expect(await refusalOf(command, totpCodeFor(SECRET))).toBe('TWO_FACTOR_EXPIRED');
  });

  it('refuses the same code twice, even inside its own thirty seconds', async () => {
    // The one defence a time-based code does not have on its own: the same six digits are good
    // for over a minute, which is long enough to be read over a shoulder.
    const now = new Date();
    const code = totpCodeFor(SECRET, now);
    const step = Math.floor(now.getTime() / 1000 / 30);

    const { command } = commandOver({ lastTotpStep: step });

    expect(await refusalOf(command, code)).toBe('TWO_FACTOR_INVALID');
  });

  it('writes nothing to the account when it refuses', async () => {
    const { command, calls } = commandOver({ usedAt: new Date() });

    await refusalOf(command, totpCodeFor(SECRET));

    expect(calls.staffUpdates).toEqual([]);
    expect(calls.challengeUpdates).toEqual([]);
  });
});

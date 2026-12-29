import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import type { ConfigService } from '../../../../platform/config/config.service.js';
import { hashPassword } from '../../../../platform/crypto/index.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { RecordAuditCommand } from '../../../audit/index.js';
import type { NotifyCommand } from '../../../notifications/index.js';
import type { StaffStatusName } from '../../domain/lockout.js';
import { StartStaffSignInCommand } from './start-staff-sign-in.command.js';

/**
 * What the command did, as a reader of this file can get it wrong.
 *
 * The **rows** are `staff-sign-in.int-spec.ts`'s job and the arithmetic is
 * `domain/lockout.spec.ts`'s; what belongs here is the order and the branching: that a wrong
 * password is counted and a right one on a locked account is not, that the owner is emailed on
 * the attempt that locks and on no other, and that a challenge is made only when there is a
 * second factor to check.
 */
interface Calls {
  updates: Record<string, unknown>[];
  audited: string[];
  emailed: unknown[];
  challengesDeleted: number;
  challengesCreated: number;
}

interface StaffRow {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  status: StaffStatusName;
  failedSignIns: number;
  twoFactorOn: boolean;
  totpSecretEncrypted: string | null;
}

function commandOver(row: StaffRow | null): { command: StartStaffSignInCommand; calls: Calls } {
  const calls: Calls = {
    updates: [],
    audited: [],
    emailed: [],
    challengesDeleted: 0,
    challengesCreated: 0,
  };

  const tx = {
    staff: {
      update: (args: { data: Record<string, unknown> }) => {
        calls.updates.push(args.data);
        return Promise.resolve({});
      },
    },
    staffSignInChallenge: {
      deleteMany: () => {
        calls.challengesDeleted += 1;
        return Promise.resolve({ count: 1 });
      },
      create: () => {
        calls.challengesCreated += 1;
        return Promise.resolve({});
      },
    },
  };

  const prisma = {
    staff: {
      findUnique: () => Promise.resolve(row),
      // The owner the lock alert goes to.
      findFirst: () => Promise.resolve({ email: 'owner@tourpass.test' }),
    },
    // Every write this command makes is inside one, so the double runs the callback straight.
    $transaction: (work: (client: typeof tx) => Promise<unknown>) => work(tx),
    auditLog: { create: () => Promise.resolve({}) },
  } as unknown as PrismaService;

  const audit = {
    run: (_db: unknown, entry: { action: string }) => {
      calls.audited.push(entry.action);
      return Promise.resolve();
    },
  } as unknown as RecordAuditCommand;

  const notify = {
    run: (_tx: unknown, _input: unknown, notification: unknown) => {
      calls.emailed.push(notification);
      return Promise.resolve('outbox-id');
    },
  } as unknown as NotifyCommand;

  const config = { publicAdminUrl: 'https://admin.tourpass.test' } as unknown as ConfigService;

  return { command: new StartStaffSignInCommand(prisma, notify, audit, config), calls };
}

const PASSWORD = 'the nile is long';

async function staffRow(overrides: Partial<StaffRow> = {}): Promise<StaffRow> {
  return {
    id: 'staff-1',
    name: 'Omar Hassan',
    email: 'omar@tourpass.test',
    passwordHash: await hashPassword(PASSWORD),
    status: 'active',
    failedSignIns: 0,
    twoFactorOn: false,
    totpSecretEncrypted: null,
    ...overrides,
  };
}

/** The code it refused with, or a failure saying it did not refuse at all. */
async function refusalOf(command: StartStaffSignInCommand, password: string): Promise<string> {
  try {
    await command.run({ email: 'omar@tourpass.test', password });
  } catch (error) {
    if (!isDomainError(error)) throw error;
    return error.code;
  }
  throw new Error('It signed them in; it was supposed to refuse.');
}

describe('TP-54 the password step', () => {
  it('answers a challenge and never a session when there is a second factor', async () => {
    const { command, calls } = commandOver(
      await staffRow({ twoFactorOn: true, totpSecretEncrypted: 'v1.secret' }),
    );

    const started = await command.run({ email: 'omar@tourpass.test', password: PASSWORD });

    expect(started.next).toBe('verify');
    expect(calls.challengesCreated).toBe(1);
    // Nothing is recorded as a sign-in yet: nobody has signed in.
    expect(calls.audited).toEqual([]);
  });

  it('ends any earlier challenge before making a new one', async () => {
    // Which is what makes "sign in again" invalidate a token left on another device, and what
    // keeps the table at one row per staff member with no sweep to forget.
    const { command, calls } = commandOver(
      await staffRow({ twoFactorOn: true, totpSecretEncrypted: 'v1.secret' }),
    );

    await command.run({ email: 'omar@tourpass.test', password: PASSWORD });

    expect(calls.challengesDeleted).toBe(1);
  });

  it('signs in an account with no second factor, and records it', async () => {
    const { command, calls } = commandOver(await staffRow());

    const started = await command.run({ email: 'omar@tourpass.test', password: PASSWORD });

    expect(started).toEqual({ next: 'done', staffId: 'staff-1' });
    expect(calls.audited).toEqual(['staff.sign-in']);
    expect(calls.updates[0]).toMatchObject({ failedSignIns: 0 });
  });

  it('refuses an address nobody has, with the same code as a wrong password', async () => {
    const { command: unknownAddress } = commandOver(null);
    const { command: wrongPassword } = commandOver(await staffRow());

    expect(await refusalOf(unknownAddress, PASSWORD)).toBe('SIGN_IN_INVALID');
    expect(await refusalOf(wrongPassword, 'not the password')).toBe('SIGN_IN_INVALID');
  });

  it('refuses a locked account that types the right password', async () => {
    // The same refusal again. "Your account is locked" is a sentence for the owner's reply, and
    // it is also how an attacker learns their five attempts worked.
    const { command } = commandOver(await staffRow({ status: 'locked', failedSignIns: 5 }));

    expect(await refusalOf(command, PASSWORD)).toBe('SIGN_IN_INVALID');
  });

  it('refuses a disabled account that types the right password', async () => {
    const { command } = commandOver(await staffRow({ status: 'disabled' }));

    expect(await refusalOf(command, PASSWORD)).toBe('SIGN_IN_INVALID');
  });

  it('counts a wrong password and does not count a right one on a blocked account', async () => {
    const { command: wrong, calls: afterWrong } = commandOver(await staffRow({ failedSignIns: 1 }));
    await refusalOf(wrong, 'not the password');

    const { command: blocked, calls: afterBlocked } = commandOver(await staffRow({ status: 'locked' }));
    await refusalOf(blocked, PASSWORD);

    expect(afterWrong.updates).toEqual([{ failedSignIns: 2, status: 'active' }]);
    // Not a failed guess, so nothing is counted — and the lock is not re-decided.
    expect(afterBlocked.updates).toEqual([]);
  });

  it('emails the owner on the attempt that locks, and on no other', async () => {
    const { command: fourth, calls: afterFourth } = commandOver(await staffRow({ failedSignIns: 3 }));
    await refusalOf(fourth, 'not the password');

    const { command: fifth, calls: afterFifth } = commandOver(await staffRow({ failedSignIns: 4 }));
    await refusalOf(fifth, 'not the password');

    const { command: sixth, calls: afterSixth } = commandOver(
      await staffRow({ failedSignIns: 5, status: 'locked' }),
    );
    await refusalOf(sixth, 'not the password');

    expect(afterFourth.emailed).toEqual([]);
    expect(afterFifth.emailed).toHaveLength(1);
    // An already-locked account tried again must not email the owner a second time, or a
    // determined attacker turns the alert into a way of flooding the one mailbox meant to notice.
    expect(afterSixth.emailed).toEqual([]);
  });

  it('writes the lock alert with the staff member in it and a link built from configuration', async () => {
    const { command, calls } = commandOver(await staffRow({ failedSignIns: 4 }));
    await refusalOf(command, 'not the password');

    expect(calls.emailed[0]).toEqual({
      template: 'staff_locked',
      payload: {
        staffName: 'Omar Hassan',
        staffEmail: 'omar@tourpass.test',
        failedAttempts: 5,
        ip: null,
        url: 'https://admin.tourpass.test/staff',
      },
    });
  });

  it('logs the lock as a lock, not as another failed attempt', async () => {
    const { command: locking, calls: lockingCalls } = commandOver(await staffRow({ failedSignIns: 4 }));
    await refusalOf(locking, 'not the password');

    const { command: failing, calls: failingCalls } = commandOver(await staffRow({ failedSignIns: 1 }));
    await refusalOf(failing, 'not the password');

    expect(lockingCalls.audited).toEqual(['staff.lock']);
    expect(failingCalls.audited).toEqual(['staff.sign-in-failed']);
  });

  it('refuses outright when the flag is on and there is no secret to check it against', async () => {
    // Unreachable through anything this product ships, because enrolment writes the flag and the
    // secret together. It must never become a password-only sign-in.
    const { command } = commandOver(await staffRow({ twoFactorOn: true, totpSecretEncrypted: null }));

    await expect(command.run({ email: 'omar@tourpass.test', password: PASSWORD })).rejects.toThrow(
      /no secret to check it against/u,
    );
  });

  it('finds the account however the address was typed', async () => {
    const { command } = commandOver(await staffRow());

    const started = await command.run({ email: '  OMAR@TourPass.test ', password: PASSWORD });

    expect(started.next).toBe('done');
  });
});

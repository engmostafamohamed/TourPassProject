import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import type { ConfigService } from '../../../../platform/config/config.service.js';
import { SecretBox } from '../../../../platform/crypto/index.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { RecordAuditCommand } from '../../../audit/index.js';
import { hashInviteToken } from '../../domain/invite.js';
import { totpCodeFor } from '../../domain/totp.js';
import { AcceptInviteCommand } from './accept-invite.command.js';

/**
 * The order this command keeps, which is the whole of why it is safe (`TP-72`).
 *
 * The secret is minted when the page opens and **stored nowhere** until a code proves it reached
 * an authenticator; a wrong code leaves the account `invited`; and every bad token answers the
 * same thing. The rows and the race are `manage-staff-and-roles.int-spec.ts`'s job.
 */
/** A real `SecretBox` over a throwaway key: the point is that what is stored is genuinely encrypted. */
const secretBox = (): SecretBox =>
  new SecretBox({
    secretEncryptionKey: Buffer.alloc(32, 7).toString('base64'),
  } as unknown as ConfigService);

const TOKEN = 'a-token-long-enough-to-pass-the-schema';
const SECRET = 'A2KVSF7WCCTPCH6W7MDJMFRXRUJVKRLZ';

interface Calls {
  spent: number;
  updates: Record<string, unknown>[];
  audited: string[];
}

interface InviteRow {
  expiresAt: Date;
  acceptedAt: Date | null;
  status: 'invited' | 'active' | 'locked' | 'disabled';
}

function commandOver(row: InviteRow | null): { command: AcceptInviteCommand; calls: Calls } {
  const calls: Calls = { spent: 0, updates: [], audited: [] };

  const tx = {
    staffInvite: {
      updateMany: () => {
        calls.spent += 1;
        return Promise.resolve({ count: 1 });
      },
    },
    staff: {
      update: (args: { data: Record<string, unknown> }) => {
        calls.updates.push(args.data);
        return Promise.resolve({});
      },
    },
  };

  const prisma = {
    staffInvite: {
      findUnique: () =>
        Promise.resolve(
          row === null
            ? null
            : {
                id: 'invite-1',
                staffId: 'staff-1',
                expiresAt: row.expiresAt,
                acceptedAt: row.acceptedAt,
                staff: {
                  name: 'Mariam Adel',
                  email: 'mariam@tourpass.com',
                  status: row.status,
                  role: { name: { en: 'Manager', ar: 'مدير' } },
                },
              },
        ),
    },
    $transaction: (work: (client: typeof tx) => Promise<unknown>) => work(tx),
  } as unknown as PrismaService;

  const audit = {
    run: (_tx: unknown, entry: { action: string }) => {
      calls.audited.push(entry.action);
      return Promise.resolve();
    },
  } as unknown as RecordAuditCommand;

  const secrets = secretBox();

  return { command: new AcceptInviteCommand(prisma, audit, secrets), calls };
}

const open = (): InviteRow => ({
  expiresAt: new Date(Date.now() + 60_000),
  acceptedAt: null,
  status: 'invited',
});

const body = (code: string) => ({ token: TOKEN, password: 'correct-horse', totpSecret: SECRET, code });

describe('AcceptInviteCommand', () => {
  it('hands the page a secret and stores nothing', async () => {
    const { command, calls } = commandOver(open());

    const invite = await command.open(TOKEN);

    expect(invite.email).toBe('mariam@tourpass.com');
    expect(invite.totpSecret).toHaveLength(32);
    expect(invite.totpUri).toContain(`secret=${invite.totpSecret}`);
    expect(calls.updates).toHaveLength(0);
  });

  it('gives a different secret each time it is opened', async () => {
    const { command } = commandOver(open());

    const first = await command.open(TOKEN);
    const second = await command.open(TOKEN);

    expect(first.totpSecret).not.toBe(second.totpSecret);
  });

  it('sets the password, the secret and active, all at once', async () => {
    const { command, calls } = commandOver(open());

    await command.accept(body(totpCodeFor(SECRET)), { ip: null });

    expect(calls.spent).toBe(1);
    expect(calls.updates).toHaveLength(1);
    expect(calls.updates[0]).toMatchObject({ status: 'active', twoFactorOn: true, failedSignIns: 0 });
    expect(String(calls.updates[0]?.passwordHash)).toMatch(/^\$argon2id\$/u);
    // Really encrypted, and it decrypts back to what the page was given.
    expect(calls.updates[0]?.totpSecretEncrypted).not.toBe(SECRET);
    expect(secretBox().decrypt(String(calls.updates[0]?.totpSecretEncrypted))).toBe(SECRET);
    expect(calls.audited).toEqual(['staff.accept-invite']);
  });

  it('leaves the account invited when the code is wrong', async () => {
    const { command, calls } = commandOver(open());

    await expect(command.accept(body('000000'), { ip: null })).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'TWO_FACTOR_INVALID',
    );
    expect(calls.spent).toBe(0);
    expect(calls.updates).toHaveLength(0);
  });

  it.each([
    ['an unknown token', null],
    ['an expired one', { expiresAt: new Date(Date.now() - 1), acceptedAt: null, status: 'invited' as const }],
    [
      'one already used',
      { expiresAt: new Date(Date.now() + 60_000), acceptedAt: new Date(), status: 'invited' as const },
    ],
    [
      'an account that has since been disabled',
      { expiresAt: new Date(Date.now() + 60_000), acceptedAt: null, status: 'disabled' as const },
    ],
  ])('answers the same refusal for %s', async (_case, row) => {
    const { command } = commandOver(row);

    await expect(command.open(TOKEN)).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'INVITE_INVALID',
    );
    await expect(command.accept(body(totpCodeFor(SECRET)), { ip: null })).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'INVITE_INVALID',
    );
  });

  it('looks the invite up by a hash of the token, never the token', () => {
    expect(hashInviteToken(TOKEN)).not.toContain(TOKEN);
    expect(hashInviteToken(TOKEN)).toHaveLength(64);
  });
});

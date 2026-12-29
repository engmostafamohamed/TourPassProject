import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import type { ConfigService } from '../../../../platform/config/config.service.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { RecordAuditCommand } from '../../../audit/index.js';
import type { NotifyCommand } from '../../../notifications/index.js';
import { InviteStaffCommand } from './invite-staff.command.js';

/**
 * What this command does in what order (`TP-72`).
 *
 * The rows are `manage-staff-and-roles.int-spec.ts`'s job. What belongs here is the branching a
 * running suite cannot show cheaply: that nothing at all is written when the role is unknown or
 * the address is taken, that the account is created with a hash no password can match, and that
 * the email and the audit row go **inside** the transaction with it.
 */
interface Calls {
  created: Record<string, unknown>[];
  invites: Record<string, unknown>[];
  audited: string[];
  emails: { template: string; payload: Record<string, unknown> }[];
}

function commandOver(options: { role: { id: string; code: string } | null; existing: boolean }): {
  command: InviteStaffCommand;
  calls: Calls;
} {
  const calls: Calls = { created: [], invites: [], audited: [], emails: [] };

  const tx = {
    staff: {
      create: (args: { data: Record<string, unknown> }) => {
        calls.created.push(args.data);
        return Promise.resolve({ id: 'new-staff' });
      },
    },
    staffInvite: {
      create: (args: { data: Record<string, unknown> }) => {
        calls.invites.push(args.data);
        return Promise.resolve({});
      },
    },
  };

  const prisma = {
    role: { findUnique: () => Promise.resolve(options.role) },
    staff: { findUnique: () => Promise.resolve(options.existing ? { id: 'already' } : null) },
    $transaction: (work: (client: typeof tx) => Promise<unknown>) => work(tx),
  } as unknown as PrismaService;

  const notify = {
    run: (_tx: unknown, _to: unknown, message: { template: string; payload: Record<string, unknown> }) => {
      calls.emails.push(message);
      return Promise.resolve({ id: 'message' });
    },
  } as unknown as NotifyCommand;

  const audit = {
    run: (_tx: unknown, entry: { action: string }) => {
      calls.audited.push(entry.action);
      return Promise.resolve();
    },
  } as unknown as RecordAuditCommand;

  const config = { publicAdminUrl: 'https://admin.example.test' } as unknown as ConfigService;

  return { command: new InviteStaffCommand(prisma, notify, audit, config), calls };
}

const input = { email: 'Mariam@TourPass.COM', name: '  Mariam Adel  ', roleId: 'role-1' };
const actor = { id: 'owner-1', ip: '41.0.0.9' };

describe('InviteStaffCommand', () => {
  it('creates the account invited, with a hash nothing can match', async () => {
    const { command, calls } = commandOver({ role: { id: 'role-1', code: 'manager' }, existing: false });

    await command.run(input, actor);

    expect(calls.created).toHaveLength(1);
    expect(calls.created[0]).toMatchObject({
      email: 'mariam@tourpass.com',
      name: 'Mariam Adel',
      roleId: 'role-1',
      status: 'invited',
      passwordHash: '!',
    });
  });

  it('sends the link to the address, built from the configured admin URL', async () => {
    const { command, calls } = commandOver({ role: { id: 'role-1', code: 'manager' }, existing: false });

    await command.run(input, actor);

    expect(calls.emails).toHaveLength(1);
    expect(calls.emails[0]?.template).toBe('staff_invite');
    expect(String(calls.emails[0]?.payload.url)).toMatch(/^https:\/\/admin\.example\.test\/invite\/.+/u);
    // The token is in the email and in nothing else: what is stored is a hash of it.
    const sent = String(calls.emails[0]?.payload.url).split('/').pop();
    expect(calls.invites[0]?.tokenHash).not.toBe(sent);
  });

  it('records who invited whom', async () => {
    const { command, calls } = commandOver({ role: { id: 'role-1', code: 'manager' }, existing: false });

    await command.run(input, actor);

    expect(calls.audited).toEqual(['staff.invite']);
    expect(calls.invites[0]).toMatchObject({ staffId: 'new-staff', invitedById: 'owner-1' });
  });

  it('writes nothing at all when the role does not exist', async () => {
    const { command, calls } = commandOver({ role: null, existing: false });

    await expect(command.run(input, actor)).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'VALIDATION_FAILED',
    );
    expect(calls.created).toHaveLength(0);
    expect(calls.emails).toHaveLength(0);
  });

  it('refuses an address that is already on the team, before anything is written', async () => {
    const { command, calls } = commandOver({ role: { id: 'role-1', code: 'manager' }, existing: true });

    await expect(command.run(input, actor)).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'EMAIL_TAKEN',
    );
    expect(calls.created).toHaveLength(0);
  });
});

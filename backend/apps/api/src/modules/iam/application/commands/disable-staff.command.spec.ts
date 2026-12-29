import { isDomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import type { SessionService } from '../../../../platform/auth/index.js';
import type { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { RecordAuditCommand } from '../../../audit/index.js';
import type { StaffStatusName } from '../../domain/lockout.js';
import { DisableStaffCommand } from './disable-staff.command.js';

/**
 * That the status and the sessions move together, and that the three refusals come first
 * (`UC-S20` criterion 3, `TP-72`).
 *
 * `domain/team.spec.ts` owns which cases are refused. What this adds is the order: a refusal
 * leaves both the status and the sessions alone, and a disable revokes with **the same
 * transaction** the status was written in — the one thing a reader of the command has to take on
 * trust otherwise.
 */
interface Calls {
  updates: Record<string, unknown>[];
  revoked: { subjectId: string; sameTransaction: boolean }[];
  audited: string[];
}

function commandOver(options: {
  target: { id: string; status: StaffStatusName; roleCode: string } | null;
  activeOwners?: number;
}): { command: DisableStaffCommand; calls: Calls } {
  const calls: Calls = { updates: [], revoked: [], audited: [] };

  const tx = {
    staff: {
      findUnique: () =>
        Promise.resolve(
          options.target === null
            ? null
            : {
                id: options.target.id,
                name: 'Mariam Adel',
                status: options.target.status,
                role: { code: options.target.roleCode },
              },
        ),
      update: (args: { data: Record<string, unknown> }) => {
        calls.updates.push(args.data);
        return Promise.resolve({});
      },
      // `countActiveOwners` reads the owners and filters them in the domain, so the fake answers
      // rows rather than a number — a fake that returned a count would not be wrong in the same
      // places the real client is.
      findMany: () =>
        Promise.resolve(
          Array.from({ length: options.activeOwners ?? 2 }, (_unused, index) => ({
            id: `owner-${String(index + 1)}`,
            status: 'active' as const,
            role: { code: 'owner' },
          })),
        ),
    },
  };

  const prisma = {
    $transaction: (work: (client: typeof tx) => Promise<unknown>) => work(tx),
  } as unknown as PrismaService;

  const sessions = {
    revokeAllFor: (_audience: string, subjectId: string, db: unknown) => {
      calls.revoked.push({ subjectId, sameTransaction: db === tx });
      return Promise.resolve(3);
    },
  } as unknown as SessionService;

  const audit = {
    run: (_tx: unknown, entry: { action: string }) => {
      calls.audited.push(entry.action);
      return Promise.resolve();
    },
  } as unknown as RecordAuditCommand;

  return { command: new DisableStaffCommand(prisma, sessions, audit), calls };
}

const actor = { id: 'owner-1', ip: null };

describe('DisableStaffCommand', () => {
  it('disables and ends every session in the same transaction', async () => {
    const { command, calls } = commandOver({
      target: { id: 'staff-2', status: 'active', roleCode: 'manager' },
    });

    const result = await command.run('staff-2', actor);

    expect(result).toEqual({ sessionsEnded: 3 });
    expect(calls.updates).toEqual([{ status: 'disabled' }]);
    expect(calls.revoked).toEqual([{ subjectId: 'staff-2', sameTransaction: true }]);
    expect(calls.audited).toEqual(['staff.disable']);
  });

  it('says how many sessions ended, which is the criterion in one number', async () => {
    const { command } = commandOver({
      target: { id: 'staff-2', status: 'active', roleCode: 'manager' },
    });

    await expect(command.run('staff-2', actor)).resolves.toMatchObject({ sessionsEnded: 3 });
  });

  it('leaves everything alone when the action is refused', async () => {
    const { command, calls } = commandOver({
      target: { id: 'owner-1', status: 'active', roleCode: 'owner' },
    });

    await expect(command.run('owner-1', actor)).rejects.toSatisfy((error: unknown) => isDomainError(error));
    expect(calls.updates).toHaveLength(0);
    expect(calls.revoked).toHaveLength(0);
  });

  it('is a 404 for an id nobody holds', async () => {
    const { command } = commandOver({ target: null });

    await expect(command.run('nobody', actor)).rejects.toSatisfy(
      (error: unknown) => isDomainError(error) && error.code === 'NOT_FOUND',
    );
  });
});

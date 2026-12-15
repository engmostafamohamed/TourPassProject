import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfigService } from '../config/config.service.js';
import type { PrismaService } from '../database/prisma.service.js';
import { cookieName, hashSessionToken } from './session-cookie.js';
import { SessionService } from './session.service.js';

/**
 * The service is tested against a fake client rather than a database: what is being checked is
 * the decisions — expired, revoked, disabled, which levels — and those are the same whatever
 * holds the rows. A real-database test belongs in an `.int-spec.ts`.
 */
function fakePrisma() {
  return {
    customerSession: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    staffSession: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };
}

type FakePrisma = ReturnType<typeof fakePrisma>;

const TOKEN = 'a-token';
const requestWith = (audience: 'customer' | 'staff' | 'agent', token = TOKEN): Request =>
  ({ headers: { cookie: `${cookieName(audience)}=${token}` } }) as Request;

const config = new ConfigService({
  NODE_ENV: 'test',
  PORT: 3000,
  DATABASE_URL: 'postgresql://x',
  SESSION_SECRET: 'x'.repeat(32),
} as never);

let prisma: FakePrisma;
let sessions: SessionService;

beforeEach(() => {
  prisma = fakePrisma();
  sessions = new SessionService(prisma as unknown as PrismaService, config);
});

const future = new Date(Date.now() + 60_000);
const past = new Date(Date.now() - 60_000);

describe('reading a customer session', () => {
  it('is the customer when the row is live', async () => {
    prisma.customerSession.findUnique.mockResolvedValue({
      customerId: 'c1',
      expiresAt: future,
      revokedAt: null,
    });

    await expect(sessions.read(requestWith('customer'), 'customer')).resolves.toEqual({
      kind: 'customer',
      id: 'c1',
    });
  });

  it('looks the row up by the hash, never by the token', async () => {
    prisma.customerSession.findUnique.mockResolvedValue(null);
    await sessions.read(requestWith('customer'), 'customer');

    const [args] = prisma.customerSession.findUnique.mock.calls[0] as [{ where: { tokenHash: string } }];
    expect(args.where.tokenHash).toBe(hashSessionToken(TOKEN));
    expect(args.where.tokenHash).not.toBe(TOKEN);
  });

  it('is anonymous with no cookie, an unknown token, an expired row or a revoked one', async () => {
    const anonymous = { kind: 'anonymous' };

    await expect(sessions.read({ headers: {} } as Request, 'customer')).resolves.toEqual(anonymous);

    prisma.customerSession.findUnique.mockResolvedValue(null);
    await expect(sessions.read(requestWith('customer'), 'customer')).resolves.toEqual(anonymous);

    prisma.customerSession.findUnique.mockResolvedValue({
      customerId: 'c1',
      expiresAt: past,
      revokedAt: null,
    });
    await expect(sessions.read(requestWith('customer'), 'customer')).resolves.toEqual(anonymous);

    prisma.customerSession.findUnique.mockResolvedValue({
      customerId: 'c1',
      expiresAt: future,
      revokedAt: new Date(),
    });
    await expect(sessions.read(requestWith('customer'), 'customer')).resolves.toEqual(anonymous);
  });
});

describe('reading a staff session', () => {
  const staffRow = (
    permissions: Array<{ permissionCode: string; level: 'view' | 'edit' | 'full' }>,
    status = 'active',
  ) => ({
    staffId: 's1',
    expiresAt: future,
    revokedAt: null,
    staff: { status, role: { code: 'support', permissions } },
  });

  it('carries the highest level granted in each section, not the role name', async () => {
    prisma.staffSession.findUnique.mockResolvedValue(
      staffRow([
        { permissionCode: 'bookings.view', level: 'view' },
        { permissionCode: 'bookings.edit', level: 'edit' },
        { permissionCode: 'customers.view', level: 'view' },
      ]),
    );

    await expect(sessions.read(requestWith('staff'), 'staff')).resolves.toEqual({
      kind: 'staff',
      id: 's1',
      roleCode: 'support',
      levels: { bookings: 2, customers: 1 },
    });
  });

  it('ignores a grant whose code names no known section', async () => {
    // A permission left in the database after its module was renamed must not become a level
    // on a section that no longer exists.
    prisma.staffSession.findUnique.mockResolvedValue(
      staffRow([{ permissionCode: 'gone.view', level: 'full' }]),
    );

    const actor = await sessions.read(requestWith('staff'), 'staff');
    expect(actor).toMatchObject({ kind: 'staff', levels: {} });
  });

  it('signs out a staff member who was disabled while signed in', async () => {
    prisma.staffSession.findUnique.mockResolvedValue(
      staffRow([{ permissionCode: 'bookings.view', level: 'view' }], 'disabled'),
    );

    await expect(sessions.read(requestWith('staff'), 'staff')).resolves.toEqual({
      kind: 'anonymous',
    });
  });
});

describe('ending sessions', () => {
  it('revokes the row and clears the cookie', async () => {
    const res = { clearCookie: vi.fn() } as unknown as Response;
    prisma.staffSession.updateMany.mockResolvedValue({ count: 1 });

    await sessions.end(requestWith('staff'), res, 'staff');

    const [args] = prisma.staffSession.updateMany.mock.calls[0] as [
      { where: { tokenHash: string; revokedAt: null } },
    ];
    expect(args.where.tokenHash).toBe(hashSessionToken(TOKEN));
    expect(res.clearCookie).toHaveBeenCalledOnce();
  });

  it('clears the cookie even when there was no row to revoke', async () => {
    const res = { clearCookie: vi.fn() } as unknown as Response;
    await sessions.end({ headers: {} } as Request, res, 'staff');

    expect(prisma.staffSession.updateMany).not.toHaveBeenCalled();
    expect(res.clearCookie).toHaveBeenCalledOnce();
  });

  it('revokes every session of one person, and counts them', async () => {
    prisma.customerSession.updateMany.mockResolvedValue({ count: 3 });
    await expect(sessions.revokeAllFor('customer', 'c1')).resolves.toBe(3);

    const [args] = prisma.customerSession.updateMany.mock.calls[0] as [
      { where: { customerId: string; revokedAt: null } },
    ];
    expect(args.where).toMatchObject({ customerId: 'c1', revokedAt: null });
  });
});

describe('the agent portal', () => {
  it('refuses to start a session it has no table for, rather than pretending', async () => {
    const res = { cookie: vi.fn() } as unknown as Response;
    await expect(sessions.start(res, 'agent', 'a1')).rejects.toThrow(/v1\.2\.0/);
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it('reads as anonymous, so an agent cookie is never mistaken for a session', async () => {
    await expect(sessions.read(requestWith('agent'), 'agent')).resolves.toEqual({
      kind: 'anonymous',
    });
  });
});

describe('deleteExpired', () => {
  it('deletes expired rows and revoked ones past the keep window, from both tables', async () => {
    prisma.$transaction.mockResolvedValue([{ count: 2 }, { count: 5 }]);
    const now = new Date('2026-12-10T00:00:00Z');

    await expect(sessions.deleteExpired(30, now)).resolves.toBe(7);

    const [where] = prisma.customerSession.deleteMany.mock.calls[0] as [
      { where: { OR: Array<Record<string, { lte: Date }>> } },
    ];
    expect(where.where.OR[0]?.expiresAt?.lte).toEqual(now);
    expect(where.where.OR[1]?.revokedAt?.lte).toEqual(new Date('2026-11-10T00:00:00Z'));
  });
});

describe('listing where an account is signed in (TP-102)', () => {
  const row = (tokenHash: string, id = 's1') => ({
    id,
    tokenHash,
    device: 'Mozilla/5.0',
    ip: '41.33.0.1',
    lastSeenAt: null,
    createdAt: new Date('2026-12-15T10:00:00.000Z'),
    expiresAt: future,
  });

  it('marks the session the request came from, and never returns the hash', async () => {
    prisma.customerSession.findMany.mockResolvedValue([
      row(hashSessionToken(TOKEN), 'this-one'),
      row(hashSessionToken('another-device'), 'other'),
    ]);

    const listed = await sessions.listFor('customer', 'c1', requestWith('customer'));

    expect(listed.map((s) => [s.id, s.current])).toEqual([
      ['this-one', true],
      ['other', false],
    ]);
    // The hash is what signs somebody in. It must not be in a body sent to a browser.
    expect(JSON.stringify(listed)).not.toContain(hashSessionToken(TOKEN));
  });

  it('asks only for rows that can still be used', async () => {
    prisma.customerSession.findMany.mockResolvedValue([]);
    await sessions.listFor('customer', 'c1', requestWith('customer'));

    const [args] = prisma.customerSession.findMany.mock.calls[0] as [
      { where: Record<string, unknown>; orderBy: unknown },
    ];
    expect(args.where).toMatchObject({ customerId: 'c1', revokedAt: null });
    expect(args.where['expiresAt']).toHaveProperty('gt');
    expect(args.orderBy).toEqual({ createdAt: 'desc' });
  });

  it("reads the staff table's own column names onto the same shape", async () => {
    // `staff_sessions` calls the browser `user_agent` and has no `last_seen_at` at all. A page
    // that lists devices should not have to know which portal it is drawing.
    prisma.staffSession.findMany.mockResolvedValue([
      {
        id: 's1',
        tokenHash: hashSessionToken(TOKEN),
        userAgent: 'Mozilla/5.0',
        ip: '41.33.0.1',
        createdAt: new Date('2026-12-15T10:00:00.000Z'),
        expiresAt: future,
      },
    ]);

    const [listed] = await sessions.listFor('staff', 'u1', requestWith('staff'));

    expect(listed).toMatchObject({ device: 'Mozilla/5.0', lastSeenAt: null, current: true });
  });

  it('has nothing to list for the agent portal, which has no table yet', async () => {
    await expect(sessions.listFor('agent', 'a1', requestWith('agent'))).resolves.toEqual([]);
  });
});

describe('signing out of my other devices (TP-102)', () => {
  it('revokes every live session except the one asking', async () => {
    prisma.customerSession.updateMany.mockResolvedValue({ count: 2 });

    await expect(sessions.revokeOthersFor('customer', 'c1', requestWith('customer'))).resolves.toBe(2);

    const [args] = prisma.customerSession.updateMany.mock.calls[0] as [
      { where: Record<string, unknown>; data: { revokedAt: Date } },
    ];
    expect(args.where).toMatchObject({
      customerId: 'c1',
      revokedAt: null,
      tokenHash: { not: hashSessionToken(TOKEN) },
    });
    expect(args.data.revokedAt).toBeInstanceOf(Date);
  });

  it('revokes all of them when the request carries no cookie of its own', async () => {
    // Nothing to keep. Not a reason to refuse: the caller already proved who they are.
    prisma.customerSession.updateMany.mockResolvedValue({ count: 3 });

    await sessions.revokeOthersFor('customer', 'c1', { headers: {} } as Request);

    const [args] = prisma.customerSession.updateMany.mock.calls[0] as [{ where: Record<string, unknown> }];
    expect(args.where).not.toHaveProperty('tokenHash');
  });

  it('leaves the session asking alone, which revokeAllFor would not', async () => {
    prisma.customerSession.updateMany.mockResolvedValue({ count: 0 });
    await sessions.revokeAllFor('customer', 'c1');

    const [args] = prisma.customerSession.updateMany.mock.calls[0] as [{ where: Record<string, unknown> }];
    expect(args.where).not.toHaveProperty('tokenHash');
  });
});

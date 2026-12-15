import { Injectable } from '@nestjs/common';
import { isSection, LEVELS, type Level, type LevelName, type Section } from '@tourpass/shared';
import type { Request, Response } from 'express';

import { ConfigService } from '../config/config.service.js';
import { PrismaService } from '../database/prisma.service.js';
import type { Actor } from './current-actor.js';
import { ANONYMOUS } from './current-actor.js';
import {
  clearSessionCookie,
  hashSessionToken,
  newSessionToken,
  readSessionToken,
  type SessionAudience,
  sessionExpiry,
  setSessionCookie,
} from './session-cookie.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * One row of "where am I signed in", as a person's own security page shows it.
 *
 * No token and no hash: this is answered to the browser, and the hash is the only secret the
 * table holds.
 */
export interface SessionSummary {
  id: string;
  /** What the browser called itself when the session started. Null for an older row. */
  device: string | null;
  ip: string | null;
  lastSeenAt: Date | null;
  createdAt: Date;
  expiresAt: Date;
  /** True for the session this request is being made from. */
  current: boolean;
}

/**
 * Starting, reading and ending a session.
 *
 * The rows already exist in the schema — `CustomerSession` and `StaffSession` — and this is the
 * only code that writes them. An agent has no table yet: the agent portal is v1.2.0, so
 * `start` refuses rather than pretending, which is a smaller lie than a session that goes
 * nowhere.
 */
@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Signs someone in: a row, and the cookie that names it. Returns nothing the caller must keep. */
  async start(
    res: Response,
    audience: SessionAudience,
    subjectId: string,
    context: { ip?: string; userAgent?: string } = {},
  ): Promise<void> {
    const token = newSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = sessionExpiry(audience);

    if (audience === 'customer') {
      await this.prisma.customerSession.create({
        data: {
          customerId: subjectId,
          tokenHash,
          expiresAt,
          ip: context.ip ?? null,
          // `CustomerSession` calls this column `device` where `StaffSession` calls it
          // `userAgent`; it is the same string, and it is what "signed in on Chrome on Windows"
          // is rendered from on their own security page (`TP-102`).
          device: context.userAgent ?? null,
        },
      });
    } else if (audience === 'staff') {
      await this.prisma.staffSession.create({
        data: {
          staffId: subjectId,
          tokenHash,
          expiresAt,
          ip: context.ip ?? null,
          userAgent: context.userAgent ?? null,
        },
      });
    } else {
      throw new Error('The agent portal is v1.2.0; it has no session table yet.');
    }

    setSessionCookie(res, audience, token, { isProduction: this.config.isProduction });
  }

  /**
   * Who this request is, from its cookie. Anonymous when there is none, when it names no row,
   * when the row has expired, or when it was revoked.
   *
   * A staff actor carries their role's section levels, because that is what the permission
   * guard compares against — it never reads the role's name (D37).
   */
  async read(req: Request, audience: SessionAudience): Promise<Actor> {
    const token = readSessionToken(req, audience);
    if (!token) return ANONYMOUS;

    const tokenHash = hashSessionToken(token);
    const now = new Date();

    if (audience === 'customer') {
      const session = await this.prisma.customerSession.findUnique({
        where: { tokenHash },
        select: { customerId: true, expiresAt: true, revokedAt: true },
      });
      if (!session || session.revokedAt || session.expiresAt <= now) return ANONYMOUS;
      return { kind: 'customer', id: session.customerId };
    }

    if (audience === 'staff') {
      const session = await this.prisma.staffSession.findUnique({
        where: { tokenHash },
        select: {
          staffId: true,
          expiresAt: true,
          revokedAt: true,
          staff: {
            select: {
              status: true,
              role: {
                select: {
                  code: true,
                  permissions: { select: { permissionCode: true, level: true } },
                },
              },
            },
          },
        },
      });
      if (!session || session.revokedAt || session.expiresAt <= now) return ANONYMOUS;
      // A staff member disabled while signed in stops being signed in at their next request.
      if (session.staff.status !== 'active') return ANONYMOUS;

      return {
        kind: 'staff',
        id: session.staffId,
        roleCode: session.staff.role.code,
        levels: levelsOf(session.staff.role.permissions),
      };
    }

    return ANONYMOUS;
  }

  /** Signs this one session out: the row is revoked, and the cookie cleared. */
  async end(req: Request, res: Response, audience: SessionAudience): Promise<void> {
    const token = readSessionToken(req, audience);
    if (token) await this.revokeByHash(audience, hashSessionToken(token));
    clearSessionCookie(res, audience, { isProduction: this.config.isProduction });
  }

  /**
   * Every session this person currently has, newest first, with the one they are asking from
   * marked (`TP-102`).
   *
   * The mark is what makes the list usable: a page listing four devices with no sign of which
   * one is this browser cannot offer "sign out of the others" without the person guessing. It
   * is computed by hashing the cookie on this request and comparing, so nothing has to be
   * stored to know it.
   *
   * Revoked and expired rows are left out. They are kept in the table on purpose — "this
   * session ended at 14:02" is worth having during a support call — but a list of devices is a
   * list of the ones that can still be used.
   */
  async listFor(audience: SessionAudience, subjectId: string, req: Request): Promise<SessionSummary[]> {
    if (audience !== 'customer' && audience !== 'staff') return [];

    const token = readSessionToken(req, audience);
    const currentHash = token ? hashSessionToken(token) : undefined;
    const live = { revokedAt: null, expiresAt: { gt: new Date() } };

    // The two tables name the browser differently — `device` here, `user_agent` there — and
    // only the customer's carries `lastSeenAt`. Mapping both onto one shape here is what lets a
    // security page be written once instead of per portal.
    const rows =
      audience === 'customer'
        ? await this.prisma.customerSession.findMany({
            where: { customerId: subjectId, ...live },
            select: {
              id: true,
              tokenHash: true,
              device: true,
              ip: true,
              lastSeenAt: true,
              createdAt: true,
              expiresAt: true,
            },
            orderBy: { createdAt: 'desc' },
          })
        : (
            await this.prisma.staffSession.findMany({
              where: { staffId: subjectId, ...live },
              select: {
                id: true,
                tokenHash: true,
                userAgent: true,
                ip: true,
                createdAt: true,
                expiresAt: true,
              },
              orderBy: { createdAt: 'desc' },
            })
          ).map(({ userAgent, ...row }) => ({ ...row, device: userAgent, lastSeenAt: null }));

    // The hash never leaves this method: it is the thing that signs somebody in.
    return rows.map(({ tokenHash, ...row }) => ({ ...row, current: tokenHash === currentHash }));
  }

  /**
   * Signs out every session of this person **except** the one asking.
   *
   * "Sign out of my other devices" is the one the person themselves presses, and it must not
   * sign them out of the browser they pressed it in — which `revokeAllFor` would. Returns how
   * many were ended, so the page can say so.
   */
  async revokeOthersFor(audience: SessionAudience, subjectId: string, req: Request): Promise<number> {
    const token = readSessionToken(req, audience);
    const keep = token ? hashSessionToken(token) : undefined;
    const revokedAt = new Date();
    const others = {
      revokedAt: null,
      ...(keep ? { tokenHash: { not: keep } } : {}),
    };

    if (audience === 'customer') {
      const { count } = await this.prisma.customerSession.updateMany({
        where: { customerId: subjectId, ...others },
        data: { revokedAt },
      });
      return count;
    }
    if (audience === 'staff') {
      const { count } = await this.prisma.staffSession.updateMany({
        where: { staffId: subjectId, ...others },
        data: { revokedAt },
      });
      return count;
    }
    return 0;
  }

  /**
   * Signs every session of this person out, everywhere.
   *
   * Called when a password changes, when a staff member is disabled, and by "sign out of other
   * devices". Revoking rather than deleting, so the audit trail keeps the fact that a session
   * existed and when it ended.
   */
  async revokeAllFor(audience: SessionAudience, subjectId: string): Promise<number> {
    const revokedAt = new Date();
    if (audience === 'customer') {
      const { count } = await this.prisma.customerSession.updateMany({
        where: { customerId: subjectId, revokedAt: null },
        data: { revokedAt },
      });
      return count;
    }
    if (audience === 'staff') {
      const { count } = await this.prisma.staffSession.updateMany({
        where: { staffId: subjectId, revokedAt: null },
        data: { revokedAt },
      });
      return count;
    }
    return 0;
  }

  /**
   * Deletes the rows nobody can use any more: expired, or revoked long enough ago.
   *
   * D13 pairs database sessions with a job that clears them, or the two tables grow for the
   * life of the product. The job that calls this on a schedule lands with pg-boss (`TP-92`);
   * until then it is callable and tested, and no row is deleted by accident.
   *
   * A revoked row is kept for a while on purpose: "this session was ended at 14:02" is worth
   * having while a support call is still open.
   */
  async deleteExpired(keepRevokedForDays = 30, now = new Date()): Promise<number> {
    const revokedBefore = new Date(now.getTime() - keepRevokedForDays * DAY_MS);
    const stale = {
      OR: [{ expiresAt: { lte: now } }, { revokedAt: { lte: revokedBefore } }],
    };

    const [customers, staff] = await this.prisma.$transaction([
      this.prisma.customerSession.deleteMany({ where: stale }),
      this.prisma.staffSession.deleteMany({ where: stale }),
    ]);
    return customers.count + staff.count;
  }

  private async revokeByHash(audience: SessionAudience, tokenHash: string): Promise<void> {
    const revokedAt = new Date();
    if (audience === 'customer') {
      await this.prisma.customerSession.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt },
      });
    } else if (audience === 'staff') {
      await this.prisma.staffSession.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt },
      });
    }
  }
}

/** The database stores a level by name; the guard compares numbers. */
const LEVEL_BY_NAME: Readonly<Record<LevelName, Level>> = {
  view: LEVELS.view,
  edit: LEVELS.edit,
  full: LEVELS.full,
};

/**
 * The grid, rebuilt from the grants.
 *
 * A role holds one row per permission it was granted, and the row carries the level that
 * permission needs. The highest level granted in a section is the level the role holds there —
 * which is the number the prototype's grid showed in the first place. A role with
 * `bookings.view` and `bookings.edit` holds `bookings: 2`.
 */
function levelsOf(
  grants: ReadonlyArray<{ permissionCode: string; level: LevelName }>,
): Partial<Record<Section, Level>> {
  const levels: Partial<Record<Section, Level>> = {};
  for (const grant of grants) {
    const section = grant.permissionCode.split('.')[0] ?? '';
    if (!isSection(section)) continue;
    const level = LEVEL_BY_NAME[grant.level];
    if ((levels[section] ?? 0) < level) levels[section] = level;
  }
  return levels;
}

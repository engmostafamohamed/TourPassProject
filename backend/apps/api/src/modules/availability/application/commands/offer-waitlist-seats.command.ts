import { Injectable } from '@nestjs/common';
import { translatedOf } from '@tourpass/shared';
import { createHash, randomBytes } from 'node:crypto';

import { ConfigService } from '../../../../platform/config/config.service.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { NotifyCommand } from '../../../notifications/index.js';
import { groupLimitsOf } from '../../domain/group-size.js';
import { offerExpiresAt, planOffers } from '../../domain/waitlist-offer.js';
import { offeredSeatsOn } from './take-seats.command.js';

/**
 * Gives the seats that came free on one departure to the parties waiting for them (`UC-J03`).
 *
 * ## The departure row is the lock, for everything that touches a seat
 *
 * It takes `SELECT … FOR UPDATE` on the departure before it counts anything, which is the same
 * lock `TakeSeatsCommand` takes and the reason that command's comment calls the row *"the one
 * place a seat is spoken for"*. Without it, a booking and this job can both read "two seats
 * free" in the same instant and both act on it: the booking takes them and the offer promises
 * them, and the email that says *"Seats held for you"* is a lie before it is even sent.
 *
 * ## The offer and its email are one transaction
 *
 * `D36`. An offer written without its email is a seat held for somebody who was never told, and
 * it stays held for a full day — the worst of both. An email sent without the offer promises
 * seats nothing is holding. So `notify` is called inside the same transaction, and the row and
 * the message commit together or not at all.
 *
 * ## A token, hashed, and never a guessable one
 *
 * The seats are held, so the link in the email is what claims them: 32 random bytes, stored as a
 * SHA-256 hash, exactly as `customer_sessions` stores a session token and for the same reason —
 * a leak of this table must not be a set of working links. It is minted here and returned to
 * nobody; the only copy in the world goes into the email.
 */
@Injectable()
export class OfferWaitlistSeatsCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notify: NotifyCommand,
    private readonly config: ConfigService,
  ) {}

  /** How many parties were offered seats on this departure. */
  async run(departureId: string, now: Date): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      const departure = await this.read(tx, departureId);
      if (!departure) return 0;

      const seatsOffered = await offeredSeatsOn(tx, departureId);
      const seatsFree = Math.max(departure.seats - departure.seatsSold - seatsOffered, 0);
      if (seatsFree === 0) return 0;

      // Oldest first, which is what the criterion asks and what the index exists for.
      const waiting = await tx.waitlistEntry.findMany({
        where: { departureId, status: 'waiting' },
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, email: true, locale: true, pax: true },
      });
      if (waiting.length === 0) return 0;

      const plan = planOffers({
        seatsFree,
        limits: groupLimitsOf(departure.programme.schedule),
        entries: waiting,
      });

      const expiresAt = offerExpiresAt(now);

      for (const offer of plan.offers) {
        const entry = waiting.find((row) => row.id === offer.entryId);
        if (!entry) continue;

        const token = randomBytes(32).toString('base64url');

        await tx.waitlistEntry.update({
          where: { id: entry.id },
          data: {
            status: 'offered',
            offeredAt: now,
            offerExpiresAt: expiresAt,
            offerTokenHash: hashOfferToken(token),
          },
        });

        await this.notify.run(
          tx,
          {
            recipient: { email: entry.email, locale: entry.locale },
            subject: { kind: 'waitlist_entry', id: entry.id },
          },
          {
            template: 'seat_available',
            payload: {
              firstName: firstNameOf(entry.name),
              programme: translatedOf(departure.programme.title),
              startDate: departure.startDate.toISOString().slice(0, 10),
              seats: offer.seats,
              offerExpiresAt: expiresAt.toISOString(),
              bookUrl: this.bookUrl(departure.programme.slug, token),
            },
          },
        );
      }

      return plan.offers.length;
    });
  }

  /**
   * The departure, under the lock, with what the offer needs to say.
   *
   * Two reads rather than one: `$queryRaw` because Prisma has no `FOR UPDATE`, then the ordinary
   * client for the programme behind it. The lock is what matters and it is taken first; the
   * second read cannot change the answer, because the row it joins from is already held.
   */
  private async read(tx: PrismaTransaction, departureId: string) {
    const locked = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM departures WHERE id = ${departureId}::uuid FOR UPDATE`;

    if (!locked[0]) return null;

    return tx.departure.findUnique({
      where: { id: departureId },
      select: {
        startDate: true,
        seats: true,
        seatsSold: true,
        programme: { select: { slug: true, title: true, schedule: true } },
      },
    });
  }

  /**
   * Where the email's button goes.
   *
   * The **website**, because that is where booking happens — not `PUBLIC_APP_URL`, which is the
   * signed-in dashboard, and an offer goes to people who mostly have no account (`TP-47` stores
   * every entry with `customer_id` null). Built from configuration and never from a request: an
   * email outlives the deploy that sent it, so a hard-coded host is a dead link in somebody's
   * inbox for ever.
   */
  private bookUrl(slug: string, token: string): string {
    return `${this.config.publicWebsiteUrl}/book/${slug}?offer=${token}`;
  }
}

/** What goes in the database. Never the token itself. */
export const hashOfferToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/**
 * The name to greet them by.
 *
 * `waitlist_entries.name` is one free-text field, so "Nadia Farouk" and "Nadia" both arrive.
 * Taking the first word greets both correctly and never prints a surname on its own.
 */
const firstNameOf = (name: string): string => name.trim().split(/\s+/u)[0] ?? name;

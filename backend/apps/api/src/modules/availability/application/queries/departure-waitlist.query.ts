import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import type { WaitlistStatus } from '../../domain/waitlist.js';

export interface WaitlistRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  pax: number;
  locale: string;
  status: WaitlistStatus;
  joinedAt: string;
  offerExpiresAt: string | null;
}

export interface DepartureWaitlist {
  departureId: string;
  startDate: string;
  entries: WaitlistRow[];
}

/**
 * One departure's waitlist, in the order it was joined — `UC-S04`, criterion 4.
 *
 * ## The order is the queue, and it is the one the job works down
 *
 * `planOffers` walks the entries oldest first and **skips** a party larger than the seats left
 * rather than stopping at it (`TP-78`, ported from the prototype's `pxRemind`). So the list a
 * planner reads has to be in that same order, or the screen would imply a queue the product does
 * not work through. Sorted by `createdAt` and then by `id`, because `created_at` is millisecond
 * precision and two entries written in one moment would otherwise come back in whatever order
 * the planner happens to get — the same tie-break `audit_log`'s cursor uses (`D64`).
 *
 * ## It shows the people who are gone as well
 *
 * `removed` and `expired` entries stay in the list, because `@@unique([departureId, email])`
 * means they are the row a re-join revives: a planner who takes somebody off and then cannot see
 * them has no way to know the same person asking again will come back as the same entry. `booked`
 * stays for the same reason — it is the happy ending of the queue and the one state this screen
 * cannot act on.
 *
 * It carries the email and the phone, which a public read never would (`TP-47` publishes neither,
 * and `TP-78`'s offer page publishes no name at all). This is the back office: ringing the next
 * party is the whole point of being able to see the list, and `programmes.view` is what guards it.
 */
@Injectable()
export class DepartureWaitlistQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(departureId: string): Promise<DepartureWaitlist> {
    const departure = await this.prisma.departure.findUnique({
      where: { id: departureId },
      select: {
        startDate: true,
        waitlist: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            pax: true,
            locale: true,
            status: true,
            createdAt: true,
            offerExpiresAt: true,
          },
        },
      },
    });

    if (!departure) throw new DomainError('NOT_FOUND', 'No departure with that id.');

    return {
      departureId,
      startDate: departure.startDate.toISOString().slice(0, 10),
      entries: departure.waitlist.map((entry) => ({
        id: entry.id,
        name: entry.name,
        email: entry.email,
        phone: entry.phone,
        pax: entry.pax,
        locale: entry.locale,
        status: entry.status,
        joinedAt: entry.createdAt.toISOString(),
        offerExpiresAt: entry.offerExpiresAt?.toISOString() ?? null,
      })),
    };
  }
}

import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem, type Translated, translatedOf } from '@tourpass/shared';

import { visibleToVisitorsWhere } from '../../../catalog/index.js';
import { normalizeEmail } from '../../../customers/index.js';
import { NotifyCommand } from '../../../notifications/index.js';
import { ContactDetailsQuery } from '../../../settings/index.js';
import { PrismaService } from '../../../../platform/database/index.js';
import { ENQUIRIES_PER_WINDOW, enquiryWindowStart, retryAfterSeconds } from '../../domain/enquiry.js';

/** What a visitor sent: who they are, what they asked, and the trip they asked about. */
export interface EnquiryRequest {
  name: string;
  email: string;
  message: string;
  /** A programme's web address, or null when they did not say which trip. */
  programmeSlug: string | null;
  /** Which language they wrote in, so a reply starts in the right one. */
  locale: string;
  /** Where the request came from, when the deployment can say honestly. */
  ip: string | null;
}

export interface EnquirySent {
  enquiryId: string;
}

/**
 * Keeps what somebody asked and tells the team.
 *
 * Both in one transaction, which is `D36`'s outbox and the whole reason it exists: an enquiry
 * stored with nobody told is a question that will never be answered, and an email sent for a row
 * that rolled back is the team replying to something nobody asked. Neither is recoverable from;
 * a row and its message committing together is.
 *
 * **It sends nothing itself.** `dispatch-outbox` does, a minute later, which is also why a slow
 * or unreachable email provider cannot make the form look broken to the person using it.
 */
@Injectable()
export class SubmitEnquiryCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contact: ContactDetailsQuery,
    private readonly notify: NotifyCommand,
  ) {}

  async run(request: EnquiryRequest, now = new Date()): Promise<EnquirySent> {
    const email = normalizeEmail(request.email);
    const { enquiryTo } = await this.contact.run();

    // Read before the transaction on purpose: nothing about the answer changes inside it, and a
    // settings read held open while a message is written is a lock on a table every priced page
    // also reads.
    if (enquiryTo === '') {
      // Nobody has said where enquiries go. Refusing is the honest answer: accepting the message
      // and telling nobody is the one failure a contact page must not have, and it is the failure
      // that looks like success from every side — the visitor sees the confirmation, the row is
      // there, and the team never hears.
      throw new DomainError(
        'UPSTREAM_FAILED',
        'No address is configured to receive enquiries (contact.email or contact.enquiryTo).',
      );
    }

    const programme = await this.findProgramme(request.programmeSlug, now);

    return this.prisma.$transaction(async (tx) => {
      const since = enquiryWindowStart(now);
      const recent = await tx.enquiry.findMany({
        where: { email, createdAt: { gt: since } },
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true },
        take: ENQUIRIES_PER_WINDOW,
      });

      const oldest = recent[0];
      if (recent.length >= ENQUIRIES_PER_WINDOW && oldest !== undefined) {
        // Counted in a table and not in this process, because a counter in memory is right with
        // one instance and silently wrong with two — `D19`'s argument, and the reason these rows
        // are the memory rather than a second table beside them.
        throw new DomainError('RATE_LIMITED', 'Too many messages from this address. Try again later.', {
          retryAfterSeconds: retryAfterSeconds(oldest.createdAt, now),
        });
      }

      const enquiry = await tx.enquiry.create({
        data: {
          name: request.name.trim(),
          email,
          message: request.message.trim(),
          programmeId: programme?.id ?? null,
          locale: request.locale,
          ip: request.ip,
        },
        select: { id: true },
      });

      await this.notify.run(
        tx,
        {
          // The team's own address and never the visitor's: a recipient taken from the request
          // would make a public form a way to send our mail to anybody.
          recipient: { email: enquiryTo, locale: null },
          subject: { kind: 'enquiry', id: enquiry.id },
        },
        {
          template: 'enquiry_received',
          payload: {
            name: request.name.trim(),
            email,
            message: request.message.trim(),
            // Both languages, not one: the row is read by `dispatch-outbox` and rendered in the
            // recipient's language, which is the team's and not the visitor's.
            programme: programme?.title ?? null,
            locale: request.locale,
          },
        },
      );

      return { enquiryId: enquiry.id };
    });
  }

  /**
   * The trip they named, or nothing when they named none.
   *
   * An address that names no programme a visitor can see is **refused** rather than quietly
   * dropped. The select is filled from the same list the site publishes, so an unknown slug is
   * either a page left open while the programme was unpublished or a hand-made request; in the
   * first case the visitor is told which field to clear and their words survive, and dropping the
   * link silently would send the team a question about a trip with no trip on it.
   */
  private async findProgramme(
    slug: string | null,
    now: Date,
  ): Promise<{ id: string; title: Translated } | null> {
    if (slug === null || slug === '') return null;

    const programme = await this.prisma.programme.findFirst({
      where: { slug, ...visibleToVisitorsWhere(now) },
      select: { id: true, title: true },
    });

    if (programme === null) {
      // `fieldProblem` **is** the whole `details`, not one entry in it. Writing
      // `{ fields: [fieldProblem(...)] }` nests it twice and a form reads nothing — which is
      // exactly what the integration test caught on its first run.
      throw new DomainError(
        'VALIDATION_FAILED',
        'That programme is not one a visitor can see.',
        fieldProblem('programme', 'unknown_programme', 'No published programme has that web address.'),
      );
    }

    return { id: programme.id, title: translatedOf(programme.title) };
  }
}

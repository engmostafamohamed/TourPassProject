import { Injectable } from '@nestjs/common';
import { cairoDay, translatedOf } from '@tourpass/shared';

import { ConfigService } from '../../../../platform/config/config.service.js';
import { isUniqueViolation } from '../../../../platform/database/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { NotifyCommand } from '../../../notifications/index.js';
import { CompanyTermsQuery } from '../../../settings/index.js';
import { balanceReminderDue, outstandingMinor, type BalanceReminderKind } from '../../domain/balance.js';
import type { BookingStatus } from '../../domain/booking.js';
import { tripLink } from '../../domain/trip-link.js';

/** What one run did, for the job's log line and for a test to assert on. */
export interface ReminderReport {
  /** Bookings the query offered, before the rule was applied. */
  considered: number;
  soon: number;
  due: number;
  /** Already reminded of that kind — the unique key did its job. */
  alreadySent: number;
}

/**
 * How many bookings one run looks at.
 *
 * The window is the same every day, so a normal day has a handful. The cap exists for the day
 * after the job has been off for a week, where one run should not hold the database for minutes
 * and retry the whole lot on one failure — it runs again tomorrow, and the oldest due date is
 * served first.
 */
const BATCH = 200;

/**
 * Reminds a customer, once, that the rest of their trip is due — `UC-B14`'s second criterion.
 *
 * **"Each kind once, never more" is the unique key, not a query.** `balance_reminders` has
 * `@@unique([bookingId, kind])` and has had since `TP-88`; the insert is what detects a repeat,
 * caught as `P2002`. A "have we sent this?" query beforehand is the shape two runs at once both
 * pass, and two workers is what this product is built for (`D13`).
 *
 * **The reminder row and the email are written in one transaction.** Either the customer is
 * recorded as reminded *and* a message is queued, or neither happened and tomorrow's run tries
 * again. A row without a message is a reminder nobody receives and nothing will ever send; a
 * message without a row is a reminder sent every day until they pay.
 *
 * One transaction per booking rather than one for the batch: a single booking whose customer row
 * is odd must not stop everybody else's reminder, and there is nothing to make consistent
 * *between* two different customers' emails.
 */
@Injectable()
export class SendBalanceRemindersCommand {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notify: NotifyCommand,
    private readonly config: ConfigService,
    private readonly companyTerms: CompanyTermsQuery,
  ) {}

  async run(today: string = cairoDay()): Promise<ReminderReport> {
    const candidates = await this.candidates(today);
    // Read live rather than from the booking's snapshot, and that is the one of the three
    // terms that is deliberately not frozen: when a reminder goes out is an operating
    // preference, while what is owed and when it falls due are terms of the agreement (`D53`).
    const company = await this.companyTerms.run();
    const report: ReminderReport = { considered: candidates.length, soon: 0, due: 0, alreadySent: 0 };

    for (const booking of candidates) {
      const kind = balanceReminderDue(
        {
          status: booking.status as BookingStatus,
          startDate: booking.startDate.toISOString().slice(0, 10),
          balanceDueOn: booking.balanceDueOn?.toISOString().slice(0, 10) ?? null,
          totalMinor: booking.totalMinor,
          paidMinor: booking.paidMinor,
        },
        booking.programme.reminderDays ?? company.reminderDays,
        today,
      );

      if (kind === null) continue;

      const sent = await this.remind(booking, kind, today);
      if (sent) report[kind] += 1;
      else report.alreadySent += 1;
    }

    return report;
  }

  /**
   * The bookings that could owe a reminder today.
   *
   * Deliberately wider than the rule: this asks PostgreSQL only for what an index can answer —
   * confirmed, a balance date that has come within a month, a trip that has not started — and
   * `balanceReminderDue` decides. Pushing the whole rule into SQL would mean the thing that
   * decides when a customer is emailed lives in a `where` clause no unit test can read, and
   * `reminderDays` differs per programme.
   */
  private candidates(today: string) {
    const monthAhead = new Date(Date.parse(`${today}T00:00:00Z`) + 30 * 86_400_000);

    return this.prisma.booking.findMany({
      where: {
        status: 'confirmed',
        balanceDueOn: { not: null, lte: monthAhead },
        startDate: { gte: new Date(`${today}T00:00:00Z`) },
      },
      orderBy: { balanceDueOn: 'asc' },
      take: BATCH,
      select: {
        id: true,
        ref: true,
        status: true,
        startDate: true,
        balanceDueOn: true,
        currency: true,
        totalMinor: true,
        paidMinor: true,
        customer: { select: { firstName: true, email: true, locale: true } },
        programme: { select: { title: true, reminderDays: true } },
      },
    });
  }

  /** Records the reminder and queues its email, together. False when it had already been sent. */
  private async remind(
    booking: Awaited<ReturnType<SendBalanceRemindersCommand['candidates']>>[number],
    kind: BalanceReminderKind,
    today: string,
  ): Promise<boolean> {
    const amountMinor = outstandingMinor(booking);
    const dueOn = booking.balanceDueOn?.toISOString().slice(0, 10) ?? today;

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.balanceReminder.create({
          data: { bookingId: booking.id, kind, channel: 'email', amountMinor, sentAt: new Date() },
        });

        await this.notify.run(
          tx,
          {
            recipient: { email: booking.customer.email, locale: booking.customer.locale },
            subject: { kind: 'booking', id: booking.id },
          },
          {
            template: 'balance_due',
            payload: {
              reference: booking.ref,
              firstName: booking.customer.firstName,
              kind,
              programme: translatedOf(booking.programme.title),
              startDate: booking.startDate.toISOString().slice(0, 10),
              currency: booking.currency,
              amountMinor,
              dueOn,
              payUrl: tripLink(this.config.publicAppUrl, booking.ref),
            },
          },
        );
      });

      return true;
    } catch (error) {
      // The one expected failure, and the whole point: this kind has already gone out. Nothing
      // was written, because the transaction took the message with it.
      if (isAlreadyReminded(error)) return false;

      throw error;
    }
  }
}

/** A unique violation on `balance_reminders(booking_id, kind)`: somebody else sent this one. */
const isAlreadyReminded = isUniqueViolation;

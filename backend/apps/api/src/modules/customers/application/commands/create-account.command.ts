import { Injectable } from '@nestjs/common';
import { DomainError, fieldProblem } from '@tourpass/shared';

import { hashPassword } from '../../../../platform/crypto/index.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { normalizeEmail } from '../../domain/email.js';
import { assertPasswordAllowed } from '../../domain/password.js';

/** What the person gives, at the end of booking (`D38`) or wherever else an account is made. */
export interface NewAccount {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  /** The number to reach them on. Unique across customers, so two accounts cannot share one. */
  phone?: string | null;
  /**
   * Whether they agreed to be contacted on WhatsApp.
   *
   * The prototype ticked this box by default. Law 151 of 2020 expects consent to be given rather
   * than assumed, so the caller sends what the person actually chose and `false` is the default
   * everywhere above this (`D38`, the open item).
   */
  whatsappOptIn?: boolean;
  /** Which screen asked. Stored with the consent, because "where" is part of proving it. */
  consentSource?: string;
  locale?: string;
  country?: string | null;
}

export interface CreatedCustomer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

/**
 * Creates a customer account.
 *
 * `D38` puts this at the end of booking: the visitor browses, picks a trip, confirms, and only
 * then gives an email, a password and a number. This command is what that step calls — and what
 * any other way of making an account calls — so the password rule, the consent record and the
 * "that address already has an account" answer exist once rather than per caller.
 *
 * The session is not started here. A session is a cookie on an HTTP response, and this must stay
 * callable from the booking transaction and from a job; the portal starts it.
 */
@Injectable()
export class CreateAccountCommand {
  constructor(private readonly prisma: PrismaService) {}

  async run(account: NewAccount): Promise<CreatedCustomer> {
    // Before anything is saved, and before the password is even hashed (`UC-B15`).
    assertPasswordAllowed(account.password);

    const email = normalizeEmail(account.email);
    const passwordHash = await hashPassword(account.password);
    const whatsappOptIn = account.whatsappOptIn ?? false;
    const now = new Date();

    try {
      const customer = await this.prisma.customer.create({
        data: {
          email,
          passwordHash,
          firstName: account.firstName.trim(),
          lastName: account.lastName.trim(),
          phone: account.phone?.trim() || null,
          locale: account.locale ?? 'en',
          country: account.country ?? null,
          consent: {
            create: {
              whatsappOptIn,
              // Null when nothing was agreed to: an `optInAt` on a `false` opt-in would read
              // as consent in any report that goes looking for one.
              optInAt: whatsappOptIn ? now : null,
              optInSource: whatsappOptIn ? (account.consentSource ?? null) : null,
            },
          },
        },
        select: { id: true, email: true, firstName: true, lastName: true },
      });

      return customer;
    } catch (error) {
      throw alreadyTaken(error) ?? error;
    }
  }
}

/**
 * "That address already has an account", from the unique index rather than from a check first.
 *
 * Reading the row before inserting it would be the obvious way, and it has a race in it: two
 * requests a millisecond apart both find nothing and both insert, and one of them gets a 500.
 * The index is the only thing that actually knows, so the index is what is asked.
 *
 * Returns the error to throw, or undefined when this was something else entirely.
 */
function alreadyTaken(error: unknown): DomainError | undefined {
  const index = uniqueIndexOf(error);
  if (!index) return undefined;

  if (index.includes('email')) {
    return new DomainError(
      'EMAIL_TAKEN',
      'That email already has an account.',
      fieldProblem('email', 'taken', 'That email already has an account.'),
    );
  }
  if (index.includes('phone')) {
    return new DomainError(
      'PHONE_TAKEN',
      'That phone number is already on another account.',
      fieldProblem('phone', 'taken', 'That phone number is already on another account.'),
    );
  }

  // A unique index we did not expect to hit. Saying EMAIL_TAKEN here would send the person to
  // the sign-in page for a reason that is not true.
  return undefined;
}

/**
 * The name of the unique index a `P2002` failed on, or undefined if this is not one.
 *
 * **Prisma 7 does not fill in `meta.target`.** It talks to PostgreSQL through a driver adapter
 * (`@prisma/adapter-pg`, which it refuses to run without), and the adapter reports the database's
 * own constraint name instead:
 *
 *     meta.driverAdapterError.cause.constraint.index === 'customers_email_key'
 *
 * The first version of this read `meta.target`, which is the shape the old query engine used. It
 * type-checked, it passed eight unit tests written against a hand-made error of that shape, and
 * a duplicate email answered **500** on the running API. A test double is only worth having if
 * it is wrong in the same places the real thing is, so the one in `create-account.command.spec.ts`
 * is now a copy of what a real PostgreSQL violation actually looks like.
 */
function uniqueIndexOf(error: unknown): string | undefined {
  const failure = error as {
    code?: unknown;
    meta?: { driverAdapterError?: { cause?: { constraint?: { index?: unknown } } } };
  };
  if (failure.code !== 'P2002') return undefined;

  const index = failure.meta?.driverAdapterError?.cause?.constraint?.index;
  return typeof index === 'string' ? index : undefined;
}

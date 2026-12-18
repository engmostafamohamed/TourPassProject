import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { normalizeEmail } from '../../domain/email.js';
import { normalizePhone } from '../../domain/phone.js';

/** Which of the two found them. Worth knowing: a phone match on a different address is a person
 *  who has changed their email, and a human may want to look at it one day. */
export type MatchedOn = 'email' | 'phone';

export interface MatchedCustomer {
  id: string;
  matchedOn: MatchedOn;
  /** For the confirmation: "we found your account" reads better with the name on it. */
  firstName: string;
}

/**
 * The customer a booking's contact details belong to, if any.
 *
 * `UC-B04`'s third acceptance criterion: "an email or phone that matches an existing customer
 * attaches the booking to that customer and no duplicate is created". Attaching is `TP-41`'s
 * job, inside the booking transaction; this is the half that answers *who*.
 *
 * **There is deliberately no endpoint for this.** An anonymous visitor who could ask "does
 * this email have an account" could ask it about anybody's — it is an account-enumeration
 * oracle, and the booking form would be a free one. The lookup happens on the server while the
 * booking is being made and its answer never travels on its own. `POST /auth/register` answering
 * `EMAIL_TAKEN` is a different thing: that is somebody submitting a password for an address they
 * claim, not a question anyone can ask about a stranger.
 *
 * Both columns are unique, so there is at most one of each. The email is tried first: it is
 * what a person signs in with, and if the two disagree the address is the stronger claim.
 */
@Injectable()
export class FindCustomerByContactQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(contact: { email: string; phone?: string | null }): Promise<MatchedCustomer | null> {
    const email = normalizeEmail(contact.email);
    const byEmail = await this.prisma.customer.findUnique({
      where: { email },
      select: { id: true, firstName: true },
    });

    if (byEmail) return { id: byEmail.id, matchedOn: 'email', firstName: byEmail.firstName };

    const phone = contact.phone ? normalizePhone(contact.phone) : null;
    if (phone === null) return null;

    // E.164, the one spelling the register stores. Without `normalizePhone` the booking form's
    // `01001234567` would never find the account that signed up as `+201001234567`, and this
    // criterion would never fire and never fail a test either.
    const byPhone = await this.prisma.customer.findUnique({
      where: { phone },
      select: { id: true, firstName: true },
    });

    return byPhone ? { id: byPhone.id, matchedOn: 'phone', firstName: byPhone.firstName } : null;
  }
}

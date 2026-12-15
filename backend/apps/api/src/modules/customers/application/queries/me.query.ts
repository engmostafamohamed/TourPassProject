import { Injectable } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';

import { PrismaService } from '../../../../platform/database/prisma.service.js';

/** The signed-in customer, as their own dashboard needs them. Never another customer. */
export interface CustomerProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  country: string | null;
  locale: string;
  /** What they agreed to be contacted about. Absent consent reads as no consent. */
  whatsappOptIn: boolean;
  newsletter: boolean;
}

/**
 * Who am I.
 *
 * The session cookie is `httpOnly`, so the browser cannot read who it belongs to — asking the
 * API is the only way a page knows whether it has a signed-in customer and what to call them.
 * Every signed-in portal has one of these, which is why the frontend plan names it
 * `features/auth/session.ts` reading "this portal's /me endpoint".
 *
 * It takes the id from the actor the session middleware already resolved, never from the
 * request, so there is nothing here to ask for someone else's profile with.
 */
@Injectable()
export class MeQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(customerId: string): Promise<CustomerProfile> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        country: true,
        locale: true,
        consent: { select: { whatsappOptIn: true, newsletter: true } },
      },
    });

    // The session named a customer who is not there any more: deleted under a privacy request
    // while the cookie was still in a browser. Not a 404 on `/auth/me` — there is nobody to show
    // a "not found" page to — so it reads as a session that no longer signs anyone in.
    if (!customer) {
      throw new DomainError('UNAUTHENTICATED', 'This session no longer names an account.');
    }

    const { consent, ...profile } = customer;
    return {
      ...profile,
      whatsappOptIn: consent?.whatsappOptIn ?? false,
      newsletter: consent?.newsletter ?? false,
    };
  }
}

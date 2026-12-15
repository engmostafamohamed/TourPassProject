import { z } from 'zod';

import type { CustomerProfile } from '../../../../modules/customers/index.js';

/**
 * What `GET /auth/me` answers with, and what signing in and registering answer with.
 *
 * The session cookie is `httpOnly`, so a page cannot read who it belongs to. This is the only
 * way the dashboard knows whether anyone is signed in and what to call them — which is why
 * signing in returns the same body rather than an empty 204 the page would have to follow up on.
 *
 * It carries the account's own details and nothing about anybody else's.
 */
export const customerResponseSchema = z
  .object({
    id: z.uuid().describe("The customer's id. Theirs, and the only one this endpoint will ever return."),
    email: z.string().describe('Lower-cased, which is the one spelling the account is held under.'),
    firstName: z.string().describe('What to call them.'),
    lastName: z.string().describe('For the invoice and the travel documents.'),
    phone: z.string().nullable().describe('The number on the account, or null if they gave none.'),
    country: z.string().nullable().describe('ISO 3166-1 alpha-2, or null.'),
    locale: z
      .string()
      .describe('The language their emails and invoices are written in.')
      .meta({ example: 'en' }),
    whatsappOptIn: z
      .boolean()
      .describe('Whether they agreed to WhatsApp. False when no consent row exists at all.'),
    newsletter: z.boolean().describe('Whether they agreed to the newsletter.'),
  })
  .meta({
    id: 'Customer',
    example: {
      id: '019396aa-0000-7000-8000-000000000001',
      email: 'nour@example.com',
      firstName: 'Nour',
      lastName: 'Hassan',
      phone: '+201001234567',
      country: 'EG',
      locale: 'en',
      whatsappOptIn: false,
      newsletter: false,
    },
  });

/** A body this contract describes is a body the module actually returns. */
export type CustomerResponseDto = z.infer<typeof customerResponseSchema>;
export const CUSTOMER_RESPONSE_MATCHES_THE_QUERY: (profile: CustomerProfile) => CustomerResponseDto = (
  profile,
) => profile;

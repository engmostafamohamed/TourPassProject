import { DEFAULT_LANGUAGE, LANGUAGES } from '@tourpass/shared';
import { z } from 'zod';

import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../../../../modules/customers/index.js';

/**
 * What `POST /auth/register` takes.
 *
 * The two length bounds come from `modules/customers/domain/password.ts`, not from numbers typed
 * again here: the rule is the module's, and the command enforces it a second time because it is
 * also called from the booking flow, where no DTO runs at all.
 */
export const registerBodySchema = z
  .object({
    // `z.email()` and not `z.string().trim().pipe(z.email())`, which would accept a pasted
    // leading space: a pipe's *input* schema is a bare string, so the contract would stop saying
    // `format: email` and stop carrying the pattern — and what the contract says is the whole
    // point of writing these schemas here. A surrounding space is a 422 naming this field, which
    // a form shows under the input. Case is the one that matters, and the module folds it
    // (`domain/email.ts`): without that, `Nour@` and `nour@` would be two accounts.
    email: z
      .email('That is not an email address.')
      .describe('Where the booking confirmation goes, and the address they sign in with.')
      .meta({ example: 'nour@example.com' }),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `At least ${MIN_PASSWORD_LENGTH} characters.`)
      .max(MAX_PASSWORD_LENGTH, `At most ${MAX_PASSWORD_LENGTH} characters.`)
      .describe(
        `At least ${MIN_PASSWORD_LENGTH} characters, and nothing else asked of it — no required ` +
          'digit, no required symbol. Length is the only rule (D38).',
      )
      .meta({ example: 'the nile is long' }),
    firstName: z.string().min(1).describe('What to call them.').meta({ example: 'Nour' }),
    lastName: z
      .string()
      .min(1)
      .describe('For the invoice and the travel documents.')
      .meta({ example: 'Hassan' }),
    phone: z
      .string()
      .min(1)
      .nullish()
      .describe('The WhatsApp number to reach them on, in E.164. One number per account.')
      .meta({ example: '+201001234567' }),
    whatsappOptIn: z
      .boolean()
      .default(false)
      .describe(
        'Whether they agreed to be contacted on WhatsApp. **Starts false**: Law 151 of 2020 ' +
          'expects consent to be given rather than assumed, and the prototype ticked this box ' +
          'by default (D38).',
      )
      .meta({ example: false }),
    locale: z
      .enum(LANGUAGES)
      .default(DEFAULT_LANGUAGE)
      .describe('Which language their emails and invoices are written in.')
      .meta({ example: 'en' }),
    country: z
      .string()
      .min(2)
      .nullish()
      .describe('Where they are travelling from, as an ISO 3166-1 alpha-2 code.')
      .meta({ example: 'EG' }),
  })
  .meta({ id: 'Register' });

export type RegisterBodyDto = z.infer<typeof registerBodySchema>;

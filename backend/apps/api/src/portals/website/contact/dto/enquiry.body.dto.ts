import { DEFAULT_LANGUAGE, LANGUAGES } from '@tourpass/shared';
import { z } from 'zod';

import {
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MIN_MESSAGE_LENGTH,
} from '../../../../modules/messaging/index.js';

/**
 * What `POST /contact` accepts (`UC-W08`).
 *
 * **The three fields are the prototype's own** (`submitForm` in `design/tourpass.html`): a name,
 * an address that looks like one, and at least ten characters of message. The bounds are
 * imported from the module that owns the rule rather than written again here, so the sentence
 * the endpoint publishes and the rule that enforces it cannot drift.
 *
 * **The programme is not the prototype's.** Its form has no such field at all; the criterion
 * names one, and it earns its place because the whole point of the page is "ask us before you
 * pay" — a question about a trip is far more useful to answer when it says which trip. It is
 * optional, and a slug no visitor can see is refused rather than dropped.
 */
export const enquiryBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Please tell us your name.')
    .max(MAX_NAME_LENGTH)
    .describe('Who is writing, as they typed it.')
    .meta({ example: 'Sarah Whitfield' }),
  email: z
    .email('That address does not look right.')
    .max(120)
    .describe('Where the reply goes. Stored in one spelling, lower-cased.')
    .meta({ example: 'sarah@example.com' }),
  message: z
    .string()
    .trim()
    .min(MIN_MESSAGE_LENGTH, `A little more detail, please (${String(MIN_MESSAGE_LENGTH)}+ characters).`)
    .max(MAX_MESSAGE_LENGTH)
    .describe('What they want to ask.')
    .meta({ example: 'Which dates are left on the Luxor and Aswan trip in March, for two adults?' }),
  programme: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .nullable()
    .default(null)
    .describe("Optional. The programme's slug, as the catalogue lists it.")
    .meta({ example: 'luxaswan5' }),
  locale: z
    // The two languages `v1.0.0` ships (`D50`). It is here because somebody has to answer this
    // message, and the only moment anybody knows which language it was written in is now.
    .enum(LANGUAGES)
    .default(DEFAULT_LANGUAGE)
    .describe('Which language the message is written in, so a reply starts in the right one.'),
});

export type EnquiryBody = z.infer<typeof enquiryBodySchema>;

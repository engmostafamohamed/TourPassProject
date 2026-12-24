import { DEFAULT_LANGUAGE, LANGUAGES } from '@tourpass/shared';
import { z } from 'zod';

/**
 * What `POST /waitlist` accepts (`UC-B07`).
 *
 * **The email is required and the phone is not**, which is the one place this departs from the
 * prototype. `design/tourpass-booking.html` asks for a single "WhatsApp number or e-mail" and
 * stores whichever arrives, so an entry can exist with no address at all — and the story's own
 * second criterion is that a freed seat is *offered by email*. An entry with only a WhatsApp
 * number could not be offered anything until `v1.4.0`, and `waitlist_entries.email` has been
 * `NOT NULL` since `TP-88`. The number is still collected, because it is what the team would use
 * to chase a reply, and because WhatsApp is how this business actually reaches people.
 *
 * The lengths are the prototype's own (`pxWaitAdd` slices name to 80, phone to 30, email to 120).
 * The traveller ceiling is **not**: it clamps to 20 regardless of what the programme sells, which
 * stores a party that can never be offered a seat. 24 here is the quote's own bound, and the real
 * ceiling is the programme's `maxPax`, applied in `JoinWaitlistCommand` where the schedule is
 * known.
 */

const MAX_TRAVELLERS = 24;

export const joinWaitlistBodySchema = z.object({
  programme: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .describe("The programme's slug, as the catalogue lists it.")
    .meta({ example: 'luxaswan5' }),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'A departure date is a calendar day, as 2027-03-06.')
    .describe('The departure day being waited for. A date with no departure is refused.')
    .meta({ example: '2027-03-06' }),
  name: z
    .string()
    .trim()
    .min(1, 'A name is needed to tell the team who is waiting.')
    .max(80)
    .describe('Who is waiting, as they wrote it.')
    .meta({ example: 'Nour Hassan' }),
  email: z
    .email('That does not look like an email address.')
    .max(120)
    .describe('Where the offer is sent when a seat frees up. Stored lower-cased, one per departure.')
    .meta({ example: 'nour@example.com' }),
  phone: z
    .string()
    .trim()
    .max(30)
    .nullable()
    .default(null)
    .describe('Optional. Stored in E.164, the same spelling a booking stores (TP-44).')
    .meta({ example: '+201001234567' }),
  travellers: z
    .int()
    .min(1)
    .max(MAX_TRAVELLERS)
    .describe("How many are travelling together. Refused above the programme's booking maximum.")
    .meta({ example: 4 }),
  locale: z
    // The two languages `v1.0.0` ships (`D50`), which is also what every piece of translated text
    // in this API carries (`platform/http/translated.schema.ts`). It is here because the offer is an
    // email written to a person, and the only moment anybody knows which language they were
    // reading is the moment they ask.
    .enum(LANGUAGES)
    .default(DEFAULT_LANGUAGE)
    .describe('Which language to write the offer in.'),
});

export type JoinWaitlistBody = z.infer<typeof joinWaitlistBodySchema>;

import { formatCount, formatDay, formatCairoMoment, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Facts, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * A seat came free on a date somebody is waiting for — `TP-47`'s second acceptance criterion,
 * which `TP-78` is the job that sends.
 *
 * **The copy is ours.** The prototype's waitlist offers a seat inside the app and sends nothing.
 *
 * It says how long the offer lasts and nothing about a queue position: `TP-78` offers a freed
 * seat to whoever still *fits*, so there is no line to be third in.
 *
 * **"Seats held for you" is a promise the product keeps.** `seatsLeft` subtracts a live offer
 * exactly as it subtracts a sold seat, so nobody else can take them while this email is open,
 * and the button is the only thing that claims them. The wording was written before the job
 * existed; `TP-78` built the hold rather than softening it to the prototype's "book it before it
 * fills", because somebody opening this twenty hours later and finding the date full again is
 * back at the dead end the waitlist exists to close.
 */
const schema = z.object({
  firstName: z.string(),
  programme: z.object({ en: z.string(), ar: z.string() }),
  startDate: z.string(),
  seats: z.number().int().positive(),
  /**
   * The moment the offer lapses and the seats are passed on, as an ISO instant.
   *
   * A moment and not a day, which `TP-78` had to change: an offer lasts 24 hours from when it
   * was made, so one made at 23:00 dies at 23:00 the next evening — and a reader shown only
   * "28 December" would believe they had until midnight. `formatCairoMoment` prints the hour with it,
   * in Cairo.
   */
  offerExpiresAt: z.iso.datetime(),
  bookUrl: z.string(),
});

export type SeatAvailablePayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'A seat is free on your date', ar: 'تم توفر مقعد في تاريخك' };

const SAY = {
  greeting: { en: 'Hello {name},', ar: 'مرحبًا {name}،' } satisfies Say,
  intro: {
    en: 'Room has come free on the date you were waiting for. It is yours to book until the date below.',
    ar: 'توفر مكان في التاريخ الذي كنت تنتظره، وهو محجوز لك حتى التاريخ التالي.',
  } satisfies Say,
  afterwards: {
    en: 'After that we offer it to the next traveller waiting.',
    ar: 'بعد ذلك نعرضه على المسافر التالي في قائمة الانتظار.',
  } satisfies Say,
  trip: { en: 'Trip', ar: 'الرحلة' } satisfies Say,
  departs: { en: 'Departs', ar: 'موعد السفر' } satisfies Say,
  seats: { en: 'Seats held for you', ar: 'المقاعد المحجوزة لك' } satisfies Say,
  until: { en: 'Yours until', ar: 'محجوزة حتى' } satisfies Say,
  book: { en: 'Book these seats', ar: 'احجز هذه المقاعد' } satisfies Say,
};

export const seatAvailable: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);

    return {
      subject: SUBJECT[language],
      element: (
        <Layout
          language={language}
          audience="customer"
          preview={`${SUBJECT[language]} · ${data.programme[language]}`}
        >
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.greeting[language].replace('{name}', data.firstName)}</Para>
          <Para>{SAY.intro[language]}</Para>
          <Facts
            rows={[
              [SAY.trip[language], data.programme[language]],
              [SAY.departs[language], formatDay(data.startDate, language)],
              [SAY.seats[language], formatCount(data.seats, language)],
              [SAY.until[language], formatCairoMoment(new Date(data.offerExpiresAt), language)],
            ]}
          />
          <Action href={data.bookUrl}>{SAY.book[language]}</Action>
          <Para>{SAY.afterwards[language]}</Para>
        </Layout>
      ),
    };
  },
};

import { formatDay, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Facts, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * The seats were held, nothing was paid, and `TP-76`'s job gave them back.
 *
 * **The copy is ours**, and it is written to be read by somebody who did nothing wrong: a hold
 * lapses because a card was not finished, which is as often our checkout's fault as theirs. It
 * says the seats are free rather than that the booking failed, and it links straight back to the
 * programme so booking again is one step.
 */
const schema = z.object({
  reference: z.string(),
  firstName: z.string(),
  programme: z.object({ en: z.string(), ar: z.string() }),
  startDate: z.string(),
  bookUrl: z.string(),
});

export type HoldExpiredPayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'Your held seats were released', ar: 'تم إلغاء حجز مقاعدك المؤقت' };

const SAY = {
  greeting: { en: 'Hello {name},', ar: 'مرحبًا {name}،' } satisfies Say,
  intro: {
    en: 'We held these seats for you while your payment was finished, and the hold has now run out, so they are back on sale.',
    ar: 'حجزنا هذه المقاعد لك مؤقتًا حتى يكتمل الدفع، وانتهت مدة الحجز المؤقت، فعادت المقاعد للبيع.',
  } satisfies Say,
  again: {
    en: 'Nothing has been charged. If you still want the trip, you can book it again below.',
    ar: 'لم يتم خصم أي مبلغ. إذا كنت ما زلت ترغب في الرحلة فيمكنك حجزها من جديد.',
  } satisfies Say,
  reference: { en: 'Reference', ar: 'رقم الحجز' } satisfies Say,
  trip: { en: 'Trip', ar: 'الرحلة' } satisfies Say,
  departs: { en: 'Departs', ar: 'موعد السفر' } satisfies Say,
  book: { en: 'Book again', ar: 'احجز من جديد' } satisfies Say,
};

export const holdExpired: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);

    return {
      subject: SUBJECT[language],
      element: (
        <Layout language={language} audience="customer" preview={`${SUBJECT[language]} · ${data.reference}`}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.greeting[language].replace('{name}', data.firstName)}</Para>
          <Para>{SAY.intro[language]}</Para>
          <Facts
            rows={[
              [SAY.reference[language], data.reference],
              [SAY.trip[language], data.programme[language]],
              [SAY.departs[language], formatDay(data.startDate, language)],
            ]}
          />
          <Para>{SAY.again[language]}</Para>
          <Action href={data.bookUrl}>{SAY.book[language]}</Action>
        </Layout>
      ),
    };
  },
};

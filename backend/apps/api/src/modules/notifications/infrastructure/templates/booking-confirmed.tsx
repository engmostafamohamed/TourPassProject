import { formatDay, formatMoney, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Facts, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * `TP-53`'s first criterion: a confirmed booking's confirmation.
 *
 * The wording is the prototype's own notification — "Booking confirmed · TP-CAIR-3263" and
 * "تم تأكيد الحجز" (`seed-db.json` → `notes`) — so a customer who reads this and then opens the
 * app sees the same sentence twice rather than two descriptions of one event.
 */
const schema = z.object({
  reference: z.string(),
  firstName: z.string(),
  programme: z.object({ en: z.string(), ar: z.string() }),
  startDate: z.string(),
  currency: z.string(),
  totalMinor: z.number().int(),
  paidMinor: z.number().int(),
  balanceMinor: z.number().int(),
  /** Null when nothing is left to pay. */
  balanceDueOn: z.string().nullable(),
  tripUrl: z.string(),
  /**
   * The invoice issued with this booking (`TP-371`), or null.
   *
   * Nullable because every message already written into the outbox before `TP-371` landed has no
   * such field, and a template that refused to render one of those would lose a confirmation
   * somebody is owed.
   */
  invoiceNumber: z.string().nullable().default(null),
});

export type BookingConfirmedPayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'Booking confirmed', ar: 'تم تأكيد الحجز' };

const SAY = {
  greeting: { en: 'Hello {name},', ar: 'مرحبًا {name}،' } satisfies Say,
  confirmed: {
    en: 'Your booking is confirmed. Everything below is settled — we will be in touch before you travel.',
    ar: 'حجزك مؤكد. كل ما يلي مثبت، وسنتواصل معك قبل السفر.',
  } satisfies Say,
  balance: {
    en: 'The rest is due before you travel. You can pay it from your trip at any time.',
    ar: 'باقي المبلغ مستحق قبل السفر، ويمكنك دفعه من رحلتك في أي وقت.',
  } satisfies Say,
  reference: { en: 'Reference', ar: 'رقم الحجز' } satisfies Say,
  invoice: { en: 'Invoice', ar: 'رقم الفاتورة' } satisfies Say,
  trip: { en: 'Trip', ar: 'الرحلة' } satisfies Say,
  departs: { en: 'Departs', ar: 'موعد السفر' } satisfies Say,
  total: { en: 'Total', ar: 'الإجمالي' } satisfies Say,
  paid: { en: 'Paid', ar: 'المدفوع' } satisfies Say,
  outstanding: { en: 'Still to pay', ar: 'المتبقي' } satisfies Say,
  dueBy: { en: 'Due by', ar: 'يُدفع قبل' } satisfies Say,
  openTrip: { en: 'Open my trip', ar: 'افتح رحلتي' } satisfies Say,
};

export const bookingConfirmed: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);
    const money = (minor: number): string => formatMoney(minor, data.currency, language);

    const rows: [string, string][] = [
      [SAY.reference[language], data.reference],
      [SAY.trip[language], data.programme[language]],
      [SAY.departs[language], formatDay(data.startDate, language)],
      [SAY.total[language], money(data.totalMinor)],
      [SAY.paid[language], money(data.paidMinor)],
    ];

    // `TP-45`'s second criterion, met at last: the confirmation carries the invoice it was
    // issued under. Omitted rather than shown blank when there is none — a row reading
    // "Invoice —" invites a question nobody can answer.
    if (data.invoiceNumber) rows.push([SAY.invoice[language], data.invoiceNumber]);

    if (data.balanceMinor > 0) {
      rows.push([SAY.outstanding[language], money(data.balanceMinor)]);
      if (data.balanceDueOn) rows.push([SAY.dueBy[language], formatDay(data.balanceDueOn, language)]);
    }

    return {
      subject: `${SUBJECT[language]} · ${data.reference}`,
      element: (
        <Layout language={language} audience="customer" preview={`${SUBJECT[language]} · ${data.reference}`}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.greeting[language].replace('{name}', data.firstName)}</Para>
          <Para>{SAY.confirmed[language]}</Para>
          <Facts rows={rows} />
          {data.balanceMinor > 0 ? <Para>{SAY.balance[language]}</Para> : null}
          <Action href={data.tripUrl}>{SAY.openTrip[language]}</Action>
        </Layout>
      ),
    };
  },
};

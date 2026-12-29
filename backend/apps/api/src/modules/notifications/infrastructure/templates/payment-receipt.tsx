import { formatDay, formatMoney, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Facts, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * What was received, for one payment.
 *
 * The prototype's own notification is the model: "Payment confirmed · TP-CAIR-3263 — $523
 * received. Your booking is confirmed." The amount is the first thing on the page because it is
 * the one figure the reader is checking.
 */
const schema = z.object({
  reference: z.string(),
  firstName: z.string(),
  currency: z.string(),
  amountMinor: z.number().int(),
  paidOn: z.string(),
  /** What is left on the booking after this payment. Zero when it is settled. */
  balanceMinor: z.number().int(),
  balanceDueOn: z.string().nullable(),
  tripUrl: z.string(),
});

export type PaymentReceiptPayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'Payment received', ar: 'تم استلام الدفعة' };

const SAY = {
  greeting: { en: 'Hello {name},', ar: 'مرحبًا {name}،' } satisfies Say,
  received: {
    en: 'Thank you — we have received your payment. Keep this email as your receipt.',
    ar: 'شكرًا لك، استلمنا دفعتك. احتفظ بهذه الرسالة كإيصال.',
  } satisfies Say,
  settled: {
    en: 'Your booking is paid in full. Nothing further is due.',
    ar: 'حجزك مدفوع بالكامل، ولا يوجد مبلغ مستحق.',
  } satisfies Say,
  remaining: {
    en: 'The rest of your trip is still to pay.',
    ar: 'باقي قيمة الرحلة ما زال مستحقًا.',
  } satisfies Say,
  reference: { en: 'Reference', ar: 'رقم الحجز' } satisfies Say,
  amount: { en: 'Amount received', ar: 'المبلغ المستلم' } satisfies Say,
  paidOn: { en: 'Received on', ar: 'تاريخ الاستلام' } satisfies Say,
  outstanding: { en: 'Still to pay', ar: 'المتبقي' } satisfies Say,
  dueBy: { en: 'Due by', ar: 'يُدفع قبل' } satisfies Say,
  openTrip: { en: 'Open my trip', ar: 'افتح رحلتي' } satisfies Say,
};

export const paymentReceipt: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);
    const money = (minor: number): string => formatMoney(minor, data.currency, language);
    const settled = data.balanceMinor <= 0;

    const rows: [string, string][] = [
      [SAY.reference[language], data.reference],
      [SAY.amount[language], money(data.amountMinor)],
      [SAY.paidOn[language], formatDay(data.paidOn, language)],
    ];

    if (!settled) {
      rows.push([SAY.outstanding[language], money(data.balanceMinor)]);
      if (data.balanceDueOn) rows.push([SAY.dueBy[language], formatDay(data.balanceDueOn, language)]);
    }

    return {
      subject: `${SUBJECT[language]} · ${money(data.amountMinor)}`,
      element: (
        <Layout language={language} audience="customer" preview={`${SUBJECT[language]} · ${data.reference}`}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.greeting[language].replace('{name}', data.firstName)}</Para>
          <Para>{SAY.received[language]}</Para>
          <Facts rows={rows} />
          <Para>{settled ? SAY.settled[language] : SAY.remaining[language]}</Para>
          <Action href={data.tripUrl}>{SAY.openTrip[language]}</Action>
        </Layout>
      ),
    };
  },
};

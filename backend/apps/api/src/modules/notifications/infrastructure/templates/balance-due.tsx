import { formatDay, formatMoney, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Facts, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * The balance reminder, in both of the kinds `BalanceReminder` records.
 *
 * `soon` and `due` are the prototype's own two reminders, word for word — "Your balance is due
 * soon" / "باقي المبلغ مستحق قريبًا" and "Your balance is due today" / "باقي المبلغ مستحق اليوم".
 * One template rather than two, because the difference is a sentence and a date: splitting them
 * would be two files that have to be kept saying the same thing.
 */
const schema = z.object({
  reference: z.string(),
  firstName: z.string(),
  kind: z.enum(['soon', 'due']),
  programme: z.object({ en: z.string(), ar: z.string() }),
  startDate: z.string(),
  currency: z.string(),
  amountMinor: z.number().int(),
  dueOn: z.string(),
  payUrl: z.string(),
});

export type BalanceDuePayload = z.infer<typeof schema>;

const SUBJECT = {
  soon: { en: 'Your balance is due soon', ar: 'باقي المبلغ مستحق قريبًا' } satisfies Say,
  due: { en: 'Your balance is due today', ar: 'باقي المبلغ مستحق اليوم' } satisfies Say,
};

const SAY = {
  greeting: { en: 'Hello {name},', ar: 'مرحبًا {name}،' } satisfies Say,
  soon: {
    en: 'Your trip is coming up and the rest of its price is due shortly. Paying now keeps your seats.',
    ar: 'اقترب موعد رحلتك وباقي قيمتها مستحق قريبًا. الدفع الآن يحفظ مقاعدك.',
  } satisfies Say,
  due: {
    en: 'The rest of your trip is due today. Please pay it to keep your seats.',
    ar: 'باقي قيمة رحلتك مستحق اليوم. برجاء دفعه للحفاظ على مقاعدك.',
  } satisfies Say,
  reference: { en: 'Reference', ar: 'رقم الحجز' } satisfies Say,
  trip: { en: 'Trip', ar: 'الرحلة' } satisfies Say,
  departs: { en: 'Departs', ar: 'موعد السفر' } satisfies Say,
  amount: { en: 'Amount due', ar: 'المبلغ المستحق' } satisfies Say,
  dueOn: { en: 'Due on', ar: 'تاريخ الاستحقاق' } satisfies Say,
  pay: { en: 'Pay the balance', ar: 'ادفع المتبقي' } satisfies Say,
};

export const balanceDue: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);
    const subject = SUBJECT[data.kind][language];

    return {
      subject,
      element: (
        <Layout language={language} audience="customer" preview={`${subject} · ${data.reference}`}>
          <Title>{subject}</Title>
          <Para>{SAY.greeting[language].replace('{name}', data.firstName)}</Para>
          <Para>{SAY[data.kind][language]}</Para>
          <Facts
            rows={[
              [SAY.reference[language], data.reference],
              [SAY.trip[language], data.programme[language]],
              [SAY.departs[language], formatDay(data.startDate, language)],
              [SAY.amount[language], formatMoney(data.amountMinor, data.currency, language)],
              [SAY.dueOn[language], formatDay(data.dueOn, language)],
            ]}
          />
          <Action href={data.payUrl}>{SAY.pay[language]}</Action>
        </Layout>
      ),
    };
  },
};

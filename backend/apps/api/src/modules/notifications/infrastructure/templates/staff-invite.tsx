import { formatCount, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * Somebody is asked to join the team (`UC-S20` criterion 2, `TP-72`).
 *
 * **The second template that does not go to a customer**, after `staff_locked`. It goes to
 * somebody who does not work here yet, which is why it says who it is from in the first line: an
 * unexpected link asking for a password is the shape of every phishing email there is, and the
 * one thing that distinguishes this is that the reader was told to expect it.
 *
 * **The copy is ours.** The prototype hands out a temporary password derived from the person's
 * own name instead of sending anything, so there is nothing to port — the same gap `D44` recorded
 * for the sign-in page.
 *
 * It carries **no password and no code**: the link is the only secret, and it buys a form.
 */
const schema = z.object({
  /** What to call them. The owner typed it when they sent the invite. */
  staffName: z.string(),
  /** The acceptance page, with the one-time token in it. */
  url: z.string(),
  /** How long they have, so "later" has a shape. */
  days: z.number().int().positive(),
});

export type StaffInvitePayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'Join the TourPass team', ar: 'انضم إلى فريق TourPass' };

const SAY = {
  hello: { en: 'Hello {name},', ar: 'مرحبًا {name}،' } satisfies Say,
  intro: {
    en: 'Somebody at TourPass has made you an account in the back office. Open the link below to set your password and switch on your authenticator app.',
    ar: 'أنشأ لك أحد زملائك في TourPass حسابًا في لوحة الإدارة. افتح الرابط بالأسفل لتعيين كلمة المرور وتفعيل تطبيق المصادقة.',
  } satisfies Say,
  both: {
    en: 'You will be asked for both. The account does not work until you have set them.',
    ar: 'سيُطلب منك الاثنان معًا، ولا يعمل الحساب قبل تعيينهما.',
  } satisfies Say,
  expiry: {
    en: 'The link works for {count} days. If it has run out, ask whoever invited you for a new one.',
    ar: 'الرابط صالح لمدة {count} أيام. إذا انتهت صلاحيته فاطلب رابطًا جديدًا ممن دعاك.',
  } satisfies Say,
  unexpected: {
    en: 'If you were not expecting this, ignore it — nothing happens until somebody opens the link.',
    ar: 'إذا لم تكن تتوقع هذه الرسالة فتجاهلها، فلا يحدث شيء قبل أن يفتح أحد الرابط.',
  } satisfies Say,
  open: { en: 'Set up my account', ar: 'إعداد حسابي' } satisfies Say,
};

export const staffInvite: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);

    return {
      subject: SUBJECT[language],
      element: (
        <Layout language={language} audience="staff" preview={SUBJECT[language]}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.hello[language].replace('{name}', data.staffName)}</Para>
          <Para>{SAY.intro[language]}</Para>
          <Para>{SAY.both[language]}</Para>
          <Action href={data.url}>{SAY.open[language]}</Action>
          <Para>{SAY.expiry[language].replace('{count}', formatCount(data.days, language))}</Para>
          <Para>{SAY.unexpected[language]}</Para>
        </Layout>
      ),
    };
  },
};

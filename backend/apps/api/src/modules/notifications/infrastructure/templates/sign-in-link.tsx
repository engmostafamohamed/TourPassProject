import { formatCount, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * The one-time link that signs a customer in.
 *
 * **The copy is ours.** The prototype has no sign-in at all — `tp-shell.js` routes `#/app`
 * straight to the dashboard with no gate — so there was nothing to port, the same gap `D44`
 * recorded for the sign-in screen itself.
 *
 * It carries no name and no booking reference. Anybody who can read the mailbox can read the
 * link, so the email says as little as possible about whose account it opens.
 */
const schema = z.object({
  url: z.string(),
  minutesValid: z.number().int().positive(),
});

export type SignInLinkPayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'Your sign-in link', ar: 'رابط تسجيل الدخول' };

const SAY = {
  intro: {
    en: 'Use the button below to sign in to TourPass. It works once.',
    ar: 'استخدم الزر التالي لتسجيل الدخول إلى تورباس. يعمل مرة واحدة فقط.',
  } satisfies Say,
  expires: {
    en: 'The link stops working after {minutes} minutes.',
    ar: 'يتوقف الرابط عن العمل بعد {minutes} دقيقة.',
  } satisfies Say,
  unexpected: {
    en: 'If you did not ask to sign in, you can ignore this email — nothing has changed on your account.',
    ar: 'إذا لم تطلب تسجيل الدخول فتجاهل هذه الرسالة؛ لم يتغير شيء في حسابك.',
  } satisfies Say,
  signIn: { en: 'Sign in', ar: 'تسجيل الدخول' } satisfies Say,
};

export const signInLink: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);

    return {
      subject: SUBJECT[language],
      element: (
        <Layout language={language} audience="customer" preview={SUBJECT[language]}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.intro[language]}</Para>
          <Action href={data.url}>{SAY.signIn[language]}</Action>
          <Para>{SAY.expires[language].replace('{minutes}', formatCount(data.minutesValid, language))}</Para>
          <Para>{SAY.unexpected[language]}</Para>
        </Layout>
      ),
    };
  },
};

import { formatCount, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * The six-digit code that lets somebody set a new password (`UC-B16`, `TP-425`).
 *
 * **The copy is ours.** The prototype has no sign-in at all, so it has no forgotten password
 * either — `app-strings.js` has password copy only for *changing* one inside the profile, which
 * is a signed-in screen. The same gap `D44` recorded for the sign-in page itself.
 *
 * **The code is in the body, not in the link.** A link that carried it would reset the password
 * of anybody who could read the mailbox with one click, and would be copied into chat messages
 * and bug reports with the code inside it. Typing six digits is a deliberate second step.
 *
 * It names no name and no booking. Anyone who can read the mailbox can read this, so it says as
 * little as possible about whose account it opens — the same rule as the sign-in link.
 */
const schema = z.object({
  /** The six digits themselves, as a string: `004271` is a code and `4271` is a different one. */
  code: z.string(),
  minutesValid: z.number().int().positive(),
  /** Where to type it. Carries no code and no token: it is the address of a form. */
  url: z.string(),
});

export type PasswordResetCodePayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'Your password reset code', ar: 'كود إعادة تعيين كلمة المرور' };

const SAY = {
  intro: {
    en: 'Use this code to set a new password for your TourPass account.',
    ar: 'استخدم هذا الكود لتعيين كلمة مرور جديدة لحسابك في تورباس.',
  } satisfies Say,
  expires: {
    en: 'The code stops working after {minutes} minutes, and only the newest one works.',
    ar: 'يتوقف الكود عن العمل بعد {minutes} دقيقة، ويعمل الأحدث فقط.',
  } satisfies Say,
  unexpected: {
    en: 'If you did not ask for this, you can ignore this email — your password has not changed and nobody has been signed in.',
    ar: 'إذا لم تطلب هذا فتجاهل الرسالة؛ لم تتغير كلمة المرور ولم يُسجَّل دخول أحد.',
  } satisfies Say,
  open: { en: 'Enter the code', ar: 'أدخل الكود' } satisfies Say,
};

/**
 * The digits, big enough to read off a phone and copy without a mistake.
 *
 * Styled inline and spaced by letter, because a mail client strips a stylesheet and honours
 * neither a class nor a wrapper's direction. `ltr` is set on it explicitly: a number is read
 * left to right even inside an Arabic message, and six digits in an RTL paragraph can be
 * reordered on screen — which is the one thing a code must never be.
 */
function Code({ code }: { code: string }) {
  return (
    <p
      dir="ltr"
      style={{
        margin: '24px 0',
        fontFamily: "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
        fontSize: '32px',
        fontWeight: 700,
        letterSpacing: '6px',
        textAlign: 'center',
        color: '#0f172a',
      }}
    >
      {code}
    </p>
  );
}

export const passwordResetCode: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);

    return {
      subject: SUBJECT[language],
      element: (
        <Layout language={language} audience="customer" preview={SUBJECT[language]}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.intro[language]}</Para>
          <Code code={data.code} />
          <Action href={data.url}>{SAY.open[language]}</Action>
          <Para>{SAY.expires[language].replace('{minutes}', formatCount(data.minutesValid, language))}</Para>
          <Para>{SAY.unexpected[language]}</Para>
        </Layout>
      ),
    };
  },
};

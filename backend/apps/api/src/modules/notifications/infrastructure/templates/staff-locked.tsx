import { formatCount, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Facts, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * The owner is told that a staff account has locked itself (`UC-S01`, `TP-54`).
 *
 * **This is the only template that does not go to a customer.** It goes to whoever owns the
 * business, because five wrong passwords on a staff account is either a colleague who has
 * forgotten theirs or somebody trying to get into the back office, and the two are told apart by
 * a person rather than by a rule.
 *
 * **The copy is ours.** The prototype has static demo logins and no lockout at all, so there is
 * nothing to port — the same gap `D44` recorded for the sign-in page itself.
 *
 * It names the locked account and nothing else: no password, no code, and not the address the
 * attempts came from beyond the one line below, which is what makes the message actionable.
 */
const schema = z.object({
  /** Whose account locked. The owner needs the name to know who to ring. */
  staffName: z.string(),
  staffEmail: z.string(),
  failedAttempts: z.number().int().positive(),
  /** Where the last attempt came from, when the request carried one. */
  ip: z.string().nullable(),
  /** The staff list, so unlocking is one click from the message. */
  url: z.string(),
});

export type StaffLockedPayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'A staff account has been locked', ar: 'تم قفل حساب أحد الموظفين' };

const SAY = {
  intro: {
    en: 'This account was locked after {count} failed sign-in attempts in a row. Nobody has been signed in.',
    ar: 'تم قفل هذا الحساب بعد {count} محاولات دخول خاطئة متتالية، ولم يُسجَّل دخول أحد.',
  } satisfies Say,
  advice: {
    en: 'If this was the person themselves, unlock the account from the staff list. If it was not, leave it locked and change nothing else until you know why.',
    ar: 'إن كان صاحب الحساب نفسه فافتح القفل من قائمة الموظفين، وإن لم يكن فاتركه مقفلًا ولا تغيّر شيئًا حتى تعرف السبب.',
  } satisfies Say,
  who: { en: 'Account', ar: 'الحساب' } satisfies Say,
  email: { en: 'Email', ar: 'البريد الإلكتروني' } satisfies Say,
  from: { en: 'Last attempt from', ar: 'آخر محاولة من' } satisfies Say,
  open: { en: 'Open the staff list', ar: 'افتح قائمة الموظفين' } satisfies Say,
};

export const staffLocked: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);

    // An address is read left to right in either language, so it is a row of its own rather than
    // a sentence with a number in it — the same reason the reset code is its own element.
    const rows: (readonly [string, string])[] = [
      [SAY.who[language], data.staffName],
      [SAY.email[language], data.staffEmail],
    ];
    if (data.ip !== null) rows.push([SAY.from[language], data.ip]);

    return {
      subject: SUBJECT[language],
      element: (
        <Layout language={language} audience="staff" preview={SUBJECT[language]}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.intro[language].replace('{count}', formatCount(data.failedAttempts, language))}</Para>
          <Facts rows={rows} />
          <Para>{SAY.advice[language]}</Para>
          <Action href={data.url}>{SAY.open[language]}</Action>
        </Layout>
      ),
    };
  },
};

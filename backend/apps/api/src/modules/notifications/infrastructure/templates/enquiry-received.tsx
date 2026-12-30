import { isLanguage, type Language } from '@tourpass/shared';
import { z } from 'zod';

import { Action, Facts, Layout, Para, Title } from './layout.js';
import type { EmailTemplate, Say } from './template.js';

/**
 * The team is told what somebody asked on the contact form (`UC-W08`, `TP-40`).
 *
 * **The second template that does not go to a customer**, after `staff_locked`, and the only one
 * written *about* a person rather than *to* them. Its address comes from a settings row
 * (`contact.enquiryTo`) and never from the request: a recipient a caller could choose would make
 * a public form a way to send our mail to anybody.
 *
 * **The copy is ours.** The prototype sends no email at all for an enquiry — it files a thread in
 * its own admin inbox — so there is nothing to port. What is ported is everything the visitor
 * sees, which is the form and its confirmation.
 *
 * The reply button is a `mailto:` rather than a link into the back office, because there is no
 * screen to open: `UC-G05` is Post-MVP, and a button leading nowhere is worse than none. It also
 * makes the one thing the team has to do — answer the person — a single click, which an address
 * printed in a row does not.
 */
const schema = z.object({
  /** As they typed it. */
  name: z.string(),
  /** Normalised, because this is the address the reply goes to. */
  email: z.string(),
  message: z.string(),
  /** The trip they asked about, in both languages, or null when they named none. */
  programme: z.object({ en: z.string(), ar: z.string() }).nullable().default(null),
  /** Which language they wrote in, so whoever answers knows which one to answer in. */
  locale: z.string(),
});

export type EnquiryReceivedPayload = z.infer<typeof schema>;

const SUBJECT: Say = { en: 'A new website enquiry', ar: 'رسالة جديدة من الموقع' };

const SAY = {
  intro: {
    en: 'Somebody wrote to us from the contact page. Nothing has been sent to them except the confirmation on the screen.',
    ar: 'راسَلَنا أحدهم من صفحة الاتصال، ولم يُرسَل إليه شيء سوى التأكيد الذي ظهر على الشاشة.',
  } satisfies Say,
  from: { en: 'From', ar: 'من' } satisfies Say,
  email: { en: 'Email', ar: 'البريد الإلكتروني' } satisfies Say,
  programme: { en: 'About', ar: 'بخصوص' } satisfies Say,
  writtenIn: { en: 'Written in', ar: 'لغة الرسالة' } satisfies Say,
  reply: { en: 'Reply to them', ar: 'الرد عليه' } satisfies Say,
  language: {
    en: { en: 'English', ar: 'Arabic' },
    ar: { en: 'الإنجليزية', ar: 'العربية' },
  },
};

/** The language the visitor wrote in, named in the language the team reads. */
function wroteIn(locale: string, reading: Language): string {
  const written = isLanguage(locale) ? locale : 'en';
  return SAY.language[reading][written];
}

export const enquiryReceived: EmailTemplate = {
  render(payload: unknown, language: Language) {
    const data = schema.parse(payload);

    const rows: (readonly [string, string])[] = [
      [SAY.from[language], data.name],
      [SAY.email[language], data.email],
    ];
    if (data.programme !== null) rows.push([SAY.programme[language], data.programme[language]]);
    rows.push([SAY.writtenIn[language], wroteIn(data.locale, language)]);

    return {
      subject: `${SUBJECT[language]} — ${data.name}`,
      element: (
        <Layout language={language} audience="staff" preview={SUBJECT[language]}>
          <Title>{SUBJECT[language]}</Title>
          <Para>{SAY.intro[language]}</Para>
          <Facts rows={rows} />
          {/* Their own words, as a paragraph of their own and not inside a `Facts` row: a row is
              a label and a value on one line, and a question about a trip runs to several. */}
          <Para>{data.message}</Para>
          <Action href={`mailto:${data.email}`}>{SAY.reply[language]}</Action>
        </Layout>
      ),
    };
  },
};

import { LANGUAGES, type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { OUTBOX_TEMPLATES, type OutboxTemplateKey } from '../../domain/template-key.js';
import { EMAIL_TEMPLATES, renderEmail } from './index.js';

/**
 * One payload per template, as `notify.command.ts` writes it. They are the fixtures for every
 * assertion below, so a template added without one fails the coverage test rather than being
 * quietly skipped.
 */
const PAYLOADS: Record<OutboxTemplateKey, unknown> = {
  booking_confirmed: {
    reference: 'TP-LUXA-5231',
    firstName: 'Nadia',
    programme: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
    startDate: '2026-12-26',
    currency: 'USD',
    totalMinor: 138_000,
    paidMinor: 27_600,
    balanceMinor: 110_400,
    balanceDueOn: '2026-12-12',
    tripUrl: 'https://app.tourpass.test/trips/TP-LUXA-5231',
    invoiceNumber: 'TPI-2026-0001',
  },
  payment_receipt: {
    reference: 'TP-LUXA-5231',
    firstName: 'Nadia',
    currency: 'USD',
    amountMinor: 27_600,
    paidOn: '2026-12-23',
    balanceMinor: 110_400,
    balanceDueOn: '2026-12-12',
    tripUrl: 'https://app.tourpass.test/trips/TP-LUXA-5231',
  },
  balance_due: {
    reference: 'TP-LUXA-5231',
    firstName: 'Nadia',
    kind: 'soon',
    programme: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
    startDate: '2026-12-26',
    currency: 'USD',
    amountMinor: 110_400,
    dueOn: '2026-12-12',
    payUrl: 'https://app.tourpass.test/trips/TP-LUXA-5231/pay',
  },
  sign_in_link: {
    url: 'https://app.tourpass.test/sign-in/once?token=abc',
    minutesValid: 15,
  },
  password_reset_code: {
    code: '004271',
    minutesValid: 15,
    url: 'https://app.tourpass.test/reset-password',
  },
  seat_available: {
    firstName: 'Nadia',
    programme: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
    startDate: '2026-12-26',
    seats: 4,
    offerExpiresAt: '2026-12-24T19:00:00.000Z',
    bookUrl: 'https://tourpass.test/book/luxaswan5',
  },
  hold_expired: {
    reference: 'TP-GIFT-2852',
    firstName: 'Nadia',
    programme: { en: 'Giftun Island', ar: 'جزيرة الجفتون' },
    startDate: '2026-12-28',
    bookUrl: 'https://tourpass.test/book/giftun',
  },
  staff_locked: {
    staffName: 'Omar Hassan',
    staffEmail: 'omar@tourpass.test',
    failedAttempts: 5,
    ip: '41.33.12.9',
    url: 'https://admin.tourpass.test/team',
  },
  staff_invite: {
    staffName: 'Mariam Adel',
    url: 'https://admin.tourpass.test/invite/7nZq',
    days: 7,
  },
  enquiry_received: {
    name: 'Sarah Whitfield',
    email: 'sarah@example.com',
    message: 'Which dates are left on the Luxor and Aswan trip in March, for two adults?',
    programme: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
    locale: 'en',
  },
};

describe('the template registry', () => {
  it('answers for every template the outbox stores, and nothing it does not', () => {
    expect(Object.keys(EMAIL_TEMPLATES).sort()).toEqual([...OUTBOX_TEMPLATES].sort());
  });

  it('has a fixture for every template, so none of the tests below is silently skipped', () => {
    expect(Object.keys(PAYLOADS).sort()).toEqual([...OUTBOX_TEMPLATES].sort());
  });
});

/**
 * **Every template, in every language.** A template that renders in English and is empty in
 * Arabic is the failure nobody finds, because whoever wrote it reads English — so the loop is
 * over `LANGUAGES` rather than a chosen pair, and a third language added to `D50` brings these
 * assertions with it.
 */
describe.each(OUTBOX_TEMPLATES)('%s', (template) => {
  describe.each(LANGUAGES)('in %s', (language: Language) => {
    it('says something, in both the subject and the body', async () => {
      const email = await renderEmail(template, PAYLOADS[template], language);

      expect(email.subject.trim()).not.toBe('');
      expect(email.html).toContain('<html');
      // The text part is what a reader with HTML switched off receives. An empty one is an
      // empty email to them.
      expect(email.text.trim().length).toBeGreaterThan(40);
    });

    it('runs the right way on the page', async () => {
      const email = await renderEmail(template, PAYLOADS[template], language);
      const direction = language === 'ar' ? 'rtl' : 'ltr';

      // `dir` has to be on `<html>` for the whole message to mirror. A client that strips a
      // wrapper still honours this one.
      expect(email.html).toContain(`lang="${language}"`);
      expect(email.html).toContain(`dir="${direction}"`);
    });

    it('renders no missing value into a customer\u2019s email', async () => {
      const email = await renderEmail(template, PAYLOADS[template], language);

      // A field the template reads and the payload does not carry renders as the word itself.
      // `NaN` is the same fault in a money or date helper.
      expect(email.text).not.toMatch(/undefined|NaN|\[object Object\]/u);
      // A `Say` read with a language it has no line for would leave the key visible.
      expect(email.text).not.toMatch(/\{[a-z]+\}/u);
    });

    it('carries its link where a reader can use it', async () => {
      const email = await renderEmail(template, PAYLOADS[template], language);
      const payload = PAYLOADS[template] as Record<string, string>;
      const page = payload.tripUrl ?? payload.payUrl ?? payload.bookUrl ?? payload.url;
      // `enquiry_received` is the one template whose action is not a page of ours: the useful
      // thing to do with a question is answer the person who asked, so its link is a `mailto:`
      // built from the address in the payload (`TP-40`). html-to-text prints the address and
      // drops the scheme, so what the two parts carry is not the same string.
      const href = page ?? `mailto:${payload.email ?? ''}`;
      const shown = page ?? payload.email;

      expect(shown).toBeDefined();
      expect(email.html).toContain(href);
      // The address beside its words is the only way a plain-text reader can follow it.
      expect(email.text).toContain(shown);
    });
  });

  it('refuses a payload it cannot render', async () => {
    // The payload comes out of a `jsonb` column written by whatever build was running at the
    // time. A template that trusted it would render half a message rather than refuse.
    await expect(renderEmail(template, { nothing: 'useful' }, 'en')).rejects.toThrow();
  });
});

describe('the Arabic really is Arabic', () => {
  it.each(OUTBOX_TEMPLATES)('%s is not the English with an Arabic tag on it', async (template) => {
    const [english, arabic] = await Promise.all([
      renderEmail(template, PAYLOADS[template], 'en'),
      renderEmail(template, PAYLOADS[template], 'ar'),
    ]);

    expect(arabic.subject).not.toBe(english.subject);
    // Arabic script, not a transliteration and not a fallback to the English body.
    expect(arabic.text).toMatch(/[\u0600-\u06FF]/u);
  });
});

describe('seat_available', () => {
  it('writes a count in the reader\u2019s own digits', async () => {
    // Found by reading a delivered email: the date was `٢٦ ديسمبر ٢٠٢٦` and the seat count beside
    // it was `4`, because one went through `Intl` and the other through `String()`.
    const arabic = await renderEmail(template('seat_available'), PAYLOADS.seat_available, 'ar');
    const english = await renderEmail(template('seat_available'), PAYLOADS.seat_available, 'en');

    expect(arabic.text).toContain('٤');
    expect(english.text).toContain('4');
  });

  it('greets the reader by name, with the punctuation of their own language', async () => {
    const arabic = await renderEmail(template('seat_available'), PAYLOADS.seat_available, 'ar');
    const english = await renderEmail(template('seat_available'), PAYLOADS.seat_available, 'en');

    // An Arabic sentence ends its clause with `،`, and `{greeting} {name},` in JSX cannot give
    // it one — which is why the greeting is a single line per language with the name inside it.
    expect(arabic.text).toContain('مرحبًا Nadia،');
    expect(english.text).toContain('Hello Nadia,');
  });
});

describe('balance_due', () => {
  it('says a different thing when the money is due today', async () => {
    const soon = await renderEmail(
      template('balance_due'),
      { ...(PAYLOADS.balance_due as object), kind: 'soon' },
      'en',
    );
    const due = await renderEmail(
      template('balance_due'),
      { ...(PAYLOADS.balance_due as object), kind: 'due' },
      'en',
    );

    // The prototype's own two reminders. One template with a `kind`, not two files to keep in
    // step — but they have to read differently, or the `kind` is decoration.
    expect(soon.subject).toContain('soon');
    expect(due.subject).toContain('today');
  });
});

describe('booking_confirmed', () => {
  it('shows the invoice it was issued under, in both languages', async () => {
    // `TP-45`'s second criterion and `TP-371`'s own. The label is the only new word in this
    // template, so it is the one thing that could be in English on an Arabic email.
    const english = await renderEmail(template('booking_confirmed'), PAYLOADS.booking_confirmed, 'en');
    const arabic = await renderEmail(template('booking_confirmed'), PAYLOADS.booking_confirmed, 'ar');

    expect(english.text).toContain('TPI-2026-0001');
    expect(english.text).toContain('Invoice');
    expect(arabic.text).toContain('TPI-2026-0001');
    expect(arabic.text).toContain('رقم الفاتورة');
  });

  it('says nothing about an invoice when there is none', async () => {
    // Every message written into the outbox before `TP-371` landed has no such field, and a
    // confirmation reading "Invoice —" invites a question nobody can answer.
    const { invoiceNumber: _dropped, ...without } = PAYLOADS.booking_confirmed as { invoiceNumber: string };
    const rendered = await renderEmail(template('booking_confirmed'), without, 'en');

    expect(rendered.text).not.toContain('Invoice');
    expect(rendered.text).toContain('TP-LUXA-5231');
  });
});

describe('the footer says why the message arrived', () => {
  it.each(LANGUAGES)('does not tell a staff member they booked a trip, in %s', async (language: Language) => {
    // Found by reading a delivered `staff_locked` email: the footer was written when every
    // message went to a customer, so an owner being warned about a locked account was told
    // "you are receiving this because you booked with us".
    const staff = await renderEmail(template('staff_locked'), PAYLOADS.staff_locked, language);
    const customer = await renderEmail(template('booking_confirmed'), PAYLOADS.booking_confirmed, language);

    const booked = language === 'en' ? 'you booked with us' : 'حجزت معنا';
    const works = language === 'en' ? 'you work on this account' : 'فريق العمل';

    expect(customer.text).toContain(booked);
    expect(staff.text).not.toContain(booked);
    expect(staff.text).toContain(works);
  });
});

/** Narrows a literal to the key type, so a typo here is a compile error rather than a 404. */
function template(key: OutboxTemplateKey): OutboxTemplateKey {
  return key;
}

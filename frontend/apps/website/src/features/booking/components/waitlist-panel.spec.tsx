import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn } from '@/test/intl';

import { WaitlistPanel } from './waitlist-panel';

/**
 * `TP-47`: the form for a date this party cannot book (`UC-B07`).
 *
 * The markup is what is asserted, because the two faults worth catching here are invisible to
 * `typecheck`, `lint` and a build alike: a control with no label, which looks right to anybody who
 * can see the field; and an address rendered backwards inside an Arabic page, which `TP-39` found
 * on the traveller step after nothing had looked for three weeks.
 */

function render(locale: Language = 'en'): string {
  return renderIn(
    locale,
    <WaitlistPanel programme="luxaswan5" date="2027-03-06" travellers={4} onClose={() => undefined} />,
  );
}

describe('TP-47 the waitlist panel', () => {
  it('TP-47 gives every control a label, which nothing else would catch', () => {
    const markup = render();

    const inputs = [...markup.matchAll(/<input\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
    const labels = [...markup.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g)].map((m) => m[1]);

    expect(inputs).toEqual(['waitlist-name', 'waitlist-email', 'waitlist-phone']);
    expect([...labels].sort()).toEqual([...inputs].sort());
  });

  it('TP-47 asks for an email and not the prototype\u2019s "number or e-mail"', () => {
    // The story's second criterion offers a freed seat **by email**, so a number on its own could
    // be offered nothing until WhatsApp arrives in `v1.4.0`. The phone is still collected, and
    // says why it is there.
    const markup = render();

    expect(markup).toContain('type="email"');
    expect(markup).toContain('Phone (optional)');
    expect(markup).toContain('aria-describedby="waitlist-phone-hint"');
    expect(markup).toContain('id="waitlist-phone-hint"');
  });

  it('TP-47 keeps the address and the number left-to-right in an Arabic page', () => {
    // `+20 100 123 4567` reads as `4567 123 100 20+` in an RTL paragraph without this.
    const markup = render('ar');

    expect([...markup.matchAll(/dir="ltr"/g)]).toHaveLength(2);
  });

  it('TP-47 promises nothing is charged, in both languages and never as a key path', () => {
    expect(render()).toContain('Nothing is charged');
    const arabic = render('ar');
    expect(arabic).toContain(
      '\u0644\u0646 \u064a\u064f\u062e\u0635\u0645 \u0623\u064a \u0645\u0628\u0644\u063a',
    );
    expect(arabic).not.toContain('booking.waitlist');
  });

  it('TP-47 names the date being waited for, in that page\u2019s own calendar', () => {
    expect(render()).toContain('6 March 2027');
    // Arabic-Indic digits, the same ruling as every other figure on the site (`D50`).
    expect(render('ar')).toContain('\u0666 \u0645\u0627\u0631\u0633 \u0662\u0660\u0662\u0667');
  });

  it('TP-47 cannot be submitted before there is anything to send', () => {
    // Nothing here decides *whether* the party may wait — that is `fitsGroup`, from the server.
    // This is only the empty form: an entry with no name and no address is nothing to store.
    const markup = render();

    expect(markup).toMatch(/<button type="submit"[^>]*disabled=""/);
  });

  it('TP-47 reserves the error line so the buttons do not jump', () => {
    // A message appearing under the fields must not move the Join button out from under a thumb.
    expect(render()).toContain('role="alert"');
  });
});

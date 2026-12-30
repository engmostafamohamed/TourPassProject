import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn, textOf } from '@/test/intl';

import { ContactForm, type ProgrammeChoice } from './contact-form';

/**
 * The contact form (`UC-W08`).
 *
 * What it guards is the half of the form that nothing else can see. `typecheck` is happy with a
 * control that has no label, `lint` is happy with a message nobody wrote, and `next build` is
 * happy with an address rendered backwards inside an Arabic page — and all three of those are the
 * form being broken for somebody.
 *
 * Only the markup a visitor is first served: this is a client component, so a test cannot press
 * its button without a browser, and what it can say for certain is what arrives.
 */

const PROGRAMMES: ProgrammeChoice[] = [
  { slug: 'cairo4', title: 'Cairo in four days' },
  { slug: 'luxaswan5', title: 'Luxor and Aswan' },
];

function render(locale: Language, chosen = '', programmes = PROGRAMMES): string {
  return renderIn(locale, <ContactForm programmes={programmes} chosen={chosen} />);
}

describe('ContactForm', () => {
  it.each<Language>(['en', 'ar'])('labels every control it draws (%s)', (locale) => {
    const markup = render(locale);

    // `CLAUDE.md` asks for "a label on every control" and nothing but this enforces it. A missing
    // label type-checks, lints, builds, and looks right to anybody who can see the placeholder.
    const controls = [...markup.matchAll(/<(?:input|textarea|select)[^>]*\bid="([^"]+)"/gu)].map((m) => m[1]);
    const labelled = [...markup.matchAll(/<label[^>]*\bfor="([^"]+)"/gu)].map((m) => m[1]);

    expect(controls.length).toBe(4);
    expect([...controls].sort()).toEqual([...labelled].sort());
  });

  it.each<Language>(['en', 'ar'])('reserves the space each message will take (%s)', (locale) => {
    const markup = render(locale);

    // One `role="alert"` per control, in the page before there is anything in it. A form that
    // grows as the first message appears moves the button out from under the finger about to
    // press it, and an alert that arrives with its text is announced far less reliably than one
    // that is already there (`TP-464`).
    expect([...markup.matchAll(/role="alert"/gu)]).toHaveLength(4);
  });

  it('keeps an address running left to right inside an Arabic page', () => {
    const markup = render('ar');

    // `nadia@example.com` reads as `com.example@nadia` in an RTL paragraph. The sign-in screen has
    // set this since `TP-272` and the booking form since `TP-39`, and both were defects first.
    expect(markup).toMatch(/<input[^>]*id="cf-email"[^>]*dir="ltr"/u);
    expect(markup).not.toMatch(/<input[^>]*id="cf-name"[^>]*dir="ltr"/u);
  });

  it('prints no translation key and no Latin digit in Arabic', () => {
    const words = textOf(render('ar'));

    expect(words).not.toContain('contact.');
    // The prototype's own Arabic says "١٠ أحرف", so a Latin `10` in there is this catalogue
    // mixing two digit systems in one sentence — the defect `TP-103` found in an email.
    expect(words).not.toMatch(/[0-9]/u);
  });

  it('opens on the programme the visitor came from', () => {
    const markup = render('en', 'luxaswan5');

    // A programme page sends somebody here with `?programme=<slug>`; arriving at a form that has
    // forgotten which trip they were reading about is the whole thing this parameter is for.
    expect(markup).toMatch(/<option value="luxaswan5" selected/u);
    expect(markup).not.toMatch(/<option value="cairo4" selected/u);
  });

  it('offers "not about a particular trip" as well, and selects it by default', () => {
    const markup = render('en');

    // The field is optional: somebody asking about visas has no programme to name, and a select
    // whose first entry is a real trip would attach their question to it.
    expect(markup).toMatch(/<option value="" selected/u);
  });

  it('draws no programme field at all when there is nothing to choose from', () => {
    const markup = render('en', '', []);

    // An empty select is a control that cannot be used, and a label over it is a question with no
    // possible answer. It happens on a catalogue nobody has published yet.
    expect(markup).not.toContain('cf-programme');
  });

  it.each<Language>(['en', 'ar'])('shows the prototype\u2019s own placeholders (%s)', (locale) => {
    const markup = render(locale);

    // `emailPh` is `you@example.com` in both languages in `tour-strings.js`, which is deliberate:
    // an example address is not translated.
    expect(markup).toContain('you@example.com');
  });
});

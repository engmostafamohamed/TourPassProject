import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn } from '@/test/intl';

import { openingParty, type Lead } from '../travellers';
import { StepTravellers } from './step-travellers';

/**
 * Step three of the booking flow, and the first test of a form this repository has for the site.
 *
 * `CLAUDE.md` asks for "a label on every control" and nothing anywhere enforced it. A missing
 * label is invisible in every check we run — it type-checks, it lints, it builds, and it looks
 * right to anyone who can see the placeholder — and it is the one visitor who cannot see it who
 * is then unable to book at all.
 *
 * What is asserted is the markup, because this page is server-rendered: the bound label, the
 * `aria-*` wiring and the blank rows all arrive before any JavaScript does.
 *
 * Rendered inside the app's own provider, against the real catalogues (`TP-39`), so a label that
 * names a key nobody has written fails here as well as in `messages.spec.ts`.
 */

const lead: Lead = { fullName: 'Sarah Whitfield', email: 'sarah@example.com', phone: '01001234567' };

/** Two adults and a child, which is how a real family reaches this step. */
const party = openingParty(lead.fullName, { adults: 2, children: 1, infants: 0 });

function render(
  changes: { lead?: Partial<Lead>; showProblems?: boolean } = {},
  locale: Language = 'en',
): string {
  return renderIn(
    locale,
    <StepTravellers
      lead={{ ...lead, ...changes.lead }}
      travellers={party}
      showProblems={changes.showProblems ?? false}
      onLead={() => undefined}
      onTraveller={() => undefined}
    />,
  );
}

/** Every `id` an `<input>` in this markup carries. */
function inputIds(markup: string): string[] {
  return [...markup.matchAll(/<input\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]!);
}

/** Every `id` a `<label for="…">` points at. */
function labelledIds(markup: string): Set<string> {
  return new Set([...markup.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g)].map((match) => match[1]!));
}

/**
 * What one field holds.
 *
 * By `id` and not by position: the order React writes the attributes in is React's business, and
 * an assertion that depends on it fails the day the component gains an attribute.
 */
function valueOf(markup: string, id: string): string | undefined {
  const input = new RegExp(`<input\\b[^>]*\\bid="${id}"[^>]*>`).exec(markup)?.[0];
  return input === undefined ? undefined : (/\bvalue="([^"]*)"/.exec(input)?.[1] ?? '');
}

describe('StepTravellers', () => {
  it('gives every control a label bound to it', () => {
    const markup = render();
    const ids = inputIds(markup);
    const labelled = labelledIds(markup);

    // Three lead fields plus one row per traveller. A control with no `id` would also fail
    // here, because it could not be counted.
    expect(ids).toHaveLength(3 + party.length);
    expect(ids.filter((id) => !labelled.has(id))).toEqual([]);
  });

  it('asks for the lead traveller by the right keyboard', () => {
    const markup = render();

    // The wrong `type` on a phone number is a visitor typing an address on a numeric keypad.
    expect(markup).toContain('id="lead-email"');
    expect(markup).toContain('type="email"');
    expect(markup).toContain('id="lead-phone"');
    expect(markup).toContain('type="tel"');
  });

  it('tells a visitor abroad to include their country code', () => {
    // `UC-B04` says Egyptian formats are accepted; TourPass sells tours in Egypt to people who
    // do not live in Egypt, so the hint has to say what someone outside it should type.
    expect(render()).toContain('country code');
  });

  it('opens one blank row per traveller, not the prototype’s "Traveller 2"', () => {
    const markup = render();

    // The prototype fills the party in as `'Traveller ' + (k + 1)`. A guide meeting a family at
    // an airport cannot work from that, which is why `UC-B04` asks for every name.
    expect(markup).not.toContain('Traveller 2');
    expect(markup).toContain('Adult 1 · lead traveller');
    expect(markup).toContain('Adult 2');
    expect(markup).toContain('Child 3');
  });

  it('carries the lead’s own name into the first row and leaves the rest empty', () => {
    const markup = render();

    expect(valueOf(markup, 'traveller-0')).toBe('Sarah Whitfield');
    expect(valueOf(markup, 'traveller-1')).toBe('');
    expect(valueOf(markup, 'traveller-2')).toBe('');
  });

  it('stays quiet about a wrong field until Continue has been pressed', () => {
    const wrong = { lead: { email: 'sarah@' } };

    expect(render(wrong)).not.toContain('aria-invalid');
    expect(render({ ...wrong, showProblems: true })).toContain('aria-invalid="true"');
  });

  it('points a wrong field at the message that explains it', () => {
    const markup = render({ lead: { email: 'sarah@' }, showProblems: true });

    // `aria-describedby` is what a screen reader reads out; `role="alert"` is what makes it
    // speak at all. Without the pair the message is on screen and nowhere else.
    expect(markup).toContain('aria-describedby="lead-email-error"');
    expect(markup).toContain('id="lead-email-error"');
    expect(markup).toContain('role="alert"');
  });

  it('keeps the hint and the message both reachable from the same field', () => {
    const markup = render({ lead: { phone: '0100' }, showProblems: true });

    // The phone field is the only one with both, and listing one would silence the other.
    expect(markup).toContain('aria-describedby="lead-phone-hint lead-phone-error"');
  });

  it('TP-39 labels every control in Arabic too, and leaves no key in the markup', () => {
    const markup = render({ lead: { email: 'sarah@' }, showProblems: true }, 'ar');
    const ids = inputIds(markup);

    // The same wiring, in the other language: a form whose labels are bound in English and
    // broken in Arabic is a form half the visitors cannot use.
    expect(ids).toHaveLength(3 + party.length);
    expect(ids.filter((id) => !labelledIds(markup).has(id))).toEqual([]);

    expect(markup).toContain('المسافر الرئيسي');
    expect(markup).toContain('مطلوب بريد إلكتروني صحيح.');
    // "بالغ ١ · المسافر الرئيسي": the age group, an Arabic-Indic digit, and the lead's note.
    expect(markup).toContain('بالغ ١ · المسافر الرئيسي');
    // The one thing a missing key looks like: next-intl prints the key path in place of a
    // sentence and nothing else goes wrong.
    expect(markup).not.toMatch(/booking\.[a-zA-Z]/);
  });

  it('TP-39 keeps the e-mail and the phone number left-to-right inside an Arabic page', () => {
    // An address and a number are not Arabic text. Rendered right-to-left, `+20 100` reads as
    // `100 20+` and a visitor cannot tell what they typed.
    const markup = render({}, 'ar');

    expect(/<input\b[^>]*id="lead-email"[^>]*dir="ltr"/.test(markup)).toBe(true);
    expect(/<input\b[^>]*id="lead-phone"[^>]*dir="ltr"/.test(markup)).toBe(true);
  });
});

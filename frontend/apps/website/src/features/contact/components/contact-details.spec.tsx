import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn, textOf } from '@/test/intl';

import { ContactDetails, type ContactWays } from './contact-details';

/**
 * The other ways to reach the team (`UC-W08`).
 *
 * Every value here is a settings row somebody in the back office can empty, so what this really
 * guards is the shape of the page when one of them is blank — and the direction of a telephone
 * number inside an Arabic page, which no build and no type reports.
 */

const WAYS: ContactWays = {
  email: 'help@tourpass.eg',
  phone: '+20 2 2735 0100',
  address: '12 Abu El Feda St, Zamalek, Cairo',
  whatsapp: '+20 100 735 0100',
};

const LABELS = { email: 'Email address', phone: 'Phone', address: 'Office' };

function render(locale: Language, ways: Partial<ContactWays> = {}): string {
  return renderIn(locale, <ContactDetails ways={{ ...WAYS, ...ways }} labels={LABELS} />);
}

describe('ContactDetails', () => {
  it('shows all four ways, each one reachable', () => {
    const markup = render('en');

    expect(markup).toContain('href="mailto:help@tourpass.eg"');
    // `tel:` wants the digits and the plus and nothing else; the label keeps the spaces.
    expect(markup).toContain('href="tel:+20227350100"');
    expect(markup).toContain('href="https://wa.me/201007350100"');
    expect(textOf(markup)).toContain('12 Abu El Feda St, Zamalek, Cairo');
  });

  it('draws nothing at all for a way that is not set', () => {
    const markup = render('en', { whatsapp: '', phone: '' });

    // A heading over an empty line reads as something that failed to load, and a business with no
    // WhatsApp number is the ordinary case rather than a broken one.
    expect(markup).not.toContain('WhatsApp');
    expect(markup).not.toContain('Phone');
    expect(markup).not.toContain('wa.me');
    expect(markup).toContain('mailto:help@tourpass.eg');
  });

  it('keeps a number and an address the right way round in Arabic', () => {
    const markup = render('ar');

    // `+20 2 2735 0100` reads as `0100 2735 2 20+` in an RTL paragraph — the defect `TP-39` found
    // on the booking form. The postal address is prose and runs with the page.
    expect(markup).toMatch(/href="tel:[^"]*"[^>]*dir="ltr"/u);
    expect(markup).toMatch(/href="mailto:[^"]*"[^>]*dir="ltr"/u);
    expect(markup).not.toMatch(/<span[^>]*dir="ltr"[^>]*>12 Abu El Feda/u);
  });

  it('opens WhatsApp in a new tab and nothing else', () => {
    const markup = render('en');

    // It leaves the site, so it is the one link that opens elsewhere — and `rel` has to come with
    // `target`, or the page it opens can reach back through `window.opener`.
    expect(markup).toMatch(
      /href="https:\/\/wa\.me\/[^"]*"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/u,
    );
    expect(markup).not.toMatch(/href="mailto:[^"]*"[^>]*target="_blank"/u);
  });

  it('names WhatsApp the same in both languages', () => {
    // Not a catalogue key: WhatsApp writes its own name the same way everywhere, and a translated
    // one would be a product called something it is not.
    expect(render('ar')).toContain('WhatsApp');
    expect(render('en')).toContain('WhatsApp');
  });
});

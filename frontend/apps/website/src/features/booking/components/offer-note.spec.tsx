import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { inLanguage, renderIn, textOf } from '@/test/intl';

import type { WaitlistOffer } from '../offer';
import { OfferNote } from './offer-note';

/**
 * `TP-78` / `UC-J03`: the line that tells a visitor their seats are being held.
 *
 * `OfferNote` is a server component, so it is **awaited** and then rendered: an async component
 * is a promise of a tree, and `renderToStaticMarkup` cannot take one.
 *
 * Both languages, every time. The deadline is a number inside a sentence, which is where this
 * project has twice printed Latin digits in Arabic prose — once in an email (`TP-103`) and once
 * on the refund page (`TP-52`).
 */

const offer = (changes: Partial<WaitlistOffer> = {}): WaitlistOffer => ({
  programmeSlug: 'luxaswan5',
  programmeTitle: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  date: '2027-01-02',
  seats: 4,
  // 21:00 UTC is 23:00 in Cairo: the case that makes the hour worth printing at all.
  expiresAt: '2026-12-28T21:00:00.000Z',
  token: 'a-token-nobody-can-guess',
  ...changes,
});

/** The sentence a reader sees, with the markup taken off: a class name carries digits. */
async function render(
  props: { offer?: WaitlistOffer | null; refused?: string | null },
  locale: Language = 'en',
): Promise<string> {
  const language = inLanguage(locale);

  const tree = await OfferNote({ offer: props.offer ?? null, refused: props.refused ?? null });

  // `null` is a real answer — an ordinary visitor is told nothing — and `renderToStaticMarkup`
  // takes an element, not nothing.
  return tree === null ? '' : renderIn(language, tree);
}

describe('TP-78 the seats being held', () => {
  it('says how many seats and until when, in Cairo', async () => {
    const html = await render({ offer: offer() });

    expect(html).toContain('4 seats are being held for you');
    // 23:00 Cairo and not 21:00 UTC. A visitor told "28 December" alone would believe they had
    // until midnight. The weekday and the short month are this workspace's house style, which
    // `formatDay` reads the same way on every other date in this flow — the email says the same
    // instant in its own long-form style, and that is deliberate rather than drift.
    expect(html).toContain('Mon, 28 Dec 2026, 23:00');
  });

  it('counts one seat as one seat', async () => {
    // "1 seats are being held for you" is the fault `TP-47` fixed on the date step, which had
    // said "Only 1 seats left" on a live page in English.
    const html = await render({ offer: offer({ seats: 1 }) });

    expect(html).toContain('One seat is being held for you');
    expect(html).not.toContain('1 seats');
  });

  it('writes the whole sentence in Arabic, digits included', async () => {
    const html = await render({ offer: offer() }, 'ar');

    expect(html).toContain('محجوزة لك');
    expect(html).toContain('ديسمبر');
    // Arabic-Indic throughout: the party, the day and the hour. A single Latin digit in an
    // Arabic sentence is the thing only a reader of that language notices — and the party was
    // one, until this test was written: `next-intl` interpolates a number through the locale
    // `ar`, and `Intl.NumberFormat('ar')` gives Latin digits. Only `formatNumber` gets this
    // right, which is what every other count on these pages goes through.
    expect(html).toMatch(/٤/u);
    expect(html).toMatch(/١١:٠٠/u);
    expect(textOf(html)).not.toMatch(/\d/u);
  });

  it('prints no translation key in either language', async () => {
    for (const locale of ['en', 'ar'] as const) {
      expect(await render({ offer: offer() }, locale)).not.toContain('booking.');
    }
  });
});

describe('TP-78 a link that opens no offer', () => {
  it('says the seats have gone, and says it as news rather than as a failure', async () => {
    const html = await render({ refused: 'offerExpired' });

    expect(html).toContain('gone back on sale');
    expect(html).not.toContain('offerExpired');
  });

  it('gives a mistyped link and a spent one the same sentence', async () => {
    const html = await render({ refused: 'offerNotOpen' });

    expect(html).toContain('no longer opens an offer');
  });

  it('draws nothing at all for an ordinary visitor', async () => {
    // Every other visitor to this page arrived from the trip, and a notice about a waitlist offer
    // would be a sentence about something that never happened to them.
    expect(await render({})).toBe('');
  });
});

import { describe, expect, it } from 'vitest';

import type { Departures } from '../programmes';
import { groupForOffer, offerMessageKey, offerTokenFor, withOfferedDate, type WaitlistOffer } from './offer';

/**
 * `TP-78` / `UC-J03`: what a booking link out of a waitlist email decides before anything is
 * rendered.
 *
 * Four decisions, all of them pure, and none of them about money: which party the form opens on,
 * which dates this visitor may book, whether the token is sent with the booking, and what to say
 * when the link opens nothing.
 */

const offer = (changes: Partial<WaitlistOffer> = {}): WaitlistOffer => ({
  programmeSlug: 'luxaswan5',
  programmeTitle: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  date: '2027-01-02',
  seats: 4,
  expiresAt: '2026-12-28T21:00:00.000Z',
  token: 'a-token-nobody-can-guess',
  ...changes,
});

describe('groupForOffer', () => {
  it('opens the form on the party that joined the list', () => {
    // The whole reason the link carries an offer: a family of four is shown a form for four, on
    // a date that reads full to everybody else.
    expect(groupForOffer(4, { minPax: 1, maxPax: 12 })).toEqual({
      adults: 4,
      children: 0,
      infants: 0,
      singleRooms: 0,
    });
  });

  it('counts them all as adults, because the waitlist never asked', () => {
    // `TP-47` stores one `pax` and no ages. Splitting four into two adults and two children would
    // be inventing half a booking, and the traveller step is where that is asked properly.
    expect(groupForOffer(2, { minPax: 1, maxPax: 12 }).children).toBe(0);
  });

  it('holds a stored party to the limits the trip sells today', () => {
    // An entry joined weeks ago, and the programme's maximum has come down since. Opening the
    // form on the stored number would greet them with a refusal they cannot act on.
    expect(groupForOffer(9, { minPax: 1, maxPax: 6 }).adults).toBe(6);
    expect(groupForOffer(1, { minPax: 4, maxPax: 12 }).adults).toBe(4);
  });
});

describe('offerTokenFor', () => {
  it('sends the token for the date the seats are held on', () => {
    expect(offerTokenFor(offer(), '2027-01-02')).toBe('a-token-nobody-can-guess');
  });

  it('sends nothing once the visitor has picked another date', () => {
    // They are an ordinary visitor again: the seats being held are on the date they have left,
    // and sending the token would earn a refusal naming a date they are no longer looking at.
    // The server refuses it either way (`ClaimWaitlistOfferCommand`), so this decides nothing —
    // it only keeps a pointless refusal off a form that was filled in correctly.
    expect(offerTokenFor(offer(), '2027-02-14')).toBeNull();
  });

  it('sends nothing before a date is chosen, and nothing for a visitor with no offer', () => {
    expect(offerTokenFor(offer(), '')).toBeNull();
    expect(offerTokenFor(null, '2027-01-02')).toBeNull();
  });
});

describe('offerMessageKey', () => {
  it('names the lapsed offer, which is the one worth saying out loud', () => {
    expect(offerMessageKey('OFFER_EXPIRED')).toBe('offerExpired');
  });

  it('gives one answer to a mistyped link and a spent one', () => {
    // The API answers both `404` on purpose: a token is a capability, so "that one existed and
    // has been used" is a fact worth nobody's while to learn (`D55`). The message has to cover
    // both without guessing which.
    expect(offerMessageKey('NOT_FOUND')).toBe('offerNotOpen');
  });

  it('says something true for a code this build has never heard of', () => {
    // The API is deployed separately, and printing a raw code at a traveller is worse than a
    // sentence telling them what to do next.
    expect(offerMessageKey('SOMETHING_NEW')).toBe('offerNotOpen');
  });
});

describe('withOfferedDate', () => {
  const departures = (): Departures => ({
    onRequest: false,
    paused: false,
    limits: { minPax: 1, maxPax: 12 },
    groupProblem: null,
    items: [
      {
        date: '2027-01-02',
        seatsLeft: 0,
        full: true,
        guaranteed: true,
        bookable: false,
        waitlistOpen: true,
        fitsGroup: false,
        priceOverrideMinor: null,
      },
      {
        date: '2027-01-09',
        seatsLeft: 9,
        full: false,
        guaranteed: false,
        bookable: true,
        waitlistOpen: false,
        fitsGroup: true,
        priceOverrideMinor: null,
      },
    ],
  });

  it('gives the offered date back the seats it is holding for this party', () => {
    // The defect this exists for, found by following a real emailed link: the public endpoint
    // cannot know who is asking, so the date the email was about reads `full` — and the step
    // rendered the party's own date as dead, offering them the waitlist they came from.
    const [offered] = withOfferedDate(departures(), offer()).items;

    expect(offered).toMatchObject({
      date: '2027-01-02',
      seatsLeft: 4,
      full: false,
      bookable: true,
      fitsGroup: true,
      waitlistOpen: false,
    });
  });

  it('leaves every other date exactly as the server answered it', () => {
    const before = departures();
    const after = withOfferedDate(before, offer());

    expect(after.items[1]).toEqual(before.items[1]);
    expect(after.limits).toEqual(before.limits);
  });

  it('changes nothing at all without an offer', () => {
    expect(withOfferedDate(departures(), null)).toEqual(departures());
  });

  it('changes nothing when the offer is for a date this programme is not showing', () => {
    // A token for another trip answers 404 before this is reached, so the only way here is a date
    // that has since dropped off the list. Nothing is invented for it.
    expect(withOfferedDate(departures(), offer({ date: '2027-03-01' }))).toEqual(departures());
  });
});

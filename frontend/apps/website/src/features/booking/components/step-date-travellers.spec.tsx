import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn, textOf } from '@/test/intl';

import type { Departures, ProgrammeQuote } from '../../programmes';
import { withOfferedDate, type WaitlistOffer } from '../offer';
import { StepDateAndTravellers } from './step-date-travellers';

/**
 * `TP-78` / `UC-J03`: the date step as the party holding a waitlist offer receives it.
 *
 * This is the defect the walk-through found and the unit test alone could not: `GET /departures`
 * is public, so it cannot know who is asking, and the seats an offer is **holding** are therefore
 * missing from `seatsLeft` — the date the email was about comes back `full`, and this step drew
 * the party's own date as a dead button offering them the waitlist they had just come from.
 *
 * Asserted as markup, because that is what the visitor is sent: the date has to arrive already
 * chosen, already pressed, and saying how many seats are theirs.
 */

/** Two adults on `luxaswan5`, as the API answers it. Not one figure here is the browser's. */
const QUOTE: ProgrammeQuote = {
  date: '2027-01-02',
  currency: 'USD',
  rate: 1,
  adults: 4,
  children: 0,
  infants: 0,
  singleRooms: 0,
  pax: 4,
  listPriceMinor: 69000,
  adultFullMinor: 69000,
  adultMinor: 69000,
  childFullMinor: 0,
  childMinor: 0,
  childAges: null,
  seasonPct: 0,
  tierPct: 0,
  dealOffPct: 0,
  perVehicle: false,
  vehicles: 0,
  tripMinor: 276000,
  singleSupplementMinor: 0,
  beforeDiscountMinor: 276000,
  addons: [],
  addonsMinor: 0,
  voucher: null,
  totalMinor: 276000,
  depositPct: 20,
  depositMinor: 55200,
  balanceMinor: 220800,
  balanceDueOn: '2026-12-19',
  balanceDueNow: false,
  deal: null,
  departure: { seatsLeft: 0, guaranteed: true },
};

/** What the public endpoint answers: the offered date is full, because the offer is holding it. */
const PUBLIC_LIST: Departures = {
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
};

const OFFER: WaitlistOffer = {
  programmeSlug: 'luxaswan5',
  programmeTitle: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  date: '2027-01-02',
  seats: 4,
  expiresAt: '2026-12-28T21:00:00.000Z',
  token: 'a-token-nobody-can-guess',
};

function render(locale: Language = 'en', offer: WaitlistOffer | null = OFFER): string {
  return renderIn(
    locale,
    <StepDateAndTravellers
      slug="luxaswan5"
      departures={withOfferedDate(PUBLIC_LIST, offer)}
      quote={QUOTE}
      group={{ adults: 4, children: 0, infants: 0, singleRooms: 0 }}
      date={offer === null ? '' : offer.date}
      onGroup={() => undefined}
      onDate={() => undefined}
    />,
  );
}

/**
 * The dates' buttons in the order the list renders them, so an assertion about one cannot pass
 * on its neighbour. By position and not by the day's name: `formatDay` writes an Arabic date with
 * directional marks in it, and a test that cannot find its own button fails for the wrong reason.
 */
function dateButton(markup: string, nth: number): string {
  const buttons = [...markup.matchAll(/<button\b[\s\S]*?<\/button>/gu)].map((match) => match[0]);

  return buttons[nth] ?? '';
}

describe('TP-78 the date step with a waitlist offer', () => {
  it('TP-78 opens on the offered date, already chosen', () => {
    // `aria-pressed` is the only thing in the markup that says which date is selected, and
    // without the offer being joined in it reads "false" on every date — the step compares
    // against `chosen` for a date with room and against the waitlist panel for one without.
    const offered = dateButton(render(), 0);

    expect(offered).toContain('aria-pressed="true"');
    expect(offered).toContain('2 Jan 2027');
    expect(offered).not.toContain('dateFull');
  });

  it('TP-78 says how many seats are being held, not "Full"', () => {
    const offered = dateButton(render(), 0);

    expect(textOf(offered)).toContain('4 seats left');
    expect(textOf(offered)).not.toContain('Full');
  });

  it('TP-78 says it in Arabic with Arabic-Indic digits', () => {
    // `TP-39`'s lesson: a number put into a translated sentence raw prints Latin digits inside
    // Arabic prose, and no build reports it.
    const offered = dateButton(render('ar'), 0);

    expect(offered).toContain('aria-pressed="true"');
    expect(textOf(offered)).toMatch(/٤\s*(مقاعد|مقعد)/u);
    expect(textOf(offered)).not.toMatch(/\d/u);
  });

  it('TP-78 leaves the date full for a visitor with no offer', () => {
    // The same list, no token: the public answer stands, the date reads full, and clicking it
    // opens the waitlist panel (`TP-47`). Nothing here invents room for anybody.
    const offered = dateButton(render('en', null), 0);

    expect(offered).toContain('aria-pressed="false"');
    expect(offered).toContain('dateFull');
    expect(textOf(offered)).toContain('Full');
  });
});

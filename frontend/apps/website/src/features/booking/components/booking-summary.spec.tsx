import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn } from '@/test/intl';

import type { ProgrammeQuote, QuotedVoucher } from '../../programmes';
import { BookingSummary } from './booking-summary';

/**
 * `TP-46`: the panel that shows what a voucher took off — `UC-B06`'s first acceptance criterion,
 * *"the quote shows the discount and the new total"*, as a test rather than a screenshot.
 *
 * **Not one figure here is the browser's.** The quote below is what a server answered with, so what
 * this asserts is that the panel prints it: a discount worked out in the browser is the thing `D7`
 * exists to prevent, and a test that recomputed one would be testing the wrong product.
 */

/** Two adults on `luxaswan5`, $1,380, as the API answers it. */
const QUOTE: ProgrammeQuote = {
  date: '2027-03-06',
  currency: 'USD',
  rate: 1,
  adults: 2,
  children: 0,
  infants: 0,
  singleRooms: 0,
  pax: 2,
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
  tripMinor: 138000,
  singleSupplementMinor: 0,
  beforeDiscountMinor: 138000,
  addons: [],
  addonsMinor: 0,
  voucher: null,
  totalMinor: 138000,
  depositPct: 20,
  depositMinor: 27600,
  balanceMinor: 110400,
  balanceDueOn: '2027-02-20',
  balanceDueNow: false,
  deal: null,
  departure: { seatsLeft: 8, guaranteed: true },
};

/**
 * The quote as the server answers it once a code has been asked about.
 *
 * Every figure is given, never worked out from another one: this stands in for the API, and a
 * fixture that computes a deposit from a total is a test agreeing with itself about the one rule
 * the server owns.
 */
function withVoucher(voucher: QuotedVoucher, due: Partial<ProgrammeQuote> = {}): ProgrammeQuote {
  return { ...QUOTE, voucher, ...due };
}

/** Ten per cent off $1,380: the trip $1,242, the deposit $248.40, the rest $993.60. */
const TEN_PER_CENT = { totalMinor: 124200, depositMinor: 24840, balanceMinor: 99360 };

const applied: QuotedVoucher = {
  code: 'TP-WELCOME10',
  applied: true,
  refusal: null,
  discountMinor: 13800,
};

const refusedCode: QuotedVoucher = {
  code: 'TP-RAMADAN15',
  applied: false,
  refusal: 'expired',
  discountMinor: 0,
};

function render(quote: ProgrammeQuote, locale: Language = 'en'): string {
  return renderIn(
    locale,
    <BookingSummary
      quote={quote}
      group={{ adults: 2, children: 0, infants: 0, singleRooms: 0 }}
      date="2027-03-06"
      addons={[]}
      stale={false}
      failed={false}
      canContinue
      canGoBack={false}
      onContinue={() => undefined}
      onBack={() => undefined}
      onVoucher={() => undefined}
      hint={null}
      note={null}
      continueLabel="Continue"
    />,
  );
}

describe('TP-46 the booking summary', () => {
  it('TP-46 shows the discount and the new total', () => {
    const markup = render(withVoucher(applied, TEN_PER_CENT));

    expect(markup).toContain('TP-WELCOME10');
    expect(markup).toContain('−$138');
    expect(markup).toContain('$1,242');
    // And the old total is gone from the panel, which is the half a careless version misses: a
    // discount line under an unchanged total is worse than no discount line at all.
    expect(markup).not.toContain('$1,380');
  });

  it('TP-46 shows no discount line for a code that was refused', () => {
    const markup = render(withVoucher(refusedCode));

    expect(markup).not.toContain('−$');
    expect(markup).toContain('$1,380');
  });

  it('TP-46 shows no discount line when no code was sent', () => {
    expect(render(QUOTE)).not.toContain('−$');
  });

  it('TP-46 keeps the code readable on the Arabic page', () => {
    const markup = render(withVoucher(applied, TEN_PER_CENT), 'ar');

    expect(markup).toContain('TP-WELCOME10');
    expect(markup).toContain('قسيمة');
  });
});

import { describe, expect, it } from 'vitest';

import { creditableMinor, paymentMismatch } from './reconciliation.js';

/**
 * `TP-80`, criterion 2: what counts as a difference, and what is done about it.
 *
 * The figures are a real deposit: `$276` of a `$1,380` trip, in minor units, which is what
 * `pay-the-deposit.int-spec.ts` and the `luxaswan5` walk-throughs have used throughout.
 */
const ours = { amountMinor: 27_600, currency: 'USD' };

describe('paymentMismatch', () => {
  it('says nothing when the two agree, which is every ordinary payment', () => {
    expect(paymentMismatch(ours, { amountMinor: 27_600, currency: 'USD' })).toBeNull();
  });

  it('ignores the case a provider happens to spell its currency in', () => {
    // `paymob.gateway.ts` reads the currency out of Paymob's JSON, which is not always upper
    // case. A mismatch raised over spelling would send Finance after a payment that is fine.
    expect(paymentMismatch(ours, { amountMinor: 27_600, currency: 'usd' })).toBeNull();
    expect(paymentMismatch(ours, { amountMinor: 27_600, currency: ' Usd ' })).toBeNull();
  });

  it('reports a provider that took more than we asked for', () => {
    expect(paymentMismatch(ours, { amountMinor: 30_000, currency: 'USD' })).toEqual({
      kind: 'amount',
      currency: 'USD',
      oursMinor: 27_600,
      theirsMinor: 30_000,
      differenceMinor: 2_400,
    });
  });

  it('reports a provider that took less, as a negative difference', () => {
    // The sign is the whole information: "short by 100" and "over by 100" are different
    // conversations, and a difference reported as an absolute value loses which one it is.
    expect(paymentMismatch(ours, { amountMinor: 27_500, currency: 'USD' })).toMatchObject({
      kind: 'amount',
      differenceMinor: -100,
    });
  });

  it('reports a different currency as its own kind, not as an amount', () => {
    // 27,600 EGP and 27,600 USD are not "the same amount": they are not comparable at all, and
    // folding this into the amount case would make the difference read as nought.
    expect(paymentMismatch(ours, { amountMinor: 27_600, currency: 'EGP' })).toEqual({
      kind: 'currency',
      ours: 'USD',
      theirs: 'EGP',
    });
  });

  it('reports the currency first when both disagree', () => {
    expect(paymentMismatch(ours, { amountMinor: 1_300_000, currency: 'EGP' })).toMatchObject({
      kind: 'currency',
    });
  });
});

describe('creditableMinor', () => {
  it('credits the provider figure, because paid_minor means money received', () => {
    expect(creditableMinor(ours, { amountMinor: 30_000, currency: 'USD' })).toBe(30_000);
    expect(creditableMinor(ours, { amountMinor: 27_500, currency: 'USD' })).toBe(27_500);
  });

  it('credits nought when the currency disagrees, rather than inventing a rate', () => {
    // `D26` makes a rate a settings decision. A command that converted here would put EGP into a
    // USD total, and the audit row is what says the total was deliberately left alone.
    expect(creditableMinor(ours, { amountMinor: 1_300_000, currency: 'EGP' })).toBe(0);
  });

  it('is the amount itself on every ordinary payment', () => {
    expect(creditableMinor(ours, { amountMinor: 27_600, currency: 'usd' })).toBe(27_600);
  });

  it('credits our own figure when the provider reported none, not nought', () => {
    // The direction that matters. Crediting nought would leave somebody who has paid still owing
    // the money — chased by `send-balance-reminders`, and eventually losing their seats to
    // `expire-holds` — while crediting our figure is at worst the amount we asked for.
    expect(creditableMinor(ours, { amountMinor: 0, currency: 'USD' })).toBe(ours.amountMinor);
    expect(creditableMinor(ours, { amountMinor: 0, currency: '' })).toBe(ours.amountMinor);
  });
});

describe('paymentMismatch when the provider reports no amount', () => {
  // Both adapters fall back to nought when they cannot read one — `paymob.gateway.ts` parses
  // `Number(transaction['amount_cents'] ?? 0)` — and this is only ever asked of a **succeeded**
  // event, so nought is a parse failure rather than a refund. Found by running the job against
  // the compiled worker, where `FakeGateway` answered nought for a reference whose intent was
  // created in another process.
  it('reports it as its own kind, not as an amount that differs by everything', () => {
    expect(paymentMismatch(ours, { amountMinor: 0, currency: 'USD' })).toEqual({
      kind: 'unreadable',
      currency: 'USD',
      oursMinor: ours.amountMinor,
    });
  });

  it('reports it before the currency, because an unreadable figure has no currency to compare', () => {
    expect(paymentMismatch(ours, { amountMinor: 0, currency: 'EGP' })).toMatchObject({
      kind: 'unreadable',
    });
  });

  it('treats a negative figure the same way, since a success cannot have taken money back', () => {
    expect(paymentMismatch(ours, { amountMinor: -27_600, currency: 'USD' })).toMatchObject({
      kind: 'unreadable',
    });
  });
});

import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn } from '@/test/intl';

import type { QuotedVoucher } from '../../programmes';
import { VoucherField } from './voucher-field';

/**
 * `TP-46`: the box a voucher code is typed into (`UC-B06`).
 *
 * The markup is what is asserted, because this arrives before any JavaScript does — and because
 * the two things most worth checking are invisible in every other check we run. A control with no
 * label type-checks, lints, builds and looks right to anyone who can see the placeholder; and a
 * refusal message naming a key nobody has written renders the key path itself, in whichever
 * language nobody opened.
 *
 * Rendered against the real catalogues, both of them (`TP-39`).
 */

function render(voucher: QuotedVoucher | null, locale: Language = 'en'): string {
  return renderIn(locale, <VoucherField voucher={voucher} busy={false} onApply={() => undefined} />);
}

const refused = (refusal: string): QuotedVoucher => ({
  code: 'TP-RAMADAN15',
  applied: false,
  refusal,
  discountMinor: 0,
});

describe('TP-46 the voucher box', () => {
  it('TP-46 asks nothing until a visitor says they have a code', () => {
    const markup = render(null);

    expect(markup).toContain('Have a promo code?');
    expect(markup).not.toContain('<input');
  });

  it('TP-46 opens already asked when the server has answered about a code', () => {
    // Whatever the quote carries is a code somebody typed, so the box comes back open holding it
    // — a refusal with the box shut would be a reason nobody can act on.
    const markup = render(refused('expired'));

    expect(markup).toContain('<input');
    expect(markup).toContain('value="TP-RAMADAN15"');
  });

  it('TP-46 binds its label to its input, which nothing else would catch', () => {
    const markup = render(refused('expired'));

    const input = /<input\b[^>]*\bid="([^"]+)"/.exec(markup)?.[1];
    expect(input).toBe('voucher-code');
    expect(markup).toContain('<label class=');
    expect(markup).toContain(`for="${String(input)}"`);
  });

  it('TP-46 keeps the code left-to-right, whichever way the page runs', () => {
    // A code in Latin letters inside an Arabic paragraph reads backwards. The sign-in screen has
    // set this on its email field since `TP-272`; this is the same fault on a different form.
    expect(render(refused('expired'), 'ar')).toContain('dir="ltr"');
  });

  it('TP-46 points the input at the reason it was refused', () => {
    const markup = render(refused('used_up'));

    expect(markup).toContain('aria-describedby="voucher-problem"');
    expect(markup).toContain('id="voucher-problem"');
    expect(markup).toContain('role="alert"');
  });

  it.each([
    ['not_found', 'We do not recognise that code. Check it and try again.'],
    ['expired', 'That code has expired.'],
    ['used_up', 'That code has been used as many times as it allows.'],
    ['wrong_programme', 'That code is for another trip, so it cannot be used on this one.'],
    ['inactive', 'That code is no longer being accepted.'],
    ['scope_not_supported', 'That code cannot be used on this booking.'],
  ])('TP-46 explains %s rather than saying "not valid"', (refusal, sentence) => {
    expect(render(refused(refusal))).toContain(sentence);
  });

  it('TP-46 says it in Arabic too, and never as a key path', () => {
    const markup = render(refused('expired'), 'ar');

    expect(markup).toContain('انتهت صلاحية هذا الكود.');
    expect(markup).not.toContain('booking.voucher');
  });

  it('TP-46 says nothing beside the box about a code that worked', () => {
    // The summary shows the amount, which says more than a second "it worked" would.
    const markup = render({ code: 'TP-WELCOME10', applied: true, refusal: null, discountMinor: 7600 });

    expect(markup).toContain('value="TP-WELCOME10"');
    expect(markup).not.toContain('That code');
  });
});

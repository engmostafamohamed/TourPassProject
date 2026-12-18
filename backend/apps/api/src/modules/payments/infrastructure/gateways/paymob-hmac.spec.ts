import { describe, expect, it } from 'vitest';

import {
  PAYMOB_HMAC_FIELDS,
  missingFields,
  paymobHmac,
  paymobSignedString,
  verifyPaymobHmac,
} from './paymob-hmac.js';

/**
 * The signature check (`TP-100`).
 *
 * The field order is not vendor-published — see the file's own note — so these tests pin the
 * two things that can be pinned without Paymob: that the string is built exactly as the two
 * SDKs build it, and that **anything which does not verify is refused**. The second is the half
 * that has to be right even if the first turns out wrong.
 */

/** A callback's `obj`, with every one of the twenty fields the digest reads. */
const transaction = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 192_036_465,
  pending: false,
  amount_cents: 100_000,
  success: true,
  is_auth: false,
  is_capture: false,
  is_standalone_payment: true,
  is_voided: false,
  is_refunded: false,
  is_3d_secure: true,
  integration_id: 1_256,
  has_parent_transaction: false,
  error_occured: false,
  owner: 234,
  created_at: '2024-06-13T11:33:44.592345',
  currency: 'EGP',
  order: { id: 2_346 },
  source_data: { pan: 'MasterCard', sub_type: 'card', type: 'card' },
  ...over,
});

const SECRET = 'a-merchant-hmac-secret-for-tests';

describe('the signed string', () => {
  it('TP-100 reads exactly twenty fields', () => {
    expect(PAYMOB_HMAC_FIELDS).toHaveLength(20);
  });

  it('TP-100 keeps them in lexicographic order', () => {
    // Not decoration: it is the only internal check available on a list nobody can look up, and
    // a field inserted in the wrong place would be invisible otherwise.
    expect([...PAYMOB_HMAC_FIELDS]).toEqual([...PAYMOB_HMAC_FIELDS].sort());
  });

  it('TP-100 joins the values with nothing between them', () => {
    const signed = paymobSignedString(transaction());

    // amount_cents, created_at, currency, then the booleans — the order the SDKs agree on.
    expect(signed.startsWith('1000002024-06-13T11:33:44.592345EGPfalsefalse')).toBe(true);
    // ...order.id, owner, pending, then the source_data fields and success.
    expect(signed.endsWith('2346234falseMasterCardcardcardtrue')).toBe(true);
  });

  it('TP-100 writes a boolean as true or false in lower case', () => {
    expect(paymobSignedString(transaction({ success: false }))).toContain('false');
    expect(paymobSignedString(transaction({ success: true })).endsWith('true')).toBe(true);
  });

  it('TP-100 reaches into order.id and source_data, not just the top level', () => {
    const signed = paymobSignedString(
      transaction({ order: { id: 777 }, source_data: { pan: 'Visa', sub_type: 'card', type: 'card' } }),
    );

    expect(signed).toContain('777');
    expect(signed).toContain('Visa');
  });

  it('TP-100 says which fields a callback did not carry', () => {
    // The treatment of a missing field — empty string — is the least-supported part of the
    // rule, so a caller can see it happened rather than find out from a failed signature.
    expect(missingFields(transaction())).toEqual([]);
    expect(missingFields(transaction({ owner: undefined }))).toEqual(['owner']);
  });
});

describe('verifying', () => {
  it('TP-100 accepts a signature it made itself', () => {
    const body = transaction();

    expect(verifyPaymobHmac(body, paymobHmac(body, SECRET), SECRET)).toBe(true);
  });

  it('TP-100 is case-insensitive about the hex it is given', () => {
    const body = transaction();

    expect(verifyPaymobHmac(body, paymobHmac(body, SECRET).toUpperCase(), SECRET)).toBe(true);
  });

  it('TP-100 ignores whitespace around the signature', () => {
    const body = transaction();

    expect(verifyPaymobHmac(body, `  ${paymobHmac(body, SECRET)}\n`, SECRET)).toBe(true);
  });

  it('TP-100 refuses a signature made with another secret', () => {
    const body = transaction();

    expect(verifyPaymobHmac(body, paymobHmac(body, 'somebody-elses-secret-value-here'), SECRET)).toBe(false);
  });

  it.each([
    ['the amount', { amount_cents: 1 }],
    ['the outcome', { success: false }],
    ['the order', { order: { id: 9_999 } }],
    ['the card', { source_data: { pan: 'Visa', sub_type: 'card', type: 'card' } }],
  ])('TP-100 refuses a callback whose %s was changed after signing', (_name, tampered) => {
    // The attack the signature exists for: a real callback replayed with `success` flipped, or
    // the amount raised. Every one of these must fail.
    const signed = paymobHmac(transaction(), SECRET);

    expect(verifyPaymobHmac(transaction(tampered), signed, SECRET)).toBe(false);
  });

  it('TP-100 refuses an empty signature rather than treating it as absent', () => {
    expect(verifyPaymobHmac(transaction(), '', SECRET)).toBe(false);
  });

  it('TP-100 refuses a signature of the wrong length without throwing', () => {
    // `timingSafeEqual` throws on unequal lengths, which would turn a forged callback into a
    // 500 and an alert instead of a clean refusal.
    expect(() => verifyPaymobHmac(transaction(), 'abc123', SECRET)).not.toThrow();
    expect(verifyPaymobHmac(transaction(), 'abc123', SECRET)).toBe(false);
  });
});

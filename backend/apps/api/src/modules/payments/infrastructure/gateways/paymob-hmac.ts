import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Checks that a Paymob callback really came from Paymob.
 *
 * **This is the one place in the product where getting a detail wrong means accepting forged
 * payments**, so where the knowledge came from is written down rather than assumed.
 *
 * ## What is vendor-confirmed and what is not
 *
 * Paymob's own documentation (read 2026-12-18) says only this much:
 *
 * > "Whenever you receive a callback from Accept, even if it's (Processed, Response, or Card
 * > token), it includes an HMAC query parameter."
 *
 * and names the algorithm as nothing firmer than "a cryptographic hash function (such as
 * SHA-512)". **It does not publish the field list.** Four official pages were tried; the one
 * the navigation points at serves the docs overview instead.
 *
 * The twenty fields below, their order, SHA-512, and lower-case hex come from **two independent
 * third-party SDKs that agree exactly** — `SENESO/Paymob.Net` (C#) and `some-of-cs/some-paymob`
 * (Rust). Agreement between two readers of the same unreachable spec is consistency, not
 * confirmation.
 *
 * **So this is unverified against a live callback, and that is written on `TP-100`.** The first
 * real sandbox callback (`D27` → `D18`) settles it. Until then the behaviour is chosen to fail
 * in the safe direction: anything that does not verify is refused.
 *
 * The list happens to be the twenty field names in lexicographic order, which is a reassuring
 * sign that it is a rule rather than somebody's guess.
 */
export const PAYMOB_HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  // One `r`. Paymob's own callback sample spells it this way, so the typo is part of the API.
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order.id',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
] as const;

/**
 * One field out of the callback's `obj`, as a string for the digest.
 *
 * A boolean is `true`/`false` lower case, and a missing value is the empty string. Both follow
 * the two SDKs; neither is stated by Paymob, and the second is the one most likely to be wrong,
 * so a field that is absent is worth noticing rather than silently treating as blank — see
 * `missingFields` below.
 */
function fieldValue(source: Record<string, unknown>, path: string): string | undefined {
  const value = path.split('.').reduce<unknown>((at, key) => {
    return at !== null && typeof at === 'object' ? (at as Record<string, unknown>)[key] : undefined;
  }, source);

  if (value === undefined || value === null) return undefined;
  if (typeof value === 'boolean') return value ? 'true' : 'false';

  return String(value);
}

/** The string Paymob signs: twenty values, in order, with nothing between them. */
export function paymobSignedString(transaction: Record<string, unknown>): string {
  return PAYMOB_HMAC_FIELDS.map((field) => fieldValue(transaction, field) ?? '').join('');
}

/** Which of the twenty the callback did not carry. Empty on a well-formed one. */
export function missingFields(transaction: Record<string, unknown>): string[] {
  return PAYMOB_HMAC_FIELDS.filter((field) => fieldValue(transaction, field) === undefined);
}

export function paymobHmac(transaction: Record<string, unknown>, secret: string): string {
  return createHmac('sha512', secret).update(paymobSignedString(transaction), 'utf8').digest('hex');
}

/**
 * Whether the callback's own `hmac` matches.
 *
 * Compared in constant time. A `!==` on a hex string leaks how much of a forged signature was
 * right, one byte at a time, and a webhook endpoint is a thing anyone on the internet may call
 * as often as they like.
 */
export function verifyPaymobHmac(
  transaction: Record<string, unknown>,
  received: string,
  secret: string,
): boolean {
  const expected = paymobHmac(transaction, secret);
  const given = received.trim().toLowerCase();

  // Length first: `timingSafeEqual` throws on a mismatch rather than returning false, and a
  // wrong length is not a secret worth protecting.
  if (given.length !== expected.length) return false;

  return timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(given, 'utf8'));
}

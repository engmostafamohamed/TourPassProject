import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verifies a signed webhook from Resend (`TP-53`).
 *
 * Resend signs with **Svix**, whose scheme is published and has a test vector — which
 * `webhook-signature.spec.ts` uses, so this implementation is checked against Svix's own numbers
 * rather than against itself. That is one better than `TP-100`'s Paymob HMAC, whose field order
 * had to be taken from two third-party SDKs that happened to agree.
 *
 * **No `svix` package**, for `D41`'s reason and the one already applied to Resend's own SDK: the
 * whole scheme is a digest over three strings, and a dependency to wrap thirty lines is a version
 * to track for ever. Hand-rolled here, as the Paymob HMAC is.
 *
 * The scheme, from `docs.svix.com/receiving/verifying-payloads/how-manual`:
 *
 *   - the signed content is `${svix-id}.${svix-timestamp}.${raw body}`;
 *   - the key is the part of the secret **after** `whsec_`, **base64-decoded**;
 *   - the signature is base64 HMAC-SHA256;
 *   - `svix-signature` is a space-separated list of `v1,<base64>`, so a secret can be rotated
 *     with no downtime — any one match is a pass;
 *   - the timestamp is seconds since the epoch and has to be inside a tolerance, or a captured
 *     callback can be replayed for ever.
 */

/** What a signed callback arrives with. The body is the **bytes**, never a re-serialised object. */
export interface SignedWebhook {
  id: string;
  timestamp: string;
  /** The whole `svix-signature` header, list and version prefixes included. */
  signature: string;
  rawBody: string;
}

/** Why a callback was refused, for the log. Never which part of the digest differed. */
export type WebhookRefusal = 'incomplete' | 'stale' | 'bad_signature';

/**
 * How far out of date a callback may be.
 *
 * Five minutes, which is what Resend itself allows. Without it, anybody who ever captured one
 * valid callback could replay it for ever — the signature stays valid, because the signature is
 * over content that does not change.
 */
export const WEBHOOK_TOLERANCE_SECONDS = 300;

/** `null` when the callback is genuine, otherwise why it is not. */
export function verifyWebhookSignature(
  secret: string,
  webhook: SignedWebhook,
  now: Date = new Date(),
): WebhookRefusal | null {
  if (webhook.id === '' || webhook.timestamp === '' || webhook.signature === '') return 'incomplete';

  const sentAt = Number(webhook.timestamp);
  if (!Number.isFinite(sentAt)) return 'incomplete';

  const age = Math.abs(now.getTime() / 1000 - sentAt);
  // Both directions: a callback from the future is as wrong as one from last week, and a clock
  // that has drifted far enough to matter is worth finding out about.
  if (age > WEBHOOK_TOLERANCE_SECONDS) return 'stale';

  const expected = createHmac('sha256', keyFrom(secret))
    .update(`${webhook.id}.${webhook.timestamp}.${webhook.rawBody}`)
    .digest('base64');

  const offered = webhook.signature
    .split(' ')
    .filter((part) => part.startsWith('v1,'))
    .map((part) => part.slice('v1,'.length));

  // Any one of them. A rotation hands out a second secret and signs with both for a while, so
  // insisting on the first entry is how a rotation takes the integration down.
  return offered.some((candidate) => sameDigest(candidate, expected)) ? null : 'bad_signature';
}

/** The HMAC key: what follows `whsec_`, base64-decoded. */
function keyFrom(secret: string): Buffer {
  return Buffer.from(secret.startsWith('whsec_') ? secret.slice('whsec_'.length) : secret, 'base64');
}

/**
 * Compares two base64 digests without leaking where they differ.
 *
 * `timingSafeEqual` throws on a length mismatch, so the lengths are compared first — which is
 * safe to do in ordinary time, since the length of a SHA-256 digest is not a secret. The same
 * shape as `verifyPaymobHmac`, which `TP-100` had to learn the same lesson about.
 */
function sameDigest(offered: string, expected: string): boolean {
  const a = Buffer.from(offered, 'base64');
  const b = Buffer.from(expected, 'base64');

  return a.length === b.length && timingSafeEqual(a, b);
}

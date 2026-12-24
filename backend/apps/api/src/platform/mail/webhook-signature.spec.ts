import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  verifyWebhookSignature,
  WEBHOOK_TOLERANCE_SECONDS,
  type SignedWebhook,
} from './webhook-signature.js';

/**
 * Svix's own published test vector.
 *
 * This is the part of the file worth having: it checks the implementation against the scheme's
 * author rather than against itself. `TP-100`'s Paymob HMAC had no such thing — its field order
 * came from two third-party SDKs that agreed with each other, which is consistency and not
 * confirmation — so a published vector is the strongest evidence available here.
 */
const VECTOR = {
  secret: 'whsec_plJ3nmyCDGBKInavdOK15jsl',
  id: 'msg_loFOjxBNrRLzqYUf',
  timestamp: '1731705121',
  rawBody: '{"event_type":"ping","data":{"success":true}}',
  signature: 'v1,rAvfW3dJ/X/qxhsaXPOyyCGmRKsaKWcsNccKXlIktD0=',
};

/** The instant the vector was signed, so the tolerance does not refuse it for being old. */
const SIGNED_AT = new Date(Number(VECTOR.timestamp) * 1000);

const SECRET = 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw';

/** Signs a callback the way Resend would, for the cases no published vector covers. */
function signed(over: Partial<SignedWebhook> = {}, secret = SECRET): SignedWebhook {
  const webhook: SignedWebhook = {
    id: 'msg_2aBcDeFgHiJkLmNoPqRsTuV',
    timestamp: String(Math.floor(Date.now() / 1000)),
    signature: '',
    rawBody: '{"type":"email.bounced","data":{"email_id":"re_abc123"}}',
    ...over,
  };

  const digest = createHmac('sha256', Buffer.from(secret.slice('whsec_'.length), 'base64'))
    .update(`${webhook.id}.${webhook.timestamp}.${webhook.rawBody}`)
    .digest('base64');

  return { ...webhook, signature: over.signature ?? `v1,${digest}` };
}

describe('TP-53: verifying a signed webhook from Resend', () => {
  it("accepts Svix's own published test vector", () => {
    expect(verifyWebhookSignature(VECTOR.secret, VECTOR, SIGNED_AT)).toBeNull();
  });

  it('refuses the same vector under a different secret', () => {
    expect(verifyWebhookSignature(SECRET, VECTOR, SIGNED_AT)).toBe('bad_signature');
  });

  it('refuses the vector with one byte of the body changed', () => {
    const tampered = { ...VECTOR, rawBody: VECTOR.rawBody.replace('true', 'fals') };

    expect(verifyWebhookSignature(VECTOR.secret, tampered, SIGNED_AT)).toBe('bad_signature');
  });

  it('accepts a callback we sign ourselves, which is what the integration test sends', () => {
    expect(verifyWebhookSignature(SECRET, signed())).toBeNull();
  });

  it('accepts any one of several signatures, so a secret can be rotated', () => {
    const old = signed({}, 'whsec_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    const current = signed({ id: old.id, timestamp: old.timestamp, rawBody: old.rawBody });

    const both = { ...current, signature: `${old.signature} ${current.signature}` };

    expect(verifyWebhookSignature(SECRET, both)).toBeNull();
  });

  it('ignores a version it does not know rather than trusting it', () => {
    const webhook = signed();

    expect(
      verifyWebhookSignature(SECRET, { ...webhook, signature: webhook.signature.replace('v1,', 'v2,') }),
    ).toBe('bad_signature');
  });

  it('refuses a replay, however well signed', () => {
    // The whole reason the timestamp is in the digest: the signature of a captured callback
    // stays valid for ever, because the content it signs never changes.
    const old = Math.floor(Date.now() / 1000) - WEBHOOK_TOLERANCE_SECONDS - 1;

    expect(verifyWebhookSignature(SECRET, signed({ timestamp: String(old) }))).toBe('stale');
  });

  it('refuses a callback from the future, which is a clock that has drifted', () => {
    const ahead = Math.floor(Date.now() / 1000) + WEBHOOK_TOLERANCE_SECONDS + 1;

    expect(verifyWebhookSignature(SECRET, signed({ timestamp: String(ahead) }))).toBe('stale');
  });

  it.each([
    ['no id', { id: '' }],
    ['no timestamp', { timestamp: '' }],
    ['no signature header', { signature: '' }],
    ['a timestamp that is not a number', { timestamp: 'yesterday' }],
  ])('refuses a callback with %s', (_name, broken) => {
    expect(verifyWebhookSignature(SECRET, signed(broken))).toBe('incomplete');
  });

  it('refuses a signature of the wrong length without throwing', () => {
    // `timingSafeEqual` throws on a length mismatch, and a forged callback must earn a refusal
    // rather than a 500 — the same case `TP-100` had to fix in the Paymob HMAC.
    expect(verifyWebhookSignature(SECRET, signed({ signature: 'v1,AAAA' }))).toBe('bad_signature');
  });
});

import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import {
  decryptSecret,
  encryptSecret,
  newSecretKey,
  readSecretKey,
  sameKey,
  SECRET_KEY_BYTES,
} from './secret-box.js';

const key = (): Buffer => randomBytes(SECRET_KEY_BYTES);

describe('a key', () => {
  it('is 32 bytes, because AES-256', () => {
    expect(Buffer.from(newSecretKey(), 'base64').byteLength).toBe(SECRET_KEY_BYTES);
  });

  it('reads back as the same bytes it was printed from', () => {
    const value = newSecretKey();
    expect(sameKey(readSecretKey(value), readSecretKey(value))).toBe(true);
  });

  it('is two different keys twice', () => {
    expect(newSecretKey()).not.toBe(newSecretKey());
  });

  it('refuses a key of the wrong length, naming what it got', () => {
    // The commonest mistake there is: 16 bytes copied from somewhere, or a hex string pasted
    // where base64 was asked for. Silently padding it would halve the key.
    const short = randomBytes(16).toString('base64');
    expect(() => readSecretKey(short)).toThrow(/16/u);
  });
});

describe('a secret', () => {
  it('comes back out exactly as it went in', () => {
    const k = key();
    const secret = 'JBSWY3DPEHPK3PXP';

    expect(decryptSecret(encryptSecret(secret, k), k)).toBe(secret);
  });

  it('keeps non-Latin text', () => {
    // A passport number is Latin; a name on a document is not. The same box will hold both.
    const k = key();
    expect(decryptSecret(encryptSecret('سلمى فاروق', k), k)).toBe('سلمى فاروق');
  });

  it('encrypts to something different every time, so two equal secrets do not look equal', () => {
    // Without a fresh IV, two staff members with the same secret would have the same ciphertext
    // — which is a row anybody with read access can compare.
    const k = key();
    expect(encryptSecret('same', k)).not.toBe(encryptSecret('same', k));
  });

  it('carries its version, so an old row can be told apart later', () => {
    expect(encryptSecret('x', key()).startsWith('v1.')).toBe(true);
  });

  it('does not hold the secret anywhere a reader can see it', () => {
    const stored = encryptSecret('JBSWY3DPEHPK3PXP', key());
    expect(stored).not.toContain('JBSWY3DPEHPK3PXP');
  });
});

describe('a secret that cannot be trusted', () => {
  it('refuses the wrong key rather than answering rubbish', () => {
    const stored = encryptSecret('JBSWY3DPEHPK3PXP', key());
    expect(() => decryptSecret(stored, key())).toThrow();
  });

  it('refuses a ciphertext somebody has edited', () => {
    // The whole reason for GCM. With CBC this would decrypt to different bytes and the
    // application would use them.
    const k = key();
    const stored = encryptSecret('JBSWY3DPEHPK3PXP', k);
    const parts = stored.split('.');
    const edited = [parts[0], parts[1], parts[2], Buffer.from('tampered').toString('base64url')].join('.');

    expect(() => decryptSecret(edited, k)).toThrow();
  });

  it('refuses a value that was never written by this encryption', () => {
    expect(() => decryptSecret('JBSWY3DPEHPK3PXP', key())).toThrow(/not written by this encryption/u);
  });

  it('refuses a value from a version this build does not know', () => {
    const k = key();
    const stored = encryptSecret('x', k).replace(/^v1\./u, 'v2.');
    expect(() => decryptSecret(stored, k)).toThrow(/version/u);
  });

  it('refuses the right shape at the wrong size', () => {
    const k = key();
    const parts = encryptSecret('x', k).split('.');
    const shortIv = [parts[0], Buffer.from('short').toString('base64url'), parts[2], parts[3]].join('.');

    expect(() => decryptSecret(shortIv, k)).toThrow(/wrong size/u);
  });
});

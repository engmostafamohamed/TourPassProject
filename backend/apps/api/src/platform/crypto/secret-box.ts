import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Encrypting a short secret this product has to be able to read back again.
 *
 * **Not a password.** A password is hashed and never recovered, which is what `password-hash.ts`
 * does. A TOTP secret is the opposite: the server has to hold the same bytes the authenticator
 * app holds, or it cannot compute the same six digits — so it is encrypted, with a key that lives
 * outside the database (`iam.prisma`'s `totp_secret_encrypted`, and
 * `customer_documents.number_encrypted` next).
 *
 * **Why it exists at all:** a column called `_encrypted` holding plaintext is the fault this
 * repository keeps finding in another form — a name that promises something the code does not do.
 * `TP-54` is the first thing to read that column, so it is where the promise gets kept.
 *
 * AES-256-GCM over `node:crypto`, so there is no new library. GCM rather than CBC because it
 * authenticates: a ciphertext somebody has edited in the database fails to open rather than
 * decrypting to rubbish the application then uses.
 */

/** 32 bytes, because AES-256. A key of any other length is refused where it is read. */
export const SECRET_KEY_BYTES = 32;

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/**
 * The prefix every ciphertext carries, so the day the algorithm or the key changes there is
 * something to tell the old rows apart by. A value with no prefix is not one of ours.
 */
const VERSION = 'v1';

/** Turns the configured value into the key itself, or says why it cannot. */
export function readSecretKey(value: string): Buffer {
  const key = Buffer.from(value, 'base64');
  if (key.byteLength !== SECRET_KEY_BYTES) {
    throw new Error(
      `SECRET_ENCRYPTION_KEY must be ${String(SECRET_KEY_BYTES)} bytes of base64; this one decodes to ${String(key.byteLength)}.`,
    );
  }
  return key;
}

/** A key, printed the way the environment variable wants it. Used by the setup instructions. */
export function newSecretKey(): string {
  return randomBytes(SECRET_KEY_BYTES).toString('base64');
}

/** `v1.<iv>.<tag>.<ciphertext>`, each part base64url, all of it safe to store and to log a prefix of. */
export function encryptSecret(plaintext: string, key: Buffer): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [VERSION, b64(iv), b64(tag), b64(ciphertext)].join('.');
}

/**
 * The plaintext back, or a throw.
 *
 * **Every failure throws**, and that is deliberate: a caller that got `null` for a secret it
 * cannot read would have to decide what to do about it, and the only safe decision — refuse —
 * is the one a forgotten `if` skips. A wrong key, an edited row and a truncated value are all
 * "this server cannot read this", which is a 500 with a request id, not a sign-in.
 */
export function decryptSecret(stored: string, key: Buffer): string {
  const parts = stored.split('.');
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error('That value was not written by this encryption, or not by this version of it.');
  }

  const [, ivPart, tagPart, ciphertextPart] = parts as [string, string, string, string];
  const iv = unb64(ivPart);
  const tag = unb64(tagPart);
  if (iv.byteLength !== IV_BYTES || tag.byteLength !== TAG_BYTES) {
    throw new Error('That ciphertext is the right shape but the wrong size.');
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(unb64(ciphertextPart)), decipher.final()]).toString('utf8');
}

/**
 * Whether two keys are the same, without the comparison itself saying how far it got.
 *
 * Only used by the spec and by a key-rotation check; `timingSafeEqual` refuses two buffers of
 * different lengths, so the lengths are compared first.
 */
export function sameKey(a: Buffer, b: Buffer): boolean {
  return a.byteLength === b.byteLength && timingSafeEqual(a, b);
}

const b64 = (bytes: Buffer): string => bytes.toString('base64url');
const unb64 = (text: string): Buffer => Buffer.from(text, 'base64url');

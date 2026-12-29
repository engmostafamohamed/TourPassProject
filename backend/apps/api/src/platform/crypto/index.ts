/**
 * Cryptography the application does itself: hashing a password today, encrypting a TOTP secret
 * since `TP-54`, and a passport number next.
 *
 * Not in `@tourpass/shared`: that package is pure TypeScript with no native dependency, and
 * argon2 is a compiled binding. A test of a money rule should not have to load one.
 */
export { hashPassword, spendVerifyTime, verifyPassword } from './password-hash.js';
export {
  decryptSecret,
  encryptSecret,
  newSecretKey,
  readSecretKey,
  sameKey,
  SECRET_KEY_BYTES,
} from './secret-box.js';
export { SecretBox } from './secret-box.service.js';

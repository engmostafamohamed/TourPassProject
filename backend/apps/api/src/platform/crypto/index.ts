/**
 * Cryptography the application does itself: hashing a password today, encrypting a passport
 * number and signing a webhook next (`TP-93`).
 *
 * Not in `@tourpass/shared`: that package is pure TypeScript with no native dependency, and
 * argon2 is a compiled binding. A test of a money rule should not have to load one.
 */
export { hashPassword, spendVerifyTime, verifyPassword } from './password-hash.js';

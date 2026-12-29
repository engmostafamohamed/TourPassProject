import { describe, expect, it } from 'vitest';

import { STAFF_PATH, TOTP_CODE_LENGTH, VERIFY_PATH } from './paths';
import { staffSignInSchema, twoFactorSchema } from './api';

/**
 * `TP-54`. The two places where this portal and the server have to agree on a string.
 *
 * Neither can be checked by the compiler: the two workspaces share no code by design, so a code
 * length and a path are each written on both sides. These tests pin them against the generated
 * contract — which *is* the server — so a change there fails here rather than arriving as a form
 * that refuses a valid code or a dead link in the owner's inbox.
 */
describe('TP-54 the sign-in contract', () => {
  it('asks for exactly as many digits as the server accepts', () => {
    // `maxLength` on the input comes from this number. If the server moved to eight digits, a
    // field that stopped at six would make the form impossible to submit.
    expect(twoFactorSchema.shape.code.safeParse('1'.repeat(TOTP_CODE_LENGTH)).success).toBe(true);
    expect(twoFactorSchema.shape.code.safeParse('1'.repeat(TOTP_CODE_LENGTH - 1)).success).toBe(false);
    expect(twoFactorSchema.shape.code.safeParse('1'.repeat(TOTP_CODE_LENGTH + 1)).success).toBe(false);
  });

  it('refuses letters in the code, so a pasted word does not reach the server', () => {
    expect(twoFactorSchema.shape.code.safeParse('12345a').success).toBe(false);
  });

  it('validates the email the server validates', () => {
    expect(staffSignInSchema.safeParse({ email: 'omar@tourpass.test', password: 'x' }).success).toBe(true);
    expect(staffSignInSchema.safeParse({ email: 'omar', password: 'x' }).success).toBe(false);
  });

  it('keeps the two paths the rest of the product writes down as well', () => {
    // `/staff` is in the lock alert's email, built from `PUBLIC_ADMIN_URL` on the server;
    // `/sign-in/verify` is where the password step navigates. Both are spelled in exactly one
    // place on this side, and this is the test that says what that spelling is.
    expect(STAFF_PATH).toBe('/staff');
    expect(VERIFY_PATH).toBe('/sign-in/verify');
  });
});

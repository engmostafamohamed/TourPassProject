import { generateSecret, generateSync, NobleCryptoPlugin, ScureBase32Plugin, verifySync } from 'otplib';

/**
 * The second factor — `UC-S01` (`TP-54`).
 *
 * A six-digit code from an authenticator app, checked against the staff member's own secret.
 * `otplib` is the library `D29` named for this the day the stack was written; this file is the
 * rule around it — how long a code lives, how much clock drift is forgiven, and the one thing the
 * library cannot answer, which is whether a code has already been spent.
 *
 * ## `epoch` is in **seconds**, and getting that wrong fails silently
 *
 * `otplib` 13 takes and reports Unix **seconds**. Passing `Date.now()` does not throw: the code is
 * generated and verified consistently against a timestamp roughly fifty-six thousand years in the
 * future, so a round-trip inside one process passes and **no authenticator app on earth would ever
 * match it**. That is the test double that lies, which this repository has now been caught by five
 * times — so this file is checked against **RFC 6238's own published vectors** rather than against
 * itself (`totp.spec.ts`), the way `TP-53` checked the Svix signature against the scheme's author
 * instead of against our own implementation.
 */

/**
 * The plugins `otplib` 13 needs told about. It ships no default pair: `NobleCryptoPlugin` is its
 * own audited HMAC and `ScureBase32Plugin` the base32 an authenticator app's key is written in.
 * Built once, because they hold no state.
 */
const crypto = new NobleCryptoPlugin();
const base32 = new ScureBase32Plugin();

/** Six digits, because that is what every authenticator app shows. */
export const TOTP_DIGITS = 6;

/** Thirty seconds, the TOTP default and what the apps count down. */
export const TOTP_PERIOD_SECONDS = 30;

/**
 * How much clock drift is forgiven: one step either way.
 *
 * RFC 6238 §5.2 says to allow at most one, and one is what a phone whose clock is a few seconds
 * out actually needs — far and away the commonest reason a correct code is refused. More than one
 * widens the window a stolen code is usable in for no gain, since the person is looking at a fresh
 * code anyway.
 */
export const TOTP_TOLERANCE_SECONDS = TOTP_PERIOD_SECONDS;

/**
 * Twenty bytes, which is what RFC 4226 §4 requires as a minimum and what every authenticator app
 * expects. It comes out as 32 base32 characters.
 */
export const TOTP_SECRET_BYTES = 20;

/** A new secret for a staff member turning two-step sign-in on. Base32, as an app reads it. */
export const newTotpSecret = (): string => generateSecret({ length: TOTP_SECRET_BYTES, crypto });

/** Whether a string is shaped like a code at all: six digits and nothing else. */
export const isTotpCode = (code: string): boolean =>
  new RegExp(`^\\d{${String(TOTP_DIGITS)}}$`, 'u').test(code);

/**
 * The `otpauth://` address an authenticator app scans, for the QR code `TP-72` will draw.
 *
 * The issuer is in the label as well as the parameter on purpose: an app that ignores the
 * parameter still shows "TourPass (nadia@…)" rather than a bare address, which matters when
 * somebody has six codes on one screen.
 *
 * **Named arguments, because the two it needs are both strings.** Written as
 * `totpUri(email, secret)` it type-checks perfectly when a caller passes them the other way
 * round, and what comes out is a QR code that puts the address in the `secret` parameter: every
 * app that scanned it would store the wrong shared secret and produce codes that never match,
 * with nothing failing until somebody tried to sign in. `TP-54`'s own walk-through script made
 * exactly that mistake; the compiler now makes it impossible.
 */
export function totpUri({
  email,
  secret,
  issuer = 'TourPass',
}: {
  email: string;
  secret: string;
  issuer?: string;
}): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`;
  const query = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });

  return `otpauth://totp/${label}?${query.toString()}`;
}

/**
 * Why a code was not accepted.
 *
 * **A code that has already been spent reads as `wrong`, deliberately.** The library refuses it
 * (see `checkTotp`), and a separate answer would tell whoever typed it that those six digits were
 * the right ones — which is the same disclosure `TP-180`'s "one refusal for every reason" exists
 * to avoid. Somebody who submits twice by accident is stopped by the challenge being single-use,
 * not by this, so the kind answer costs nothing here.
 */
export type TotpProblem = 'malformed' | 'wrong';

/** Accepted, with the step it belongs to so the caller can write it down; or refused, with why. */
export type TotpCheck = { ok: true; step: number } | { ok: false; problem: TotpProblem };

/**
 * Checks one code.
 *
 * `lastStep` is the newest step this staff member has already signed in with, and `afterTimeStep`
 * is the library's own guard for it — *"rejects tokens with timeStep <= afterTimeStep"*. Without
 * it the same six digits, read over a shoulder or left in a screenshot, sign in again for the rest
 * of the thirty seconds. It was nearly reimplemented here before the option was found in
 * `otplib`'s types; the library's version is the one to use.
 *
 * The step that comes back is **the code's own**, not the moment it was checked, derived as
 * `floor(epoch / period) + delta` — both of them declared fields. The library reports a `timeStep`
 * at runtime and **does not declare it**, so reading it would be relying on a property its own
 * types say is not there.
 *
 * **A stored step ahead of the window is refused, not thrown.** `otplib` raises
 * `AfterTimeStepRangeExceededError` for an `afterTimeStep` past the current step plus the
 * tolerance, which a server whose clock has been corrected backwards — an NTP step, a restored
 * snapshot — would produce from a perfectly ordinary row. That must not be a 500 on the sign-in
 * screen: nothing in the window can be accepted anyway, so the honest answer is the same refusal
 * as a wrong code, and the next step forward lets the real codes through again.
 */
export function checkTotp(input: {
  secret: string;
  code: string;
  lastStep: number | null;
  now?: Date;
}): TotpCheck {
  if (!isTotpCode(input.code)) return { ok: false, problem: 'malformed' };

  const epoch = unixSeconds(input.now);
  const nowStep = Math.floor(epoch / TOTP_PERIOD_SECONDS);
  const newestAcceptable = nowStep + Math.floor(TOTP_TOLERANCE_SECONDS / TOTP_PERIOD_SECONDS);
  if (input.lastStep !== null && input.lastStep > newestAcceptable) {
    return { ok: false, problem: 'wrong' };
  }

  const result = verifySync({
    secret: input.secret,
    token: input.code,
    crypto,
    base32,
    strategy: 'totp',
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD_SECONDS,
    epochTolerance: TOTP_TOLERANCE_SECONDS,
    epoch,
    ...(input.lastStep === null ? {} : { afterTimeStep: input.lastStep }),
  });

  if (!result.valid) return { ok: false, problem: 'wrong' };

  return { ok: true, step: nowStep + result.delta };
}

/**
 * The code for a secret at a moment. **Tests and the setup screen only** — nothing in the sign-in
 * path generates a code, because the authenticator app is the only thing that should.
 */
export const totpCodeFor = (secret: string, now?: Date): string =>
  generateSync({
    secret,
    crypto,
    base32,
    strategy: 'totp',
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD_SECONDS,
    epoch: unixSeconds(now),
  });

/** Seconds, not milliseconds. See this file's header: the difference is silent. */
const unixSeconds = (now?: Date): number => Math.floor((now ?? new Date()).getTime() / 1000);

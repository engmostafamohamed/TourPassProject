/**
 * Every error this product can return, by name.
 *
 * A code is part of the API contract: a client may branch on it, a translation file keys off it,
 * and a support reply quotes it. So a code is **never renamed or reused** — add a new one and
 * leave the old one alone, the same way a column is never repurposed.
 *
 * The message that reaches a person is chosen by the client from the code, in their language.
 * The message carried here is for the developer reading a log.
 */
export const ERROR_CODES = {
  // ---- the caller got it wrong -------------------------------------------------
  /** The body, query or path did not match what the endpoint accepts. */
  VALIDATION_FAILED: 422,
  /** No session, or one that has expired or been revoked. */
  UNAUTHENTICATED: 401,
  /** Signed in, but this actor may not do this. */
  FORBIDDEN: 403,
  /** Nothing with that id, or nothing this actor is allowed to know exists. */
  NOT_FOUND: 404,
  /** Too many attempts. The reply carries Retry-After. */
  RATE_LIMITED: 429,

  // ---- the request was fine, the state is not ---------------------------------
  /**
   * The row changed since it was read. The caller sent a version that is no longer current,
   * and must read again rather than overwrite someone else's edit.
   */
  VERSION_CONFLICT: 409,
  /** Someone else took the last seat between the quote and the booking. */
  DEPARTURE_FULL: 409,
  /** The departure is past its cut-off, or inside a blackout. */
  DEPARTURE_CLOSED: 409,
  /** The hold on these seats expired before the payment arrived. */
  HOLD_EXPIRED: 409,
  /** The booking is not in a state where this is allowed — cancelling a cancelled trip. */
  BOOKING_STATE_INVALID: 409,
  /**
   * The payment cannot move the way something just tried to move it — a refund of a payment that
   * never succeeded, or a provider reporting success after it reported failure.
   *
   * Added 2026-12-17 with `TP-370`. A **repeated** event is not this: `providerEventId` is unique
   * and a duplicate is ignored rather than refused (`TP-101`). This is for a sequence that
   * contradicts itself, which is worth a 409 and a look rather than a silent correction.
   */
  PAYMENT_STATE_INVALID: 409,
  /** The code does not exist, has expired, or has been used as often as it may be. */
  VOUCHER_INVALID: 409,
  /** The email or password did not match. Never says which. */
  SIGN_IN_INVALID: 401,
  /** The reset code has expired, been used, or never existed. */
  RESET_CODE_INVALID: 400,
  /** That email already has an account. */
  EMAIL_TAKEN: 409,
  /**
   * That phone number is already on another account.
   *
   * Added 2026-12-15 with `TP-48`. `Customer.phone` is unique and `D38` asks for the number at
   * the same step as the password, so this is a path a real person reaches — and without a code
   * of its own it was a 500, or worse, an `EMAIL_TAKEN` that sends them to sign in with an
   * address that has no account.
   */
  PHONE_TAKEN: 409,

  // ---- not the caller's fault -------------------------------------------------
  /** A payment provider, email provider or other outside service failed or timed out. */
  UPSTREAM_FAILED: 502,
  /** Anything unplanned. The detail is logged, never returned. */
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;

/** The HTTP status a code answers with. One place, so two endpoints cannot disagree. */
export const statusFor = (code: ErrorCode): number => ERROR_CODES[code];

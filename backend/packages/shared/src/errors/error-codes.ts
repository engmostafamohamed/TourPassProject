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
  /**
   * The stored quote this booking was made against has passed its expiry (`D31 §1`, `TP-369`).
   *
   * Added 2026-12-21. The visitor is re-quoted rather than charged a figure that may have moved;
   * the reply carries the fresh one. Not `NOT_FOUND`, because the row is usually still there —
   * an expired quote is kept until the sweep, so support can read what was shown.
   */
  QUOTE_EXPIRED: 409,
  /**
   * The price moved between the quote the visitor read and the moment they booked.
   *
   * Added 2026-12-21 with `TP-369`. `D31 §1` is explicit that the difference is **returned to the
   * customer to accept, never charged silently**, so this is a refusal carrying the old total, the
   * new one and the id of a fresh quote to book against. There is deliberately no "charge me
   * whatever it is now" flag: that would be the silent charge with an extra step.
   */
  QUOTE_CHANGED: 409,
  /** The code does not exist, has expired, or has been used as often as it may be. */
  VOUCHER_INVALID: 409,
  /**
   * Nobody needs to wait for this date: there is room for this party right now (`UC-B07`).
   *
   * Added 2026-12-23 with `TP-47`. The happy refusal, and it needs a code of its own because
   * every other 409 here is bad news a client translates as such: a page told `DEPARTURE_FULL`
   * would say the opposite of what happened. It is reached when seats freed up between the page
   * reading the date and the visitor submitting the form, so the right answer is "book it".
   */
  WAITLIST_NOT_NEEDED: 409,
  /**
   * The waitlist offer in that link was real and its day has passed (`UC-J03`).
   *
   * Added 2026-12-27 with `TP-78`. Distinct from the `NOT_FOUND` a token nobody ever had earns,
   * and deliberately so: those seats *were* held for this party and are not any more, so the
   * page can say that and offer the waitlist again. Answering `NOT_FOUND` would tell somebody
   * holding a genuine email that the offer was never real.
   */
  OFFER_EXPIRED: 409,
  /** The email or password did not match. Never says which. */
  SIGN_IN_INVALID: 401,
  /**
   * The reset code did not match, or matched and can no longer be spent.
   *
   * **Was 400 until 2026-12-24, and `TP-425` is the first thing to throw it.** A malformed
   * request is a 400; this request is well formed — zod has already accepted the address, the six
   * digits and the new password — and what is wrong is the credential, which is a 401 and the
   * same status as `SIGN_IN_INVALID` beside it. Corrected rather than worked around, because
   * nothing had ever answered with it.
   *
   * It is **bare** for a wrong code and carries `details.fields` only when the code was right and
   * is expired, used or guessed at too often: a stranger must not be able to learn that an
   * address asked for a reset (`UC-B16`).
   */
  RESET_CODE_INVALID: 401,
  /**
   * The second factor did not match — `UC-S01` (`TP-54`).
   *
   * **Bare**, like `SIGN_IN_INVALID` beside it: a wrong code, a malformed one and one that has
   * already been spent inside its own thirty seconds all answer this, because telling somebody
   * which it was tells them the six digits they typed were the right ones.
   *
   * Distinct from `SIGN_IN_INVALID` so the screen knows where to send them: this one means the
   * code field, and the password they gave a moment ago is still good.
   */
  TWO_FACTOR_INVALID: 401,
  /**
   * The sign-in has to be started again from the password — `UC-S01` (`TP-54`).
   *
   * The challenge between the two steps has run out of time, been spent, or had its five wrong
   * codes. Separate from `TWO_FACTOR_INVALID` because the answer is different: there is no point
   * typing another code, and a screen that kept asking for one would be a dead end.
   *
   * It discloses nothing a holder does not already have. Anybody with a challenge token has
   * already given the right password, so "this one is finished" tells them only about the step
   * they are in.
   */
  TWO_FACTOR_EXPIRED: 409,
  /**
   * The invitation cannot be used — `UC-S20` (`TP-72`).
   *
   * One code for every reason: a token that names nothing, one whose week is up, one already
   * accepted, and an account that has since been disabled. Unlike `D54`'s reset code — where
   * typing the right six digits proves the person can read the mailbox, so the reason is owed —
   * an invite is a single string, and whoever holds a finished one learns only that it is
   * finished. A reason here would say whether invites exist at an address.
   *
   * 404 rather than 401: there is nothing to authenticate against, and a 401 invites a browser
   * to ask for credentials for a page that has none.
   */
  INVITE_INVALID: 404,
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
  /**
   * That web address already belongs to another programme.
   *
   * Added 2026-12-29 with `TP-55`. A slug is in every public URL, the sitemap and every link
   * anybody has shared, so a taken one is **not** silently suffixed: `nile-cruise-2` is an
   * address nobody chose, and the editor would find out their programme was published under it
   * from a visitor. 409 rather than `VALIDATION_FAILED`, because the request is well formed and
   * it is the state that refuses it — the distinction this section's own heading draws.
   */
  SLUG_TAKEN: 409,
  /**
   * The programme is not in a state where this is allowed — saving over an archived one.
   *
   * Added 2026-12-29 with `TP-55`, beside `BOOKING_STATE_INVALID` and `PAYMENT_STATE_INVALID`
   * and for the same reason: the noun matters, because a client branching on a code should not
   * have to read the message to learn what was refused.
   */
  PROGRAMME_STATE_INVALID: 409,
  /**
   * The programme is not finished, so it may not go on the website yet.
   *
   * Added 2026-12-31 with `TP-59`, and **not** folded into `VALIDATION_FAILED`: nothing about the
   * request is wrong and sending a different one will not help — what is missing is a photograph,
   * or the Arabic, or a price. Nor into `PROGRAMME_STATE_INVALID`, although both are 409: a client
   * answers this one by drawing the checklist and sending the person to the tab that fixes it,
   * and that one by saying an archived programme cannot be edited. A code a page branches on is
   * worth more than a message it has to read.
   *
   * The missing items travel as `details.checklist`, each with the tab that fixes it.
   */
  PROGRAMME_NOT_READY: 409,

  // ---- not the caller's fault -------------------------------------------------
  /** A payment provider, email provider or other outside service failed or timed out. */
  UPSTREAM_FAILED: 502,
  /**
   * There is nowhere to put a file: no bucket is configured.
   *
   * Added 2026-12-29 with `TP-56`, the first code to accept one. **Not `VALIDATION_FAILED`** —
   * nothing about the request is wrong and choosing a different photograph will not help — and
   * not `INTERNAL`, because this is a known, named state of the environment rather than something
   * unplanned. 503, because it is a thing that can start working without the caller doing
   * anything. Reading a photograph stays inert when the bucket is missing (`/health` says
   * `skipped`, a card renders its tint); **writing one has to say so**, because a save that
   * stored nothing and reported success is a programme published with a missing picture.
   */
  STORAGE_UNAVAILABLE: 503,
  /** Anything unplanned. The detail is logged, never returned. */
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;

/** The HTTP status a code answers with. One place, so two endpoints cannot disagree. */
export const statusFor = (code: ErrorCode): number => ERROR_CODES[code];

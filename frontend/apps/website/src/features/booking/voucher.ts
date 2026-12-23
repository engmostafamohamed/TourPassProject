/**
 * What to say about a voucher code.
 *
 * The API answers a reason, never a sentence: `not_found`, `inactive`, `expired`, `used_up`,
 * `wrong_programme` or `scope_not_supported` (`UC-B06`). This turns each one into the key of a
 * message, so the words come from whichever language the page is in and the server stays free of
 * copy it cannot translate.
 *
 * **The prototype has one message for all six** — `promoBad: 'That code is not valid.'` — and the
 * acceptance criterion asks for an error that explains *why*. A code that expired last month and a
 * code that belongs to another trip are two different things to do next, and telling somebody
 * "not valid" about a code they are holding and can read the date on is the complaint that follows.
 */
export const VOUCHER_MESSAGE_KEYS = {
  not_found: 'voucherNotFound',
  inactive: 'voucherInactive',
  expired: 'voucherExpired',
  used_up: 'voucherUsedUp',
  wrong_programme: 'voucherWrongProgramme',
  // Not a sentence about scopes: a visitor cannot act on "this version does not evaluate that
  // scope", so they are told the code cannot be used here and nothing more (`D52`).
  scope_not_supported: 'voucherNotForThis',
} as const;

/**
 * The message key for a refusal, or `voucherNotFound` for a reason this build does not know.
 *
 * The fallback is deliberate and is not `default:` hiding a bug: the reasons travel over HTTP from
 * a server that is deployed separately, so a newer API can answer a reason this bundle has never
 * heard of. Printing the raw word, or nothing at all, is worse than the one message that is true
 * of every refusal — the code did not work.
 */
export function voucherMessageKey(refusal: string): string {
  return VOUCHER_MESSAGE_KEYS[refusal as keyof typeof VOUCHER_MESSAGE_KEYS] ?? 'voucherNotFound';
}

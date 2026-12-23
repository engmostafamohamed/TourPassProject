/**
 * The one spelling of a voucher code.
 *
 * Codes are **stored uppercase and matched uppercase**, which is what the prototype does with
 * everything a visitor types: `String(o.voucher || '').trim().toUpperCase()`. Normalising on the
 * way in rather than matching case-insensitively keeps the unique index doing the work and, more
 * importantly, keeps `tp-x` and `TP-X` from both existing -- a unique index in PostgreSQL is
 * case-sensitive, so two codes that a visitor cannot tell apart would be two different vouchers.
 *
 * Whatever creates a voucher has to call this too (`create-voucher.command.ts`, `TP-11`).
 */
export function normaliseVoucherCode(code: string): string {
  return code.trim().toUpperCase();
}

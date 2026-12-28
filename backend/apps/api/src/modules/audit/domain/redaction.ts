/**
 * What never reaches the audit log, however it is handed over.
 *
 * `audit_log.before` and `audit_log.after` are `jsonb` columns that will be handed whole request
 * bodies and whole database rows, and the log is the one table in the product designed to be
 * read by people and kept for years. **A log that holds a secret has already leaked it** to
 * everyone with database access, to every backup, and to whoever reads the screen `UC-S23`
 * builds — so the masking happens on the way **in** and never on the way out (Law 151 of 2020).
 *
 * Masking on read would be the mistake that looks like the same thing: the value would be in the
 * column, in `pg_dump`, in the WAL and in every backup, and one query that forgot to go through
 * the masking function would publish it.
 */

/**
 * The replacement. A fixed string rather than deleting the key, because *"this field was here
 * and is not being shown"* is itself worth knowing — a key that simply vanished reads as a field
 * nobody sent.
 */
export const REDACTED = '[redacted]';

/**
 * Key names whose value never reaches the column — matched as **substrings** of the key, with
 * case, `_` and `-` ignored.
 *
 * Substrings, and deliberately over-inclusive: these are open families, not fixed field names.
 * `token` catches `tokenHash`, `providerToken`, `offerToken` and `refreshToken`, and it will
 * catch `tokenCount` too. Over-masking an audit row costs a reader one lookup; under-masking it
 * puts a credential in a table built to be kept. The trade only goes one way.
 *
 * Each entry names something this product actually holds:
 *
 * | Entry | What it keeps out |
 * |---|---|
 * | `password` | `passwordHash` on `customers` and `staff` — argon2, and still not a thing to log |
 * | `token` | session tokens, `login_tokens.tokenHash`, waitlist offer tokens, Paymob's card token |
 * | `secret` | a TOTP secret (`UC-S01`), any provider key that reaches a request body by mistake |
 * | `otp` | the six digits of `D54`, which are a credential for fifteen minutes |
 * | `passport` | `booking_travellers.documentId`, encrypted in the column and plain in a body |
 * | `iban`, `swift`, `accountnumber` | agent payout details (`D21` is still open) |
 * | `card`, `cvv`, `cvc` | a card number must never reach this product at all; if one does, it stops here |
 * | `signature`, `hmac` | Paymob's callback signature, which is a credential for that callback |
 * | `authorization`, `cookie` | whole headers, if a caller ever hands one over |
 * | `encrypted` | `customer_documents.numberEncrypted` and `staff.totpSecretEncrypted` — the column name is the only clue that the value is one |
 *
 * **`code` is deliberately not here**, although `D54`'s six digits arrive in a field of that
 * name. In this product `code` is far more often a currency, a voucher, an error or a programme
 * type, and masking all four would leave a log nobody can read. What keeps the reset code out is
 * that the interceptor never records an `auth` route at all (`AUDIT_SKIPPED_SEGMENTS`), and a
 * caller passing one by hand is passing a credential it chose to pass.
 */
export const REDACTED_KEY_PARTS: readonly string[] = [
  'password',
  'token',
  'secret',
  'otp',
  'passport',
  'iban',
  'swift',
  'accountnumber',
  'card',
  'cvv',
  'cvc',
  'signature',
  'hmac',
  'authorization',
  'cookie',
  'encrypted',
];

/**
 * How deep the walk goes before it stops.
 *
 * A request body is nested two or three levels at the most; past that it is either a mistake or
 * something large enough that nobody will read it in a log. A depth limit is also what makes a
 * cycle impossible to hit — `JSON.stringify` would throw on one, inside a transaction, while
 * writing a row about something that has already happened.
 */
export const MAX_DEPTH = 6;

/** Past this many entries, an array is cut short and says so. A log is not a backup. */
export const MAX_ARRAY = 50;

const normalise = (key: string): string => key.toLowerCase().replaceAll(/[_\-\s]/gu, '');

/** True when this key's value must not be written down. */
export function isSecretKey(key: string): boolean {
  const flat = normalise(key);

  return REDACTED_KEY_PARTS.some((part) => flat.includes(part));
}

/**
 * Anything a `jsonb` column will take. Narrower than `unknown` on purpose: the command hands the
 * result straight to Prisma, whose `Json?` input accepts no `undefined`, no function and no
 * `bigint` — so `redact` returning `unknown` made the call site cast, and a cast is where a
 * value Prisma will refuse gets through the compiler and fails at run time instead.
 */
export type JsonValue = null | string | number | boolean | JsonValue[] | { [key: string]: JsonValue };

/**
 * The value as it may be stored: every secret key replaced, every depth past `MAX_DEPTH` cut.
 *
 * `undefined` comes back as `null`, because a `jsonb` column has no `undefined` and
 * `JSON.stringify` would drop the key entirely — which would read as a field nobody sent.
 */
export function redact(value: unknown, depth = 0): JsonValue {
  if (value === null || value === undefined) return null;

  if (Array.isArray(value)) {
    if (depth >= MAX_DEPTH) return '[too deep]';

    const kept = value.slice(0, MAX_ARRAY).map((item) => redact(item, depth + 1));

    return value.length > MAX_ARRAY ? [...kept, `[${String(value.length - MAX_ARRAY)} more]`] : kept;
  }

  if (value instanceof Date) return value.toISOString();

  if (typeof value === 'object') {
    if (depth >= MAX_DEPTH) return '[too deep]';

    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, nested]) => [
        key,
        isSecretKey(key) ? REDACTED : redact(nested, depth + 1),
      ]),
    );
  }

  // A bigint has no JSON form and would throw inside the transaction that is writing the row.
  if (typeof value === 'bigint') return value.toString();

  // `jsonb` has no NaN and no Infinity: PostgreSQL refuses both outright, so a computed figure
  // that came out wrong would take down the row about the change rather than recording it.
  if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);

  if (typeof value === 'string' || typeof value === 'boolean') return value;

  // Nothing else is data. `JSON.stringify` drops a function and a symbol silently, which would
  // read as a field nobody sent — the same reason `undefined` becomes `null` above.
  return '[not data]';
}

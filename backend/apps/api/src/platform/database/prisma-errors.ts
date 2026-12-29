/**
 * What a failed write from PostgreSQL means, read in one place.
 *
 * ## Why this file exists
 *
 * Eight files had written the same `P2002` check — `join-waitlist`, `create-booking`,
 * `send-balance-reminders`, `create-programme`, `update-programme`, `create-account`,
 * `apply-payment-event` and `idempotency.service` — each under a different name and two of them
 * also reading the index. The insert **is** the check all over this product (a waitlist entry, a
 * booking reference, a payment event, a reminder, a slug, an idempotency key), so the number of
 * readers only grows; `set-departure` and `add-departure` would have been the ninth and tenth.
 * Two copies of one rule is one copy and one bug, which this repository has now recorded eleven
 * times.
 *
 * Each caller keeps its own named wrapper — `isAlreadyReminded`, `isDuplicateEvent`,
 * `isRefCollision` — because a `catch` reads better when it says what the collision *meant*
 * there. What they no longer each carry is the shape.
 *
 * ## The shape, and the defect that taught it
 *
 * **Prisma 7 does not fill in `meta.target`.** It talks to PostgreSQL through a driver adapter
 * (`@prisma/adapter-pg`, which it refuses to run without), and the adapter reports the database's
 * own constraint name instead:
 *
 *     meta.driverAdapterError.cause.constraint.index === 'customers_email_key'
 *
 * `create-account.command.ts` first read `meta.target`, the shape the old query engine used. It
 * type-checked, it passed eight unit tests written against a hand-made error of that shape, and a
 * duplicate email answered **500** on the running API. A test double is only worth having if it is
 * wrong in the same places the real thing is.
 *
 * `code` is checked and the class never is: `PrismaClientKnownRequestError` is not exported from
 * the generated client in a way a `platform` file can depend on, and the code is stable across
 * every driver.
 */

/** A unique-index violation, whatever index and whatever driver. */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

/**
 * The name of the index a unique violation failed on, or undefined — which is **not** the same as
 * "some other index": the adapter does not always carry one, so a caller that must tell two
 * constraints apart has to decide what an unreadable name means for it.
 */
export function uniqueIndexOf(error: unknown): string | undefined {
  if (!isUniqueViolation(error)) return undefined;

  const index = (
    error as { meta?: { driverAdapterError?: { cause?: { constraint?: { index?: unknown } } } } }
  ).meta?.driverAdapterError?.cause?.constraint?.index;

  return typeof index === 'string' ? index : undefined;
}

/**
 * Whether the violated index names a column — for a table with more than one unique constraint,
 * where answering the wrong one sends somebody to the wrong screen.
 *
 * An unreadable index answers **false**, so a caller gets the unexpected-constraint branch rather
 * than a confident wrong answer. `create-booking` deliberately reads it the other way round, and
 * says so where it does.
 */
export function violatedIndexMentions(error: unknown, column: string): boolean {
  return uniqueIndexOf(error)?.includes(column) ?? false;
}

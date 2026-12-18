import type { Prisma } from '../../generated/prisma/client.js';

/**
 * The client inside a `$transaction` callback.
 *
 * Prisma's own `Prisma.TransactionClient`, re-exported under a name that says where it comes
 * from, so a command can ask for a transaction in its signature instead of taking the whole
 * client and hoping. Hand-writing the `Omit<...>` was the first attempt and it was wrong: the
 * real type drops `$on` and `$use` as well as the three obvious ones, and the error only
 * surfaced when a spec passed a real transaction to a parameter typed by the guess.
 *
 * `$queryRaw` and `$executeRaw` are on it, which is what matters here: `SELECT … FOR UPDATE` has
 * no Prisma equivalent, and the seat lock is the reason this type exists (`TP-99`).
 */
export type PrismaTransaction = Prisma.TransactionClient;

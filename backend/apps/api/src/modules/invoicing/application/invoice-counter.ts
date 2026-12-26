import type { PrismaTransaction } from '../../../platform/database/index.js';

/** The counter row, as PostgreSQL hands it back. */
interface CounterRow {
  last_number: number;
}

/**
 * Takes the next number in a series, and holds the row until the caller's transaction ends.
 *
 * One statement, because the first document of a year has no row to lock yet: an insert that
 * falls back to an update locks whichever of the two it ends up doing, and `RETURNING` reads the
 * new value under that same lock. A `SELECT … FOR UPDATE` first would have nothing to lock in
 * January and two transactions would both insert.
 *
 * A rolled-back document un-numbers itself, because the increment rolls back with it — which is
 * the property that makes this a sequence with no holes, and the reason it is not a PostgreSQL
 * `SEQUENCE` (those deliberately keep their value on rollback, and a sales invoice sequence with
 * gaps is the thing an auditor asks about).
 *
 * **Shared by both commands rather than written twice.** `IssueInvoiceCommand` had this as a
 * private method and `IssueCreditNoteCommand` needs exactly it with `TPC` instead of `TPI`. Two
 * copies of one rule is one copy and one bug, which this repository has paid for six times —
 * and of all the rules here this is the worst one to have two of, because the second copy would
 * be a second opinion about how a legal sequence is allocated.
 */
export async function takeNextSequence(tx: PrismaTransaction, series: string, year: number): Promise<number> {
  const [row] = await tx.$queryRaw<CounterRow[]>`
    INSERT INTO invoice_counters (series, year, last_number, updated_at)
         VALUES (${series}, ${year}, 1, now())
    ON CONFLICT (series, year)
      DO UPDATE SET last_number = invoice_counters.last_number + 1,
                    updated_at = now()
      RETURNING last_number
  `;

  if (!row) throw new Error(`The invoice counter for ${series}-${String(year)} returned no row.`);

  return row.last_number;
}

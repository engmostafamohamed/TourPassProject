/**
 * Whether what the provider says agrees with what we wrote down — `UC-J05` (`TP-80`).
 *
 * ## The defect this exists for
 *
 * `ApplyPaymentEventCommand` credited `payment.amountMinor` — **our** figure — and never once
 * looked at `event.amount`, so a provider that took a different amount was recorded as having
 * taken ours, silently, in both the webhook path and the inquiry path. Nothing anywhere compared
 * the two. That is the difference criterion 2's flag is for, and until this file there was
 * nothing to flag it with.
 *
 * ## Two kinds of difference, and they are not the same question
 *
 * A **different amount in the same currency** is a figure to correct: the money that moved is
 * the provider's figure, so that is what `paid_minor` records, and the gap is written down for
 * Finance to chase.
 *
 * A **different currency** is not a discrepancy at all — it is a different payment. Converting
 * it would be this file inventing a rate (`D26` enables one currency and says a rate is a
 * settings decision, not arithmetic in a command), and crediting the number as if the currency
 * matched would put EGP into a USD total. So nothing is credited, and the row is flagged. It
 * cannot happen while only USD is enabled; it is written now because the day a second currency
 * is switched on is the day somebody would otherwise discover this by reading a wrong total.
 *
 * ## And a third, found by running it rather than by reasoning
 *
 * **A succeeded payment cannot have taken nothing.** Both adapters fall back to nought when they
 * cannot read an amount — `paymob.gateway.ts` parses `Number(transaction['amount_cents'] ?? 0)`,
 * and `FakeGateway` answers nought for a reference whose intent was created in another process —
 * so a figure of nought against a success is a **parse failure, not a refund**. Crediting it
 * would leave a customer who has paid still owing the money, which is the one direction that
 * costs them something: `send-balance-reminders` would chase them, and `expire-holds` would
 * eventually take the seats of a booking that is paid for. So the row's own figure is credited
 * and the difference is flagged, which is the opposite of what a two-way comparison does.
 */

/** Money as both sides state it: minor units plus ISO 4217. */
export interface Figure {
  amountMinor: number;
  currency: string;
}

/** What disagrees, in the shape the audit row and the log line both read. */
export type Mismatch =
  | {
      kind: 'amount';
      currency: string;
      oursMinor: number;
      theirsMinor: number;
      /** Positive when the provider took **more** than we asked for. */
      differenceMinor: number;
    }
  | { kind: 'currency'; ours: string; theirs: string }
  | {
      /** The provider reported a success and no usable figure with it. */
      kind: 'unreadable';
      currency: string;
      oursMinor: number;
    };

/** ISO 4217 is upper case, but a provider's JSON is not always (`paymob.gateway.ts` lowercases). */
const code = (currency: string): string => currency.trim().toUpperCase();

/**
 * The difference, or `null` when the two agree.
 *
 * Only ever asked of a **succeeded** event (`ApplyPaymentEventCommand` guards the call), which is
 * what makes a non-positive figure meaningful: a declined card reports nothing taken and is not a
 * discrepancy, while a success that reports nothing taken is an answer we could not read.
 */
export function paymentMismatch(ours: Figure, theirs: Figure): Mismatch | null {
  // Checked first: comparing a currency, or subtracting, against a figure that is not a figure
  // produces a difference that reads as fact and is noise.
  if (theirs.amountMinor <= 0) {
    return { kind: 'unreadable', currency: code(ours.currency), oursMinor: ours.amountMinor };
  }

  if (code(ours.currency) !== code(theirs.currency)) {
    return { kind: 'currency', ours: code(ours.currency), theirs: code(theirs.currency) };
  }

  if (ours.amountMinor === theirs.amountMinor) return null;

  return {
    kind: 'amount',
    currency: code(ours.currency),
    oursMinor: ours.amountMinor,
    theirsMinor: theirs.amountMinor,
    differenceMinor: theirs.amountMinor - ours.amountMinor,
  };
}

/**
 * What to add to the booking's running total.
 *
 * **The provider's figure, because `paid_minor` means money received** — not money asked for. A
 * booking credited with what we invoiced rather than what was paid is a booking whose balance is
 * wrong in the one column an accountant reads, and the mistake compounds with every reminder
 * `send-balance-reminders` then sends or fails to send.
 *
 * **Nought when the currency disagrees**, for the reason in this file's own header: the number is
 * not in the money the total is kept in, and there is no rate here to turn it into one. The
 * payment is still marked `succeeded` — something did happen at the provider — and the audit row
 * is what says the total was deliberately left alone.
 *
 * **Our own figure when theirs cannot be read**, which is the one case where believing the
 * provider is worse than believing the row. See this file's header: nought against a success is a
 * parse failure, and crediting it leaves somebody who has paid still owing the money.
 */
export function creditableMinor(ours: Figure, theirs: Figure): number {
  if (theirs.amountMinor <= 0) return ours.amountMinor;

  return code(ours.currency) === code(theirs.currency) ? theirs.amountMinor : 0;
}

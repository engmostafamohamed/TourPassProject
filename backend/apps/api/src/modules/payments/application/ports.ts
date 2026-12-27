/**
 * The only thing the rest of the product ever says to a payment provider.
 *
 * `D1` chose Paymob; `D28` says no module may import a gateway directly, and names why: no
 * merchant account can exist until `D27` completes, and no booking story can be called done
 * without a payment step. A port lets the whole of `TP-6` be built, tested and demonstrated
 * before the company exists.
 *
 * Deliberately small. It carries no Paymob vocabulary — no intention, no integration id, no
 * client secret — because the day a second provider is needed, or Paymob renames something,
 * the change has to stop at the adapter.
 */

/** Money is minor units plus a currency, everywhere (`CLAUDE.md`). */
export interface Money {
  amountMinor: number;
  /** ISO 4217, upper case. USD only at launch (`D26`). */
  currency: string;
}

/** Who is paying, for the provider's own records and its fraud checks. */
export interface Payer {
  firstName: string;
  lastName: string;
  email: string;
  /** E.164. Paymob refuses an intention without one. */
  phone: string;
}

export interface PaymentIntentRequest {
  /**
   * Our reference for this attempt, unique and ours to choose.
   *
   * It comes back on the provider's callback, which is how a webhook is matched to a payment
   * without trusting anything the provider made up.
   */
  reference: string;
  amount: Money;
  payer: Payer;
  /** One line per thing being paid for. Shown on the provider's own checkout page. */
  lines: { name: string; amountMinor: number; quantity: number }[];
  /** Where the provider POSTs the result. Server to server, and the only thing we believe. */
  notificationUrl: string;
  /** Where the visitor's browser lands afterwards. Not to be trusted for anything. */
  returnUrl: string;
}

export interface PaymentIntent {
  /** The provider's id for this attempt, stored on `Payment.providerRef`. */
  providerRef: string;
  /** Where to send the visitor to pay. */
  checkoutUrl: string;
  /** When the provider stops accepting it, if it says. */
  expiresAt: Date | null;
}

/** What a provider's callback turns out to mean, once its signature has been checked. */
export interface GatewayEvent {
  /** The provider's own id for the event, so a repeat can be ignored (`TP-101`). */
  providerEventId: string;
  /** Our `reference` from the request, as the provider sent it back. */
  reference: string;
  providerRef: string;
  outcome: 'succeeded' | 'failed';
  amount: Money;
  /** The provider's words for a failure, for the admin to read. Never shown to a traveller. */
  failureReason: string | null;
}

/** Giving money back. `UC-B13` is the first thing that asks for it (`TP-52`). */
export interface RefundRequest {
  /** Our reference for this refund, unique and ours, stored on the refund's own `Payment` row. */
  reference: string;
  /**
   * The provider's id for the payment being given back.
   *
   * A provider refunds **a transaction**, not an order, so this is the one field a refund cannot
   * do without — and it is why a booking's refund is allocated across the payments that made it
   * up rather than asked for as one lump (`D59`).
   */
  providerRef: string;
  /** How much of that transaction to give back. Never more than it was. */
  amount: Money;
}

/** What the provider says about one of our references when it is **asked**, not when it tells. */
export interface GatewayPaymentRecord {
  /**
   * The same shape a callback turns into, so one code path records both.
   *
   * `providerEventId` must be **the provider's own id for the transaction** — the same id its
   * callback would carry. That is what makes the two paths cancel each other out: whichever
   * arrives second collides on `payment_events.provider_event_id` and is ignored, so a webhook
   * that turns up after an inquiry has already settled the payment is a repeat rather than a
   * contradiction.
   */
  event: GatewayEvent;
  /** Exactly what the provider answered, kept as the evidence for a confirmation nobody saw. */
  raw: unknown;
}

/**
 * The port.
 *
 * `verifyAndParse` takes the raw request rather than a parsed body on purpose: a signature is
 * over bytes, and anything that re-serialises JSON before checking it has already changed what
 * was signed.
 */
export interface PaymentGateway {
  /** What the provider calls itself, written onto `Payment.provider`. */
  readonly name: string;

  createIntent(request: PaymentIntentRequest): Promise<PaymentIntent>;

  /**
   * Reads a callback, or refuses it.
   *
   * **Fails closed.** An unverifiable callback throws rather than returning null, because a
   * caller that forgets to check a null marks a booking paid for free.
   */
  verifyAndParse(callback: { rawBody: string; query: Record<string, string> }): GatewayEvent;

  /**
   * Asks the provider what became of one of our references.
   *
   * For the case a webhook never arrived (`UC-J01`, `TP-76`) and for reconciliation
   * (`UC-J05`). A callback is the provider telling us; this is us asking, and the answer has to
   * be trusted less: it is read over a connection we opened, so there is no signature on it.
   *
   * **Three answers, and the third is the one that matters.** A record, meaning the provider has
   * one; `null`, meaning it has none and nothing was ever paid against this reference; or a
   * throw, meaning *we could not find out*. A caller must not fold the third into the second —
   * cancelling a booking because the provider was briefly unreachable is how a paid traveller
   * loses their seat.
   */
  findPayment(reference: string): Promise<GatewayPaymentRecord | null>;

  /**
   * Gives money back against a payment the provider already took (`UC-B13`, `TP-52`).
   *
   * **It answers with the outcome rather than waiting for a callback**, and that is the one
   * design decision in this method (`D59`). A provider's refund callback is fired against the
   * *original* transaction, so it carries the reference of the payment being given back and not
   * one of ours — which would send `HandleWebhookCommand` to the original payment row and ask it
   * to move from `succeeded` to `succeeded`, a refusal by name, and then be retried for ever. So
   * a refund is settled the way an inquiry is: we asked, we were answered, and the event row
   * records `signature_valid = false` because there was no signature to check. If a callback does
   * turn up afterwards carrying the refund's own transaction id, `payment_events.provider_event_id`
   * recognises it as the same event and nothing happens twice.
   *
   * **Two answers, not three.** A record, meaning the provider acted on it — `outcome` says
   * whether it succeeded — or a throw, meaning we could not find out. There is no `null`: unlike
   * `findPayment`, which asks about something that may never have existed, this asks the provider
   * to do something, and "no answer" is never "nothing was refunded".
   */
  refund(request: RefundRequest): Promise<GatewayPaymentRecord>;
}

/** The injection token. Nest has no interfaces at run time, so the port needs a name. */
export const PAYMENT_GATEWAY = Symbol('PaymentGateway');

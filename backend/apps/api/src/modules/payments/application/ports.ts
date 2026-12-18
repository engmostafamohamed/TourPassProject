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
}

/** The injection token. Nest has no interfaces at run time, so the port needs a name. */
export const PAYMENT_GATEWAY = Symbol('PaymentGateway');

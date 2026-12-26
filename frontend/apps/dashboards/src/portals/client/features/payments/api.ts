import { paymentsControllerPayBalance } from '@tourpass/api-client/client';

/**
 * Starts a payment for everything still owed on a trip and answers where to pay.
 *
 * **It sends nothing but the reference.** There is no body on this route at all — not an amount,
 * not a currency, not a choice (`D7`, `D58`) — so there is no figure here for the browser to get
 * wrong, and none for anybody to tamper with.
 *
 * It returns the address rather than going there, so the one line that actually navigates sits
 * in the component where a reader expects a side effect, and this stays a function a test can
 * call. Failures are left to throw: the button turns one into a sentence, and a session that ran
 * out is a 401 the router already knows how to answer.
 */
export async function startBalancePayment(bookingRef: string): Promise<string> {
  const started = await paymentsControllerPayBalance(bookingRef);

  return started.checkoutUrl;
}

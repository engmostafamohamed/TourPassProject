import type { Browser } from './test-app.js';

/**
 * Agreeing a price, the way a visitor's browser does (`TP-369`).
 *
 * `POST /bookings` requires the id of a stored quote, so **every test that books has to agree a
 * price first** — four files did it by hand the day this landed and the fifth would have copied
 * one of them. The step is here instead: a booking body goes in, the same body with a `quoteId`
 * comes out, and a test reads as what it is about rather than as two requests.
 *
 * It takes the booking body on purpose rather than a separate quote body. The two must describe
 * the same trip or `AgreedQuoteQuery` refuses them — that check is the whole reason the price
 * comparison means anything — so deriving one from the other is the only way a test cannot
 * accidentally quote something other than what it books.
 */

const QUOTES = '/api/v1/website/quotes';

/** The fields a quote is a price for. Everything else on a booking is about who is travelling. */
const PRICED_FIELDS = [
  'programme',
  'date',
  'adults',
  'children',
  'infants',
  'singleRooms',
  'addons',
  // The code is part of what was priced (`UC-B06`): a quote taken without it and a booking made
  // with it are two different asks, and `AgreedQuoteQuery` refuses the pair by name. Leaving it
  // out here would make every voucher test fail with `details.fields[0].path: 'voucher'` and look
  // like a defect in the endpoint.
  'voucher',
] as const;

interface StoredQuote {
  quoteId: string;
  expiresAt: string;
  quote: { totalMinor: number; currency: string };
}

/** The price this booking would be agreed at, stored, with the id to book against. */
export async function agreeQuote(browser: Browser, booking: Record<string, unknown>): Promise<StoredQuote> {
  const payload: Record<string, unknown> = {};
  for (const field of PRICED_FIELDS) {
    if (field in booking) payload[field] = booking[field];
  }

  const reply = await browser.call<StoredQuote>(QUOTES, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (reply.status !== 201) {
    throw new Error(`Could not agree a quote: ${String(reply.status)} ${JSON.stringify(reply.body)}`);
  }

  return reply.body;
}

/**
 * A booking body with a freshly agreed `quoteId` on it.
 *
 * A body that already carries one is left alone, so a test can hand over an expired quote, one
 * for another trip, or an id that was never issued — which is what the refusals are about.
 */
export async function withQuote(
  browser: Browser,
  booking: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if ('quoteId' in booking) return booking;

  const agreed = await agreeQuote(browser, booking);

  return { ...booking, quoteId: agreed.quoteId };
}

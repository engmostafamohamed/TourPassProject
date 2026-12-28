/**
 * Where a visitor books a programme, for the links this product mails them.
 *
 * One function rather than a template string at each call site, for the reason `trip-link.ts`
 * gives about `/trips/`: there are two of them. `TP-78` wrote the first inline for the waitlist
 * offer, and `TP-459` needs the same address for the email that says a hold has lapsed. **Two
 * copies of one rule is one copy and one bug**, which this repository has now recorded seven
 * times, and a dead link in somebody's inbox is the version of it nobody can fix afterwards.
 *
 * **It lives in `catalog` because the address is a programme's.** `booking` and `availability`
 * both import this module and neither imports the other, so this is the only place both can
 * reach — and the thing the path is built from is the programme's own `slug`, which `catalog`
 * owns.
 *
 * **The base address is never written down here.** It comes from `PUBLIC_WEBSITE_URL`: the
 * website, because that is where booking happens, and never `PUBLIC_APP_URL`, which is the
 * signed-in dashboard that a waitlist entry or a lapsed hold often has no account for. An email
 * outlives the deploy that sent it, so a hard-coded host is a dead link for ever.
 *
 * `offerToken` is the one-time token of a waitlist offer (`TP-78`). The page reads it to open on
 * the party and the date the seats are held for; the booking is still refused server-side if the
 * token is not open, whatever the browser believes.
 */
export function bookLink(websiteUrl: string, slug: string, offerToken?: string): string {
  const url = `${websiteUrl.replace(/\/$/, '')}/book/${encodeURIComponent(slug)}`;

  // A slug is `[a-z0-9-]` and a token is base64url, so encoding changes neither of the values
  // this is ever called with. It is here so that the day one of them holds something else, the
  // link bends rather than breaks.
  return offerToken === undefined ? url : `${url}?offer=${encodeURIComponent(offerToken)}`;
}

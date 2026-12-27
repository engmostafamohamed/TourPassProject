import { pickText, type Language } from '@tourpass/shared';
import { getLocale, getTranslations } from 'next-intl/server';

import type { Departures, ProgrammeAddon, ProgrammeDetail, ProgrammeQuote } from '../../programmes';
import { BookingFlow } from '../components/booking-flow';
import { OfferNote } from '../components/offer-note';
import type { Group } from '../group';
import type { WaitlistOffer } from '../offer';
import { Link } from '@/i18n/navigation';
import styles from './booking-page.module.css';

/**
 * The booking flow, steps one and two of four.
 *
 * Everything it shows is server-rendered, so a visitor sees the dates, the extras and a price
 * before any JavaScript has run, and the flow inside takes over from there. The route does the
 * asking, as every other page here does.
 *
 * **The checkout is priced in the currency the payment is taken in, not the one the visitor was
 * browsing in.** The catalogue converts; this does not. A card is charged in dollars (`D26`),
 * and a page that showed pounds and charged dollars would be the one lie a payment page must
 * not tell — the same reason `TP-41`'s confirmation says "your seats are held" rather than
 * copying the prototype's "booking confirmed". When the two differ the visitor is told, in one
 * line, rather than left to notice on their statement.
 *
 * **A visitor who arrived from a waitlist email is told so, above everything.** That date reads
 * full to everybody without their token, so without a line saying the seats are being held for
 * them the form would look like any other and the deadline would be invisible (`UC-J03`).
 */
export async function BookingPage({
  programme,
  group,
  departures,
  addons,
  quote,
  shownCurrency,
  offer,
  offerRefused,
}: {
  programme: ProgrammeDetail;
  /** The group the form opens on, already inside the trip's own limits. */
  group: Group;
  /** Already asked with `group`'s seats, so each date's `fitsGroup` is right on the first paint. */
  departures: Departures;
  addons: ProgrammeAddon[];
  quote: ProgrammeQuote;
  /** What the visitor was reading prices in while browsing, so the note knows whether to appear. */
  shownCurrency: string;
  /** The waitlist offer this link carries, or null for an ordinary visitor (`UC-J03`). */
  offer: WaitlistOffer | null;
  /** The message key for a link that opened no offer, or null. */
  offerRefused: string | null;
}) {
  const locale = (await getLocale()) as Language;
  const t = await getTranslations('booking');

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        {/* The arrow is in the stylesheet, which mirrors it in Arabic. */}
        <Link className={styles.back} href={`/programs/${programme.slug}`}>
          {t('backToTrip')}
        </Link>
        <h1 className={styles.title}>{pickText(programme.title, locale)}</h1>
        {shownCurrency === quote.currency ? null : (
          <p className={styles.charged}>{t('chargedIn', { currency: quote.currency })}</p>
        )}
        <OfferNote offer={offer} refused={offerRefused} />
      </header>

      <BookingFlow
        slug={programme.slug}
        initialGroup={group}
        initialDepartures={departures}
        initialAddons={addons}
        initialQuote={quote}
        offer={offer}
      />
    </div>
  );
}

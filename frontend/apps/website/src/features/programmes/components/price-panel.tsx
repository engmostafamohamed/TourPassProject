import { formatMoney } from '@tourpass/shared';

import type { ProgrammeQuote } from '../api';
import styles from './price-panel.module.css';

/** The wording the prototype uses for each rule, so a visitor is told why a number moved. */
function reasons(quote: ProgrammeQuote): string[] {
  const lines: string[] = [];

  if (quote.seasonPct > 0) lines.push(`High season, +${String(quote.seasonPct)}%`);
  if (quote.seasonPct < 0) lines.push(`Low season, ${String(quote.seasonPct)}%`);
  if (quote.tierPct > 0) lines.push(`Group of ${String(quote.pax)}, −${String(quote.tierPct)}%`);
  if (quote.dealOffPct > 0) lines.push(`Deal, −${String(quote.dealOffPct)}%`);

  return lines;
}

function travellers(quote: ProgrammeQuote): string {
  const parts = [`${String(quote.adults)} adult${quote.adults === 1 ? '' : 's'}`];
  if (quote.children > 0) parts.push(`${String(quote.children)} child${quote.children === 1 ? '' : 'ren'}`);
  if (quote.infants > 0) parts.push(`${String(quote.infants)} infant${quote.infants === 1 ? '' : 's'}`);
  if (quote.singleRooms > 0) {
    parts.push(`${String(quote.singleRooms)} single room${quote.singleRooms === 1 ? '' : 's'}`);
  }
  return parts.join(', ');
}

/** `2027-03-06` as `6 March 2027`. A trip date is a date, so no time zone is applied (D12). */
function day(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

/**
 * What the trip costs, as the API worked it out.
 *
 * Every figure here arrives from `/programmes/:slug/quote`; none is calculated in the browser
 * (D7). The panel shows the reasons as well as the total, because a price that changed without
 * saying why is the one a visitor writes in to ask about.
 */
export function PricePanel({ quote }: { quote: ProgrammeQuote }) {
  const saved = quote.beforeDiscountMinor - quote.totalMinor;
  const why = reasons(quote);

  return (
    <section className={styles.panel} aria-labelledby="price-heading">
      <h2 id="price-heading" className={styles.heading}>
        Your price
      </h2>

      <p className={styles.who}>
        {travellers(quote)}
        {quote.date ? ` · departing ${day(quote.date)}` : ' · standard price, no date chosen'}
      </p>

      <p className={styles.total}>
        <span className={styles.amount}>{formatMoney(quote.totalMinor, quote.currency)}</span>
        {saved > 0 && (
          <>
            <s className={styles.was}>{formatMoney(quote.beforeDiscountMinor, quote.currency)}</s>
            <span className={styles.saved}>you save {formatMoney(saved, quote.currency)}</span>
          </>
        )}
      </p>

      {why.length > 0 && (
        <ul className={styles.reasons}>
          {why.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      <dl className={styles.lines}>
        <div className={styles.line}>
          <dt>
            {quote.perVehicle
              ? `${String(quote.vehicles)} vehicle${quote.vehicles === 1 ? '' : 's'}`
              : 'Trip'}
          </dt>
          <dd>{formatMoney(quote.tripMinor, quote.currency)}</dd>
        </div>

        {quote.singleSupplementMinor > 0 && (
          <div className={styles.line}>
            <dt>
              Single room{quote.singleRooms === 1 ? '' : 's'} ({String(quote.singleRooms)})
            </dt>
            <dd>{formatMoney(quote.singleSupplementMinor, quote.currency)}</dd>
          </div>
        )}

        <div className={`${styles.line} ${styles.deposit}`}>
          <dt>Pay now to confirm ({String(quote.depositPct)}%)</dt>
          <dd>{formatMoney(quote.depositMinor, quote.currency)}</dd>
        </div>

        <div className={styles.line}>
          <dt>
            {quote.balanceDueNow
              ? 'The rest, due now — the trip is inside the balance window'
              : quote.balanceDueOn
                ? `The rest, due ${day(quote.balanceDueOn)}`
                : 'The rest, due before departure'}
          </dt>
          <dd>{formatMoney(quote.balanceMinor, quote.currency)}</dd>
        </div>
      </dl>

      {quote.perVehicle && (
        <p className={styles.note}>
          This trip is priced per vehicle, not per traveller — {formatMoney(quote.adultMinor, quote.currency)}{' '}
          a head as the group stands.
        </p>
      )}

      {quote.deal && (
        <p className={styles.note}>
          {String(quote.deal.offPct)}% off
          {quote.deal.seatsLeft !== null && ` · ${String(quote.deal.seatsLeft)} seats left at this price`}
          {quote.deal.endsAt !== null &&
            ` · ends ${new Intl.DateTimeFormat('en-GB', {
              day: 'numeric',
              month: 'long',
              timeZone: 'Africa/Cairo',
            }).format(new Date(quote.deal.endsAt))}`}
        </p>
      )}
    </section>
  );
}

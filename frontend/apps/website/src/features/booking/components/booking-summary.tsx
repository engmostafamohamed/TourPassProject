import { formatMoney } from '@tourpass/shared';

import type { ProgrammeQuote } from '../../programmes';
import type { Group } from '../group';
import styles from './booking-summary.module.css';

/** `2027-03-06` as `Saturday 6 March 2027` — the panel has room for the long form. */
function fullDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

/** "2 adults · 1 child · 1 baby", in the prototype's own words. */
function who(group: Group): string {
  const parts = [`${String(group.adults)} adult${group.adults === 1 ? '' : 's'}`];

  if (group.children > 0) {
    parts.push(`${String(group.children)} child${group.children === 1 ? '' : 'ren'}`);
  }
  if (group.infants > 0) {
    parts.push(`${String(group.infants)} bab${group.infants === 1 ? 'y' : 'ies'}`);
  }
  if (group.singleRooms > 0) {
    parts.push(`${String(group.singleRooms)} single room${group.singleRooms === 1 ? '' : 's'}`);
  }

  return parts.join(' · ');
}

/**
 * What is being booked and what it costs, beside the choices.
 *
 * **Not one figure on it is worked out here.** The total, the deposit and the day the balance
 * falls due all come from the quote the server answered with (`D7`), so what a visitor reads is
 * what the booking will charge. While a new quote is on its way the old numbers stay on screen,
 * dimmed: blanking them would make every click flash, and a stale price for a moment is easier
 * to understand than no price at all.
 */
export function BookingSummary({
  quote,
  group,
  date,
  stale,
  failed,
  canContinue,
}: {
  quote: ProgrammeQuote;
  group: Group;
  /** Empty until a departure is chosen. */
  date: string;
  stale: boolean;
  failed: boolean;
  canContinue: boolean;
}) {
  return (
    <aside className={styles.summary} aria-label="Your booking">
      <h2 className={styles.heading}>Your booking</h2>

      <dl className={stale ? `${styles.lines} ${styles.stale}` : styles.lines} aria-busy={stale}>
        <div className={styles.line}>
          <dt>Departure</dt>
          <dd>{date === '' ? 'Not chosen yet' : fullDate(date)}</dd>
        </div>

        <div className={styles.line}>
          <dt>Travellers</dt>
          <dd>{who(group)}</dd>
        </div>

        <div className={`${styles.line} ${styles.total}`}>
          <dt>Total</dt>
          <dd>{formatMoney(quote.totalMinor, quote.currency)}</dd>
        </div>

        <div className={styles.line}>
          <dt>Due today</dt>
          <dd>
            {formatMoney(quote.depositMinor, quote.currency)}
            <span className={styles.lineNote}> · {String(quote.depositPct)}% deposit</span>
          </dd>
        </div>

        {quote.balanceMinor > 0 ? (
          <div className={styles.line}>
            <dt>Rest</dt>
            <dd>
              {formatMoney(quote.balanceMinor, quote.currency)}
              <span className={styles.lineNote}>
                {quote.balanceDueNow
                  ? ' · due with the deposit'
                  : quote.balanceDueOn === null
                    ? ' · once a date is chosen'
                    : ` · by ${fullDate(quote.balanceDueOn)}`}
              </span>
            </dd>
          </div>
        ) : null}
      </dl>

      {failed ? (
        <p className={styles.error} role="alert">
          The price could not be checked just now. The figures above may be out of date — try changing
          something to ask again.
        </p>
      ) : null}

      {/* `TP-44` builds the traveller step this leads to, so there is nowhere to go yet. */}
      <button type="button" className={styles.continue} disabled={!canContinue || stale}>
        Continue
      </button>

      {canContinue ? null : (
        <p className={styles.hint}>Choose a departure with room for your group to carry on.</p>
      )}
    </aside>
  );
}

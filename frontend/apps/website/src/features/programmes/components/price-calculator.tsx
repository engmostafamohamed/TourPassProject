'use client';

import { useState, useTransition } from 'react';

import { fetchQuote, type Departures, type ProgrammeQuote } from '../api';
import { PricePanel } from './price-panel';
import styles from './price-calculator.module.css';

/** The group a page starts with, and what the server already quoted. */
const DEFAULT_GROUP = { adults: 1, children: 0, infants: 0, singleRooms: 0 };

interface Group {
  adults: number;
  children: number;
  infants: number;
  singleRooms: number;
}

/** `2027-03-06` as `Sat 6 March` — short, because it sits in a select. */
function dayLabel(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

/**
 * Choose a date and a group, and see what it costs.
 *
 * The only client component on the page, and it exists for one reason: the price depends on
 * answers a visitor gives, and asking the server again is the only way to get it. **It never
 * calculates.** Every figure shown comes back from `/programmes/:slug/quote`; the browser's job
 * is to ask the question and render the answer (D7).
 *
 * The first quote is rendered on the server, so the page shows a price before any JavaScript
 * has run and a visitor with none still sees one.
 */
export function PriceCalculator({
  slug,
  initialQuote,
  departures,
}: {
  slug: string;
  /** The standard price for one adult, quoted while the page was rendered. */
  initialQuote: ProgrammeQuote;
  /** The dates that can be picked. Empty when they could not be loaded or are on request. */
  departures: Departures | null;
}) {
  const [group, setGroup] = useState<Group>(DEFAULT_GROUP);
  const [date, setDate] = useState<string>('');
  const [quote, setQuote] = useState<ProgrammeQuote>(initialQuote);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const dates = departures?.items.filter((item) => item.bookable) ?? [];

  function requote(nextGroup: Group, nextDate: string): void {
    setGroup(nextGroup);
    setDate(nextDate);

    startTransition(() => {
      void (async () => {
        try {
          setQuote(await fetchQuote(slug, { ...nextGroup, date: nextDate || null }));
          setFailed(false);
        } catch {
          // The last good quote stays on screen rather than being replaced by nothing: a blank
          // where a price was is more alarming than a price with a note beside it.
          setFailed(true);
        }
      })();
    });
  }

  const count = (field: keyof Group, label: string, max: number) => (
    <label className={styles.field} key={field}>
      <span className={styles.label}>{label}</span>
      <input
        className={styles.input}
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={group[field]}
        onChange={(event) => {
          const value = Number(event.target.value);
          requote(
            { ...group, [field]: Number.isFinite(value) ? Math.max(0, Math.min(value, max)) : 0 },
            date,
          );
        }}
      />
    </label>
  );

  return (
    <div className={styles.calculator}>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>Who is travelling, and when</legend>

        {dates.length > 0 && (
          <label className={styles.field}>
            <span className={styles.label}>Departure</span>
            <select
              className={styles.input}
              value={date}
              onChange={(event) => {
                requote(group, event.target.value);
              }}
            >
              <option value="">Standard price</option>
              {dates.map((item) => (
                <option key={item.date} value={item.date}>
                  {dayLabel(item.date)}
                </option>
              ))}
            </select>
          </label>
        )}

        {count('adults', 'Adults', 24)}
        {count('children', 'Children', 24)}
        {count('infants', 'Infants', 24)}
        {count('singleRooms', 'Single rooms', 24)}
      </fieldset>

      <div aria-live="polite" aria-busy={pending}>
        <PricePanel quote={quote} />
        {failed && (
          <p className={styles.failed} role="status">
            We could not work out that combination just now. The price above is the last one we checked —
            please try again in a moment.
          </p>
        )}
      </div>
    </div>
  );
}

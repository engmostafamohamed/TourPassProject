'use client';

import { formatDay, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';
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
  const locale = useLocale() as Language;
  const t = useTranslations('programmes');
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
          setQuote(await fetchQuote(slug, { ...nextGroup, date: nextDate || null }, initialQuote.currency));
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
        // A number field reads Latin digits in every browser, so it stays left-to-right inside
        // an Arabic page rather than putting the minus sign where the thousands go.
        dir="ltr"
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
        <legend className={styles.legend}>{t('whoAndWhen')}</legend>

        {dates.length > 0 && (
          <label className={styles.field}>
            <span className={styles.label}>{t('departure')}</span>
            <select
              className={styles.input}
              value={date}
              onChange={(event) => {
                requote(group, event.target.value);
              }}
            >
              <option value="">{t('standardPrice')}</option>
              {dates.map((item) => (
                <option key={item.date} value={item.date}>
                  {formatDay(item.date, locale, 'weekday')}
                </option>
              ))}
            </select>
          </label>
        )}

        {count('adults', t('adults'), 24)}
        {count('children', t('children'), 24)}
        {count('infants', t('infants'), 24)}
        {count('singleRooms', t('singleRooms'), 24)}
      </fieldset>

      <div aria-live="polite" aria-busy={pending}>
        <PricePanel quote={quote} />
        {failed && (
          <p className={styles.failed} role="status">
            {t('quoteUnavailable')}
          </p>
        )}
      </div>
    </div>
  );
}

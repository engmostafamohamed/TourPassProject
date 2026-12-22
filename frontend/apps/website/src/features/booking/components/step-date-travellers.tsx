'use client';

import { formatDay, formatMoney, formatNumber, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';

import type { Departures, ProgrammeQuote } from '../../programmes';
import type { Group } from '../group';
import styles from './step-date-travellers.module.css';

/** Just enough of `useTranslations` to name a message and fill its holes. */
type Translate = (key: string, values?: Record<string, string>) => string;

/** Below this the prototype starts saying how few are left (`filling fast`). */
const FEW_SEATS = 4;

/** The prototype's own ceiling on babies in one booking: `Math.min(6, inf + 1)`. */
const MAX_INFANTS = 6;

/** What the server said is wrong with this group, in the prototype's own words. */
function groupMessage(departures: Departures, locale: Language, t: Translate): string | null {
  const { groupProblem, limits } = departures;

  if (groupProblem === 'below_minimum') {
    return t('belowMinimum', { count: formatNumber(limits.minPax, locale) });
  }
  if (groupProblem === 'above_maximum') {
    return t('aboveMaximum', { count: formatNumber(limits.maxPax, locale) });
  }

  return null;
}

/**
 * Step one of four: when you are going and who is coming.
 *
 * **Every rule here is the server's.** Which dates have room for the group, whether the group may
 * book at all, what a child costs — all of it arrives from the API and this renders it. It
 * deliberately does not compare `seatsLeft` itself: the real ceiling is the lower of the seats
 * left and the booking maximum, which is a rule and belongs on the server.
 */
export function StepDateAndTravellers({
  departures,
  quote,
  group,
  date,
  onGroup,
  onDate,
}: {
  departures: Departures;
  quote: ProgrammeQuote;
  group: Group;
  date: string;
  onGroup: (group: Group) => void;
  onDate: (date: string) => void;
}) {
  const locale = useLocale() as Language;
  const t = useTranslations('booking');
  const { limits } = departures;
  const childAges = quote.childAges;
  const problem = groupMessage(departures, locale, t);

  return (
    <>
      <section aria-labelledby="pick-date">
        <h2 className={styles.heading} id="pick-date">
          {t('chooseDeparture')}
        </h2>
        <Dates departures={departures} chosen={date} onChoose={onDate} />
      </section>

      <section aria-labelledby="pick-travellers">
        <h2 className={styles.heading} id="pick-travellers">
          {t('travellers')}{' '}
          <span className={styles.maxNote}>
            · {t('maxPerBooking', { count: formatNumber(limits.maxPax, locale) })}
          </span>
        </h2>

        <Counter
          label={t('adults')}
          note={null}
          value={group.adults}
          min={1}
          max={limits.maxPax - group.children}
          onChange={(adults) => {
            onGroup({ ...group, adults, singleRooms: Math.min(group.singleRooms, adults) });
          }}
        />

        {childAges === null ? null : (
          <>
            <Counter
              label={t('childrenAged', {
                from: formatNumber(childAges.from, locale),
                to: formatNumber(childAges.to, locale),
              })}
              note={
                quote.children > 0
                  ? t('childEach', { amount: formatMoney(quote.childMinor, quote.currency, locale) })
                  : null
              }
              value={group.children}
              min={0}
              max={limits.maxPax - group.adults}
              onChange={(children) => {
                onGroup({ ...group, children });
              }}
            />
            <Counter
              label={t('babiesUnder', { age: formatNumber(childAges.from, locale) })}
              note={t('freeOnLap')}
              value={group.infants}
              min={0}
              max={MAX_INFANTS}
              onChange={(infants) => {
                onGroup({ ...group, infants });
              }}
            />
          </>
        )}

        <Counter
          label={t('singleRooms')}
          note={
            quote.singleSupplementMinor > 0 && group.singleRooms > 0
              ? t('singleRoomEach', {
                  amount: formatMoney(
                    Math.round(quote.singleSupplementMinor / group.singleRooms),
                    quote.currency,
                    locale,
                  ),
                })
              : null
          }
          value={group.singleRooms}
          min={0}
          max={group.adults}
          onChange={(singleRooms) => {
            onGroup({ ...group, singleRooms });
          }}
        />

        {problem === null ? null : (
          <p className={styles.error} role="alert">
            {problem}
          </p>
        )}
      </section>
    </>
  );
}

/**
 * The dates, each saying what it can still take.
 *
 * A date the group does not fit stays in the list and is disabled rather than hidden: a visitor
 * who cannot see the date they wanted assumes the trip does not run, while one who can see it
 * greyed out with "3 seats left" knows to travel with fewer people or pick another day.
 */
function Dates({
  departures,
  chosen,
  onChoose,
}: {
  departures: Departures;
  chosen: string;
  onChoose: (date: string) => void;
}) {
  const locale = useLocale() as Language;
  const t = useTranslations('booking');

  if (departures.onRequest) {
    return <p className={styles.note}>{t('onRequestNote')}</p>;
  }

  if (departures.paused || departures.items.length === 0) {
    return <p className={styles.note}>{t('noDepartureOpen')}</p>;
  }

  return (
    <ul className={styles.dates}>
      {departures.items.map((departure) => {
        // Null only when nobody asked about a group, which this step always does.
        const roomForUs = departure.fitsGroup !== false;
        const seats = formatNumber(departure.seatsLeft, locale);

        return (
          <li key={departure.date}>
            <button
              type="button"
              className={styles.date}
              aria-pressed={departure.date === chosen}
              disabled={!roomForUs}
              onClick={() => {
                onChoose(departure.date);
              }}
            >
              <span className={styles.dateDay}>{formatDay(departure.date, locale, 'weekday')}</span>
              <span className={roomForUs && departure.seatsLeft > FEW_SEATS ? styles.seats : styles.low}>
                {departure.full
                  ? t('dateFull')
                  : !roomForUs
                    ? t('onlySeatsLeft', { count: seats })
                    : departure.seatsLeft <= FEW_SEATS
                      ? t('fillingFast', { count: seats })
                      : t('goodAvailability')}
              </span>
              {departure.guaranteed ? <span className={styles.badge}>{t('guaranteed')}</span> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** One row of the traveller counts: a label, what it costs, and a pair of buttons. */
function Counter({
  label,
  note,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  note: string | null;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const locale = useLocale() as Language;
  const t = useTranslations('booking');

  return (
    <div className={styles.counter}>
      <span>
        <span className={styles.counterLabel}>{label}</span>
        {note === null ? null : <span className={styles.counterNote}>{note}</span>}
      </span>

      <span className={styles.counterControls}>
        <button
          type="button"
          aria-label={t('oneFewer', { label })}
          disabled={value <= min}
          onClick={() => {
            onChange(value - 1);
          }}
        >
          −
        </button>
        <output aria-label={label}>{formatNumber(value, locale)}</output>
        <button
          type="button"
          aria-label={t('oneMore', { label })}
          disabled={value >= max}
          onClick={() => {
            onChange(value + 1);
          }}
        >
          +
        </button>
      </span>
    </div>
  );
}

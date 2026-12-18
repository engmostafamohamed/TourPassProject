'use client';

import { formatMoney } from '@tourpass/shared';

import type { Departures, ProgrammeQuote } from '../../programmes';
import type { Group } from '../group';
import styles from './step-date-travellers.module.css';

/** Below this the prototype starts saying how few are left (`filling fast`). */
const FEW_SEATS = 4;

/** The prototype's own ceiling on babies in one booking: `Math.min(6, inf + 1)`. */
const MAX_INFANTS = 6;

/** `2027-03-06` as `Sat 6 Mar 2027`. The weekday matters when you are choosing a date. */
function dayLabel(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

/** What the server said is wrong with this group, in the prototype's own words. */
function groupMessage(departures: Departures): string | null {
  const { groupProblem, limits } = departures;

  if (groupProblem === 'below_minimum') {
    return `This trip needs at least ${String(limits.minPax)} travellers.`;
  }
  if (groupProblem === 'above_maximum') {
    return `Up to ${String(limits.maxPax)} travellers per booking. Ask us about a larger group.`;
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
  const { limits } = departures;
  const childAges = quote.childAges;
  const problem = groupMessage(departures);

  return (
    <>
      <section aria-labelledby="pick-date">
        <h2 className={styles.heading} id="pick-date">
          Choose a departure
        </h2>
        <Dates departures={departures} chosen={date} onChoose={onDate} />
      </section>

      <section aria-labelledby="pick-travellers">
        <h2 className={styles.heading} id="pick-travellers">
          Travellers{' '}
          <span className={styles.maxNote}>· Up to {String(limits.maxPax)} travellers per booking.</span>
        </h2>

        <Counter
          label="Adults"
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
              label={`Children (${String(childAges.from)}–${String(childAges.to)})`}
              note={quote.children > 0 ? `${formatMoney(quote.childMinor, quote.currency)} each` : null}
              value={group.children}
              min={0}
              max={limits.maxPax - group.adults}
              onChange={(children) => {
                onGroup({ ...group, children });
              }}
            />
            <Counter
              label={`Babies under ${String(childAges.from)}`}
              note="free, on a lap"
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
          label="Single rooms"
          note={
            quote.singleSupplementMinor > 0 && group.singleRooms > 0
              ? `${formatMoney(Math.round(quote.singleSupplementMinor / group.singleRooms), quote.currency)} each`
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
  if (departures.onRequest) {
    return (
      <p className={styles.note}>
        This trip runs on request. Tell us when you would like to go and we will arrange it.
      </p>
    );
  }

  if (departures.paused || departures.items.length === 0) {
    return (
      <p className={styles.note}>
        No departure is open right now. Ask us for a date and we will see what we can do.
      </p>
    );
  }

  return (
    <ul className={styles.dates}>
      {departures.items.map((departure) => {
        // Null only when nobody asked about a group, which this step always does.
        const roomForUs = departure.fitsGroup !== false;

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
              <span className={styles.dateDay}>{dayLabel(departure.date)}</span>
              <span className={roomForUs && departure.seatsLeft > FEW_SEATS ? styles.seats : styles.low}>
                {departure.full
                  ? 'Full'
                  : !roomForUs
                    ? `Only ${String(departure.seatsLeft)} seat${departure.seatsLeft === 1 ? '' : 's'} left`
                    : departure.seatsLeft <= FEW_SEATS
                      ? `${String(departure.seatsLeft)} seats left · filling fast`
                      : 'good availability'}
              </span>
              {departure.guaranteed ? <span className={styles.badge}>Guaranteed</span> : null}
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
  return (
    <div className={styles.counter}>
      <span>
        <span className={styles.counterLabel}>{label}</span>
        {note === null ? null : <span className={styles.counterNote}>{note}</span>}
      </span>

      <span className={styles.counterControls}>
        <button
          type="button"
          aria-label={`One fewer: ${label}`}
          disabled={value <= min}
          onClick={() => {
            onChange(value - 1);
          }}
        >
          −
        </button>
        <output aria-label={label}>{value}</output>
        <button
          type="button"
          aria-label={`One more: ${label}`}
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

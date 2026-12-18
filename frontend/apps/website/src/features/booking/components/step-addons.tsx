'use client';

import { formatMoney } from '@tourpass/shared';

import type { ProgrammeAddon, ProgrammeQuote } from '../../programmes';
import styles from './step-addons.module.css';

/** What the price is per, in the prototype's own words (`adPer` in `booking-strings.js`). */
const UNIT_LABEL: Record<string, string> = {
  per_person: 'per person',
  per_group: 'per booking',
  per_day: 'per day',
  per_night: 'per night',
  per_person_per_day: 'per person, per day',
  per_person_per_night: 'per person, per night',
};

/** The headings the prototype groups the extras under. */
const KIND_LABEL: Record<string, string> = {
  hotel: 'Where you stay',
  transfer: 'Getting around',
  flight: 'Flights',
  meal: 'Meals',
  guide: 'Your guide',
  vehicle: 'Vehicle',
  ticket: 'Tickets',
  activity: 'Things to do',
};

/** `2027-03-06` as `Sat 6 Mar`. Short, because it sits in a select. */
function nightLabel(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

/** Just the code, out of a pick that may carry a quantity: `soundlight:2` → `soundlight`. */
const codeOf = (pick: string): string => pick.split(':', 1)[0] as string;

/**
 * Step two of four: what else to put on the trip.
 *
 * Which extras exist, what each costs, which are preselected, which cannot be removed, which
 * compete with each other and which nights are still on offer are **all the server's answers**.
 * This renders them and sends the picks back for a new quote — it never adds a price up (`D7`).
 *
 * The add-ons are grouped by kind, which is how the prototype lists them: a visitor choosing a
 * hotel should not have to read past the airport transfers to find the second one.
 */
export function StepAddons({
  addons,
  picks,
  quote,
  onPicks,
}: {
  addons: ProgrammeAddon[];
  picks: string[];
  quote: ProgrammeQuote;
  onPicks: (picks: string[]) => void;
}) {
  const picked = new Set(picks.map(codeOf));
  const lineFor = (code: string) => quote.addons.find((line) => line.code === code) ?? null;

  function toggle(addon: ProgrammeAddon): void {
    if (addon.locked) return;

    if (picked.has(addon.code)) {
      onPicks(picks.filter((pick) => codeOf(pick) !== addon.code));
      return;
    }

    // One of a group replaces the others: a vehicle upgrade stands instead of the sedan, it does
    // not come with it. The server enforces this too — `addonQuote` drops the second pick in an
    // exclusive group — but a page that let both look chosen would be lying about a price it is
    // showing.
    //
    // **Locked members are included.** They used to be excluded, on the reasoning that a locked
    // add-on cannot be removed — but that left the new choice appended beside it, and the server
    // then kept whichever sorted first and priced that one. The box was ticked and the total
    // never moved, which is precisely the lie the paragraph above warns about. If a group holds
    // a locked member, no alternative to it may be chosen at all, and the honest way to say so
    // is to clear the pick rather than take it.
    const competing =
      addon.exclusiveGroup === null
        ? new Set<string>()
        : new Set(
            addons
              .filter((other) => other.exclusiveGroup === addon.exclusiveGroup)
              .map((other) => other.code),
          );

    const lockedInGroup = addons.some(
      (other) =>
        other.locked && other.exclusiveGroup !== null && other.exclusiveGroup === addon.exclusiveGroup,
    );

    // Nothing to do: the locked member of this group is the one that is being taken.
    if (lockedInGroup) return;

    onPicks([...picks.filter((pick) => !competing.has(codeOf(pick))), addon.code]);
  }

  if (addons.length === 0) {
    return (
      <p className={styles.note}>
        There is nothing to add to this trip — everything it includes is already in the price.
      </p>
    );
  }

  const kinds = [...new Set(addons.map((addon) => addon.kind))];

  return (
    <>
      {kinds.map((kind) => (
        <section key={kind} aria-labelledby={`addons-${kind}`}>
          <h2 className={styles.heading} id={`addons-${kind}`}>
            {KIND_LABEL[kind] ?? kind}
          </h2>

          <ul className={styles.list}>
            {addons
              .filter((addon) => addon.kind === kind)
              .map((addon) => {
                const line = lineFor(addon.code);

                return (
                  <li key={addon.code} className={styles.row}>
                    <label className={styles.pick}>
                      <input
                        type="checkbox"
                        checked={picked.has(addon.code)}
                        disabled={addon.locked}
                        onChange={() => {
                          toggle(addon);
                        }}
                      />
                      <span>
                        <span className={styles.name}>
                          {addon.name.en}
                          {addon.stars === null ? null : (
                            <span className={styles.stars}> {'★'.repeat(addon.stars)}</span>
                          )}
                          {addon.locked ? <span className={styles.included}>Included</span> : null}
                        </span>
                        {addon.description === null || addon.description.en === '' ? null : (
                          <span className={styles.blurb}>{addon.description.en}</span>
                        )}
                        {addon.exclusiveGroup === null ? null : (
                          <span className={styles.blurb}>One of these only.</span>
                        )}
                      </span>
                    </label>

                    <span className={styles.price}>
                      <span className={styles.priceEach}>
                        {formatMoney(addon.priceMinor, quote.currency)}{' '}
                        <span className={styles.unit}>{UNIT_LABEL[addon.unit] ?? addon.unit}</span>
                      </span>
                      {line === null ? null : (
                        <span className={styles.priceTotal}>
                          {formatMoney(line.totalMinor, quote.currency)} in total
                        </span>
                      )}
                    </span>

                    {addon.nights === null ? null : (
                      <span className={styles.nights}>
                        {/* `TP-41` records which night was picked (`BookingAddon.onDate`). The
                            night does not change the price, so the quote does not ask for it. */}
                        <span className={styles.unit}>
                          {String(addon.nights.length)} night
                          {addon.nights.length === 1 ? '' : 's'} on offer:{' '}
                          {addon.nights
                            .slice(0, 3)
                            .map((night) => `${nightLabel(night.date)} (${String(night.seatsLeft)} left)`)
                            .join(', ')}
                          {addon.nights.length > 3 ? ' …' : ''}
                        </span>
                      </span>
                    )}
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </>
  );
}

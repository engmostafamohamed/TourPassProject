'use client';

import { formatDay, formatList, formatMoney, formatNumber, pickText, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';

import type { ProgrammeAddon, ProgrammeQuote } from '../../programmes';
import styles from './step-addons.module.css';

/** Just enough of `useTranslations` to name a message and fill its holes. */
type Translate = (key: string, values?: Record<string, string>) => string;

/**
 * What the price is per, as message keys (`adPer` in `booking-strings.js`).
 *
 * A map from the API's own enum to a key, so a unit the database grows and nobody translates
 * falls through to the raw value rather than reading as an empty cell.
 */
const UNIT_KEY: Record<string, string> = {
  per_person: 'unitPerPerson',
  per_group: 'unitPerGroup',
  per_day: 'unitPerDay',
  per_night: 'unitPerNight',
  per_person_per_day: 'unitPerPersonPerDay',
  per_person_per_night: 'unitPerPersonPerNight',
};

/** The headings the prototype groups the extras under, as message keys. */
const KIND_KEY: Record<string, string> = {
  hotel: 'groupStay',
  transfer: 'groupTransfer',
  flight: 'groupFlight',
  meal: 'groupMeal',
  guide: 'groupGuide',
  vehicle: 'groupVehicle',
  ticket: 'groupTicket',
  activity: 'groupActivity',
};

/**
 * A message for one of the API's own enum values, or the value itself when nothing names it.
 *
 * The fallback is the point: a unit or a kind the database grows and nobody translates reads as
 * `per_week` rather than as an empty cell, which says what is missing instead of hiding it.
 */
function labelFor(keys: Record<string, string>, value: string, t: Translate): string {
  const key = keys[value];

  return key === undefined ? value : t(key);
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
  const locale = useLocale() as Language;
  const t = useTranslations('booking');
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
    return <p className={styles.note}>{t('nothingToAdd')}</p>;
  }

  const kinds = [...new Set(addons.map((addon) => addon.kind))];

  return (
    <>
      {kinds.map((kind) => (
        <section key={kind} aria-labelledby={`addons-${kind}`}>
          <h2 className={styles.heading} id={`addons-${kind}`}>
            {labelFor(KIND_KEY, kind, t)}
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
                          {pickText(addon.name, locale)}
                          {addon.stars === null ? null : (
                            <span className={styles.stars}> {'★'.repeat(addon.stars)}</span>
                          )}
                          {addon.locked ? (
                            <span className={styles.included}>{t('addonIncluded')}</span>
                          ) : null}
                        </span>
                        {blurbOf(addon, locale) === null ? null : (
                          <span className={styles.blurb}>{blurbOf(addon, locale)}</span>
                        )}
                        {addon.exclusiveGroup === null ? null : (
                          <span className={styles.blurb}>{t('addonOneOnly')}</span>
                        )}
                      </span>
                    </label>

                    <span className={styles.price}>
                      <span className={styles.priceEach}>
                        {formatMoney(addon.priceMinor, quote.currency, locale)}{' '}
                        <span className={styles.unit}>{labelFor(UNIT_KEY, addon.unit, t)}</span>
                      </span>
                      {line === null ? null : (
                        <span className={styles.priceTotal}>
                          {t('addonInTotal', {
                            amount: formatMoney(line.totalMinor, quote.currency, locale),
                          })}
                        </span>
                      )}
                    </span>

                    {addon.nights === null ? null : (
                      <span className={styles.nights}>
                        {/* `TP-41` records which night was picked (`BookingAddon.onDate`). The
                            night does not change the price, so the quote does not ask for it. */}
                        <span className={styles.unit}>
                          {nightsLine(addon.nights, locale, t)}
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

/** A description, in the page's language, or null when nobody has written one. */
function blurbOf(addon: ProgrammeAddon, locale: Language): string | null {
  if (addon.description === null) return null;
  const text = pickText(addon.description, locale);

  return text === '' ? null : text;
}

/** "3 nights on offer: Sat, 6 Mar (9 left), …" — the first three, with what is left of each. */
function nightsLine(nights: { date: string; seatsLeft: number }[], locale: Language, t: Translate): string {
  const shown = nights.slice(0, 3).map((night) =>
    t('nightSeatsLeft', {
      date: formatDay(night.date, locale, 'weekday'),
      count: formatNumber(night.seatsLeft, locale),
    }),
  );

  const shownList = formatList(shown, locale, 'unit');

  return nights.length === 1
    ? t('nightsOnOfferOne', { nights: shownList })
    : t('nightsOnOfferMany', { count: formatNumber(nights.length, locale), nights: shownList });
}

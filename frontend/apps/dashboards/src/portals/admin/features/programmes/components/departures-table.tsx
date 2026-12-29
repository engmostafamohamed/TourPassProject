import { translationKeyFor } from '@tourpass/api-client';
import { formatCairoMoment, formatDay, formatNumber } from '@tourpass/shared';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import {
  addDeparture,
  type AdminDeparture,
  type AdminDepartures,
  type AdminProgramme,
  conflictIn,
  type DepartureWaitlist,
  listWaitlist,
  removeWaitlistEntry,
  saveDeparture,
} from '../api';
import styles from './departures-table.module.css';
import { WaitlistPanel } from './waitlist-panel';

/**
 * Every date a programme departs on, and the one row a planner is editing (`UC-S04`, criteria 2–4).
 *
 * **One row opens at a time**, which is not a styling choice: each departure carries its own
 * version, and a screen with eight forms open is a screen where seven of them go stale the moment
 * the eighth is saved. Opening a row is reading it, and closing it is giving up the edit.
 *
 * **Seats below those already sold are refused by the server, and the form says so rather than
 * stopping it.** The input's `min` is the sold count, which is a courtesy; the number compared
 * against is read inside the saving transaction, because a booking taken while this screen was
 * open would otherwise slip under a check made in a browser.
 *
 * A row's waitlist is opened on its own, because it is a second read and most rows have nobody
 * waiting — the button says how many there are, so nobody opens an empty one to find out. It is
 * read when the button is pressed rather than in an effect: opening a row *is* an event, and a
 * fetch in an effect is the pattern `TP-72` had to undo across three pages.
 */
export function DeparturesTable({
  programme,
  dates,
  onChanged,
  onConflict,
}: {
  programme: AdminProgramme;
  dates: AdminDepartures;
  onChanged: () => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [editing, setEditing] = useState<string | null>(null);
  const [waiting, setWaiting] = useState<string | null>(null);
  const [waitlist, setWaitlist] = useState<DepartureWaitlist | null>(null);
  const [newDate, setNewDate] = useState('');
  const [failure, setFailure] = useState<unknown>(null);
  const [adding, setAdding] = useState(false);

  // Which read is the one being looked at. Opening a row, closing it and opening another leaves
  // two requests in flight, and the first to answer is not necessarily the one on the screen — the
  // same overtaken reply the booking page's quote had to learn to drop (#45).
  const asked = useRef(0);

  // Read when a row's waitlist is opened, not with the page: most dates have nobody waiting and
  // the row's own button already says how many there are, so reading every queue to draw a screen
  // that shows one of them would be a request per date for nothing.
  async function readWaitlist(departureId: string) {
    const mine = (asked.current += 1);

    setWaitlist(null);

    try {
      const answer = await listWaitlist(departureId);

      if (asked.current === mine) setWaitlist(answer);
    } catch (error) {
      if (asked.current === mine) setFailure(error);
    }
  }

  function closeWaitlist() {
    // Nothing in flight is being looked at any more, so whatever answers is dropped.
    asked.current += 1;
    setWaiting(null);
    setWaitlist(null);
  }

  function toggleWaitlist(departureId: string) {
    if (waiting === departureId) {
      closeWaitlist();
      return;
    }

    setWaiting(departureId);
    void readWaitlist(departureId);
  }

  async function removeEntry(entryId: string) {
    if (waiting === null) return;

    setFailure(null);

    try {
      await removeWaitlistEntry(waiting, entryId);
      await readWaitlist(waiting);
      // The departure's `waiting` count and its free seats both change with this — a removed
      // offer gives its held seats back at once — and both are in the page's own read.
      onChanged();
    } catch (error) {
      setFailure(error);
    }
  }

  async function add() {
    setFailure(null);
    setAdding(true);

    try {
      await addDeparture(programme.id, newDate);
      setNewDate('');
      onChanged();
    } catch (error) {
      setFailure(error);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className={styles.panel}>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <div className={styles.add}>
        <Field
          id="departure-new-date"
          label={t('programmes.dates.addDate')}
          type="date"
          hint={t('programmes.dates.addDateHint')}
          value={newDate}
          onChange={(event) => setNewDate(event.target.value)}
        />
        <Button type="button" onClick={() => void add()} disabled={adding || newDate === ''}>
          {t('programmes.dates.add')}
        </Button>
      </div>

      {dates.departures.length === 0 ? (
        <p className={styles.empty}>{t('programmes.dates.none')}</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t('programmes.dates.date')}</th>
              <th scope="col">{t('programmes.dates.seats')}</th>
              <th scope="col">{t('programmes.dates.sold')}</th>
              <th scope="col">{t('programmes.dates.left')}</th>
              <th scope="col">{t('programmes.dates.status')}</th>
              <th scope="col">{t('programmes.dates.guide')}</th>
              <th scope="col">{t('programmes.dates.closesAt')}</th>
              <th scope="col">{t('programmes.dates.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {dates.departures.map((departure) => (
              <tr key={departure.id}>
                <td>{formatDay(departure.startDate, language)}</td>
                <td>{formatNumber(departure.seats, language)}</td>
                <td>{formatNumber(departure.seatsSold, language)}</td>
                <td>{formatNumber(departure.seatsLeft, language)}</td>
                <td>{t(`programmes.dates.statuses.${departure.status}`)}</td>
                <td>{departure.guideName ?? t('programmes.dates.noGuide')}</td>
                <td>{formatCairoMoment(departure.bookingClosesAt, language)}</td>
                <td className={styles.actions}>
                  <Button
                    type="button"
                    variant="quiet"
                    onClick={() => setEditing(editing === departure.id ? null : departure.id)}
                  >
                    {t(editing === departure.id ? 'programmes.dates.close' : 'programmes.dates.edit')}
                  </Button>
                  <Button type="button" variant="quiet" onClick={() => toggleWaitlist(departure.id)}>
                    {t('programmes.dates.waiting', {
                      count: formatNumber(departure.waiting, language),
                    })}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {dates.departures
        .filter((departure) => departure.id === editing)
        .map((departure) => (
          <DepartureRowForm
            key={`${departure.id}-${String(departure.version)}`}
            departure={departure}
            guides={dates.guides}
            onSaved={() => {
              setEditing(null);
              onChanged();
            }}
            onConflict={onConflict}
          />
        ))}

      {waiting === null ? null : (
        <WaitlistPanel
          waitlist={waitlist}
          onRemove={(entryId) => void removeEntry(entryId)}
          onClose={closeWaitlist}
        />
      )}
    </div>
  );
}

/**
 * The open row's form.
 *
 * Its own component so that it **re-mounts with the departure's version** — the key is the id and
 * the version together, so a revalidation that brings a newer row replaces the fields and the
 * number the next save sends with the ones just read.
 *
 * Uncontrolled, read on submit, because this is a handful of fields rather than a form with
 * cross-field rules; `react-hook-form` earns its place on the schedule and the basics, which have
 * arrays and nested paths.
 */
function DepartureRowForm({
  departure,
  guides,
  onSaved,
  onConflict,
}: {
  departure: AdminDeparture;
  guides: AdminDepartures['guides'];
  onSaved: () => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [failure, setFailure] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    setSaving(true);

    const form = new FormData(event.currentTarget);
    const price = String(form.get('priceOverrideMinor') ?? '');
    const guideId = String(form.get('guideId') ?? '');

    try {
      await saveDeparture(departure.id, departure.version, {
        seats: Number(form.get('seats')),
        status: form.get('status') as AdminDeparture['status'],
        priceOverrideMinor: price === '' ? null : Number(price),
        guideId: guideId === '' ? null : guideId,
      });

      onSaved();
    } catch (error) {
      const conflict = conflictIn(error);

      if (conflict) {
        onConflict(conflict.sentVersion, conflict.currentVersion);

        return;
      }

      setFailure(error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.rowForm} onSubmit={(event) => void submit(event)} noValidate>
      <h3 className={styles.rowTitle}>
        {t('programmes.dates.editing', { date: formatDay(departure.startDate, language) })}
      </h3>

      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      <Field
        id="departure-seats"
        name="seats"
        label={t('programmes.dates.seats')}
        type="number"
        min={departure.seatsSold}
        defaultValue={departure.seats}
        hint={t('programmes.dates.seatsHint', {
          sold: formatNumber(departure.seatsSold, language),
        })}
      />

      <div className={styles.field}>
        <label className={styles.label} htmlFor="departure-status">
          {t('programmes.dates.status')}
        </label>
        <select id="departure-status" name="status" className={styles.select} defaultValue={departure.status}>
          {(['open', 'guaranteed', 'closed'] as const).map((status) => (
            <option key={status} value={status}>
              {t(`programmes.dates.statuses.${status}`)}
            </option>
          ))}
        </select>
        <p className={styles.hint}>{t('programmes.dates.statusHint')}</p>
      </div>

      <Field
        id="departure-price"
        name="priceOverrideMinor"
        label={t('programmes.dates.price')}
        type="number"
        min={1}
        defaultValue={departure.priceOverrideMinor ?? ''}
        hint={t('programmes.dates.priceHint')}
      />

      <div className={styles.field}>
        <label className={styles.label} htmlFor="departure-guide">
          {t('programmes.dates.guide')}
        </label>
        <select
          id="departure-guide"
          name="guideId"
          className={styles.select}
          defaultValue={departure.guideId ?? ''}
        >
          <option value="">{t('programmes.dates.noGuide')}</option>
          {guides.map((guide) => (
            <option key={guide.id} value={guide.id}>
              {guide.name}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" disabled={saving}>
        {t('programmes.dates.saveDeparture')}
      </Button>
    </form>
  );
}

'use client';

import { formatDay, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { joinWaitlist, waitlistMessageKey } from '../waitlist';
import styles from './waitlist-panel.module.css';

/**
 * The form for a date this party cannot book (`UC-B07`).
 *
 * The prototype's own arrangement, from `design/tourpass-booking.html`: tapping a full date opens
 * a panel headed "This date is full: join the waitlist — <date>", with a line promising nothing is
 * charged, then the name, the contact and the number of travellers, and a status line afterwards.
 *
 * **The contact is an email and the phone is extra**, where the prototype has one field reading
 * "WhatsApp number or e-mail". The story's second criterion is that a freed seat is offered *by
 * email*, so an entry with only a number could not be offered anything until `v1.4.0` — the field
 * is still here, because a number is what the team would use to chase a reply.
 *
 * It decides nothing: whether this date may be waited for at all is the server's answer, arriving
 * as `fitsGroup` on the departure, and every refusal below is a code the API chose.
 */
export function WaitlistPanel({
  programme,
  date,
  travellers,
  onClose,
}: {
  programme: string;
  /** The departure being waited for, `2027-03-06`. */
  date: string;
  /** How many the visitor has already said are travelling, so they do not type it twice. */
  travellers: number;
  onClose: () => void;
}) {
  const locale = useLocale() as Language;
  const t = useTranslations('booking');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [joined, setJoined] = useState<{ alreadyWaiting: boolean } | null>(null);

  const day = formatDay(date, locale, 'long');

  if (joined) {
    return (
      <p className={styles.done} role="status">
        {t(joined.alreadyWaiting ? 'waitlistAlready' : 'waitlistDone', { date: day })}
      </p>
    );
  }

  async function submit(): Promise<void> {
    setBusy(true);
    setProblem(null);

    try {
      const answer = await joinWaitlist({ programme, date, name, email, phone, travellers, locale });

      if ('entryId' in answer) {
        setJoined({ alreadyWaiting: answer.alreadyWaiting });
        return;
      }

      setProblem(answer.code);
    } catch {
      // A dropped connection reads the same as a 500 to somebody filling in a form: it did not
      // work and trying again is the thing to do.
      setProblem('INTERNAL');
    } finally {
      setBusy(false);
    }
  }

  const ready = name.trim() !== '' && email.trim() !== '';

  return (
    <form
      className={styles.panel}
      // The whole page is one flow of steps, so this is not a nested `<form>` inside another —
      // `booking-flow.tsx` renders its steps as sections and drives Continue with a button.
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h3 className={styles.title}>{t('waitlistTitle', { date: day })}</h3>
      <p className={styles.note}>{t('waitlistNote')}</p>

      <div className={styles.fields}>
        <label className={styles.label} htmlFor="waitlist-name">
          {t('waitlistName')}
          <input
            id="waitlist-name"
            className={styles.input}
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
            }}
          />
        </label>

        <label className={styles.label} htmlFor="waitlist-email">
          {t('waitlistEmail')}
          <input
            id="waitlist-email"
            className={styles.input}
            type="email"
            // An address reads backwards inside an Arabic paragraph without this, which is the
            // defect `TP-39` found on the traveller step and nothing had looked for.
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
          />
        </label>

        <label className={styles.label} htmlFor="waitlist-phone">
          {t('waitlistPhone')}
          <input
            id="waitlist-phone"
            className={styles.input}
            type="tel"
            dir="ltr"
            autoComplete="tel"
            aria-describedby="waitlist-phone-hint"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
            }}
          />
          <span className={styles.hint} id="waitlist-phone-hint">
            {t('waitlistPhoneHint')}
          </span>
        </label>
      </div>

      <p className={styles.error} role="alert">
        {problem === null ? '' : t(waitlistMessageKey(problem))}
      </p>

      <div className={styles.actions}>
        <button type="submit" className={styles.join} disabled={busy || !ready}>
          {t('waitlistJoin')}
        </button>
        <button type="button" className={styles.cancel} onClick={onClose}>
          {t('waitlistCancel')}
        </button>
      </div>
    </form>
  );
}

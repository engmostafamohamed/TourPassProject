'use client';

import { formatMoney, formatNumber, pickText, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import type { DealOffer } from '../api';
import { Link } from '@/i18n/navigation';
import { remainingOf, secondsUntil } from './countdown';
import styles from './deal-ticker.module.css';

/**
 * The bar above the menu: the deals running now, one at a time, with a clock.
 *
 * It is the root layout that puts it there, not the shell: the shell knows nothing about
 * deals, and this way the one component on the site that needs the browser stays in the
 * feature that owns the data it shows.
 *
 * The only client component on the home page, and only because of the clock — a countdown has to
 * tick, and a server-rendered one is wrong the moment it arrives. Everything else about the
 * bar is decided on the server: which deals are live, and what each costs before and after.
 *
 * A deal with no end date gets no clock. The prototype restarts the countdown from the top so
 * a demo never shows an expired offer; doing that to a customer is a clock that never runs
 * out, which is a claim about scarcity that is not true. `endsAt` is null for those and the
 * bar says "while seats last" instead.
 */
export function DealTicker({ offers }: { offers: DealOffer[] }) {
  const [shown, setShown] = useState(0);
  const locale = useLocale() as Language;
  const t = useTranslations('home');

  // One at a time, like the prototype's rolling bar. Nothing to rotate through with a single
  // deal, so the timer is not started at all.
  useEffect(() => {
    if (offers.length < 2) return;

    const timer = setInterval(() => {
      setShown((current) => (current + 1) % offers.length);
    }, 6000);

    return () => {
      clearInterval(timer);
    };
  }, [offers.length]);

  if (offers.length === 0) return null;

  const offer = offers[shown % offers.length];
  if (!offer) return null;

  return (
    <div className={styles.bar} role="note">
      <span className={styles.flash}>
        <span className={styles.dot} aria-hidden="true" />
        {t('dealsFlash')}
      </span>

      <Link href={`/programs/${offer.programmeSlug}`} className={styles.offer}>
        <span className={styles.off}>−{formatNumber(offer.offPct, locale)}%</span>
        <span className={styles.title}>{pickText(offer.programmeTitle, locale)}</span>
        <span className={styles.was}>{formatMoney(offer.wasMinor, offer.currency, locale)}</span>
        <span className={styles.now}>{formatMoney(offer.nowMinor, offer.currency, locale)}</span>
        <Countdown endsAt={offer.endsAt} />
      </Link>
    </div>
  );
}

/**
 * The clock, started on the client.
 *
 * It renders nothing on the first pass so that the server's HTML and the browser's first
 * render agree — a time rendered on the server is already stale, and React would report the
 * mismatch rather than the difference being harmless.
 */
function Countdown({ endsAt }: { endsAt: string | null }) {
  const [left, setLeft] = useState<number | null>(null);
  const t = useTranslations('home');

  useEffect(() => {
    if (endsAt === null) return;

    // The extra render this causes is the point, not an accident: the server renders no time
    // at all, so the first value can only be set once the component is running in the browser.
    // Waiting a second for the interval's first tick would show an empty gap where the clock
    // goes. `react-hooks/set-state-in-effect` is aimed at cascades, and this one happens once.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLeft(secondsUntil(endsAt));

    const timer = setInterval(() => {
      setLeft(secondsUntil(endsAt));
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [endsAt]);

  if (endsAt === null) return <span className={styles.until}>{t('dealsNoClock')}</span>;
  if (left === null) return null;

  const { days, hours, minutes, seconds } = remainingOf(left);

  return (
    <>
      <span className={styles.until}>{t('dealsEndsIn')}</span>
      {/*
        The clock keeps Latin digits and `dir="ltr"` in both languages. A countdown is a
        fixed-width field that changes every second: in Arabic digits it reflows on every tick,
        and `00:14:59:03` read right to left puts the seconds where the days go. Arabic writes
        times this way too.
      */}
      <time className={styles.clock} dateTime={endsAt} dir="ltr">
        {days}:{hours}:{minutes}:{seconds}
      </time>
    </>
  );
}

import { formatDay, formatMoney, pickText } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useSearchParams } from 'react-router';

import { HOME_PATH } from '@/platform/routing/return-to';
import { useLanguage } from '@/platform/i18n/use-language';
import { tripCancelPath } from '../paths';
import { PayBalanceButton } from '@/portals/client/features/payments';

import type { Trip } from '../api';
import styles from './trip-page.module.css';

/**
 * One trip, as the confirmation email's *"Open my trip"* button opens it (`UC-B10`, `TP-49`).
 *
 * Everything on it comes from the API, the money included: `outstandingMinor` is the server's own
 * figure from the one rule that decides it, never `total - paid` worked out here. The frontend
 * does not decide money.
 *
 * **There is no tab bar yet, and that is `D44`'s line held.** This is the second page behind the
 * guard; a shell with tabs leading to pages nobody has built is navigation to empty rooms. The
 * way back is one link to the dashboard.
 */
export function TripPage() {
  const trip = useLoaderData<Trip | null>();
  const [params] = useSearchParams();
  const { t } = useTranslation();
  const language = useLanguage();
  const day = (iso: string) => formatDay(iso, language, 'full');
  const money = (minor: number) => formatMoney(minor, trip?.currency ?? 'USD', language);

  if (trip === null) {
    return (
      <main className={styles.page}>
        <h1 className={styles.title}>{t('trip.missingTitle')}</h1>
        <p className={styles.missing}>{t('trip.missingBody')}</p>
        <Link className={styles.back} to={HOME_PATH}>
          {t('trip.back')}
        </Link>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.ref}>{trip.ref}</p>
        <h1 className={styles.title}>{pickText(trip.programmeTitle, language)}</h1>
        <p className={styles.status}>{t(`trip.status.${trip.status}`)}</p>
      </header>

      <section className={styles.section} aria-labelledby="trip-when">
        <h2 className={styles.heading} id="trip-when">
          {t('trip.whenHeading')}
        </h2>
        <p className={styles.dates}>
          {t('trip.dates', { from: day(trip.startDate), to: day(trip.endDate) })}
        </p>
      </section>

      <section className={styles.section} aria-labelledby="trip-who">
        <h2 className={styles.heading} id="trip-who">
          {t('trip.whoHeading')}
        </h2>
        <ul className={styles.travellers}>
          {trip.travellers.map((traveller, index) => (
            // The list is the party as it was entered and holds no id of its own, so the index is
            // the only stable key there is — and it is stable, because nothing here reorders it.
            <li className={styles.traveller} key={`${traveller.fullName}-${String(index)}`}>
              <span className={styles.travellerName}>{traveller.fullName}</span>
              <span className={styles.travellerAge}>{t(`trip.ageGroup.${traveller.ageGroup}`)}</span>
            </li>
          ))}
        </ul>
        {trip.singleRooms > 0 && (
          <p className={styles.rooms}>
            {/* Two keys and a ternary, not i18next's `count`: "1 single rooms" is the fault
                `TP-47` found on a live page, and the plural of a noun is not a number format.
                Arabic's dual is still not handled — `2` wants غرفتان — which is ICU plural
                syntax and a change to the catalogue guard, so it is written down and not done. */}
            {trip.singleRooms === 1
              ? t('trip.singleRoomsOne')
              : t('trip.singleRoomsMany', { rooms: trip.singleRooms })}
          </p>
        )}
      </section>

      {trip.addons.length > 0 && (
        <section className={styles.section} aria-labelledby="trip-extras">
          <h2 className={styles.heading} id="trip-extras">
            {t('trip.extrasHeading')}
          </h2>
          <ul className={styles.extras}>
            {trip.addons.map((addon) => (
              <li className={styles.extra} key={addon.code}>
                <span className={styles.extraName}>
                  {pickText(addon.name, language)}
                  {addon.onDate !== null && (
                    <span className={styles.extraDate}>{formatDay(addon.onDate, language, 'day')}</span>
                  )}
                </span>
                <span className={styles.extraPrice}>{money(addon.totalMinor)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.section} aria-labelledby="trip-money">
        <h2 className={styles.heading} id="trip-money">
          {t('trip.moneyHeading')}
        </h2>
        <dl className={styles.money}>
          <div className={styles.moneyRow}>
            <dt className={styles.moneyLabel}>{t('trip.total')}</dt>
            <dd className={styles.moneyValue}>{money(trip.totalMinor)}</dd>
          </div>
          <div className={styles.moneyRow}>
            <dt className={styles.moneyLabel}>{t('trip.paid')}</dt>
            <dd className={styles.moneyValue}>{money(trip.paidMinor)}</dd>
          </div>
          <div className={styles.moneyRow}>
            <dt className={styles.moneyLabel}>{t('trip.owed')}</dt>
            <dd className={styles.moneyOwed}>{money(trip.outstandingMinor)}</dd>
          </div>
        </dl>
        {trip.outstandingMinor > 0 && trip.balanceDueOn !== null && (
          <p className={styles.due}>{t('trip.dueOn', { day: day(trip.balanceDueOn) })}</p>
        )}
        {trip.outstandingMinor === 0 && <p className={styles.settled}>{t('trip.settled')}</p>}

        {/* Back from the provider. `?paying=1` is a **hint to wait**, never a claim that anything
            was paid: Paymob's own documentation says not to believe the browser redirect, and
            anybody can open this address with anything on it. The figures above are what
            `GET /trips/:ref` said, so if the webhook has already landed this notice sits over a
            trip that correctly reads as settled — which is why it says *confirming*, not
            *received*. It is drawn only while something is still owed. */}
        {params.get('paying') !== null && trip.outstandingMinor > 0 && (
          <div className={styles.confirming} role="status">
            <p className={styles.confirmingTitle}>{t('pay.confirmingTitle')}</p>
            <p className={styles.confirmingBody}>{t('pay.confirmingBody')}</p>
          </div>
        )}

        <PayBalanceButton
          amountMinor={trip.outstandingMinor}
          bookingRef={trip.ref}
          currency={trip.currency}
        />
      </section>

      {/* The server decides whether cancelling is offered, so this page never compares its own
          dates (UC-B13, criterion 4). A trip that has started, or one already cancelled, shows
          no link at all — and the route refuses it anyway, whatever is drawn here. */}
      {trip.canCancel && (
        <Link className={styles.cancel} to={tripCancelPath(trip.ref)}>
          {t('trip.cancel')}
        </Link>
      )}

      <Link className={styles.back} to={HOME_PATH}>
        {t('trip.back')}
      </Link>
    </main>
  );
}

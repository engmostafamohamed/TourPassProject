import { formatCairoDay, formatDay, formatMoney, formatNumber, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';

import type { ProgrammeQuote } from '../api';
import { partyText } from '../travellers-text';
import styles from './price-panel.module.css';

/** Just enough of `useTranslations` to name a message and fill its holes. */
type Translate = (key: string, values?: Record<string, string>) => string;

/**
 * What the trip costs, as the API worked it out.
 *
 * Every figure here arrives from `/programmes/:slug/quote`; none is calculated in the browser
 * (D7), and since `TP-39` it arrives already converted into the currency the visitor is
 * reading — the panel never sees a rate. The panel shows the reasons as well as the total,
 * because a price that changed without saying why is the one a visitor writes in to ask about.
 */
export function PricePanel({ quote }: { quote: ProgrammeQuote }) {
  const locale = useLocale() as Language;
  const t = useTranslations('pricing');
  const saved = quote.beforeDiscountMinor - quote.totalMinor;
  const why = reasons(quote, locale, t);

  return (
    <section className={styles.panel} aria-labelledby="price-heading">
      <h2 id="price-heading" className={styles.heading}>
        {t('heading')}
      </h2>

      <p className={styles.who}>
        {partyText(quote, locale, t)}
        {' · '}
        {quote.date ? t('departingOn', { date: formatDay(quote.date, locale, 'full') }) : t('standardNoDate')}
      </p>

      <p className={styles.total}>
        <span className={styles.amount}>{formatMoney(quote.totalMinor, quote.currency, locale)}</span>
        {saved > 0 && (
          <>
            <s className={styles.was}>{formatMoney(quote.beforeDiscountMinor, quote.currency, locale)}</s>
            <span className={styles.saved}>
              {t('youSave', { amount: formatMoney(saved, quote.currency, locale) })}
            </span>
          </>
        )}
      </p>

      {why.length > 0 && (
        <ul className={styles.reasons}>
          {why.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      <dl className={styles.lines}>
        <div className={styles.line}>
          <dt>
            {quote.perVehicle
              ? quote.vehicles === 1
                ? t('vehiclesOne')
                : t('vehiclesMany', { count: formatNumber(quote.vehicles, locale) })
              : t('trip')}
          </dt>
          <dd>{formatMoney(quote.tripMinor, quote.currency, locale)}</dd>
        </div>

        {quote.singleSupplementMinor > 0 && (
          <div className={styles.line}>
            <dt>
              {quote.singleRooms === 1
                ? t('singleRoomsOne')
                : t('singleRoomsMany', { count: formatNumber(quote.singleRooms, locale) })}
            </dt>
            <dd>{formatMoney(quote.singleSupplementMinor, quote.currency, locale)}</dd>
          </div>
        )}

        <div className={`${styles.line} ${styles.deposit}`}>
          <dt>{t('payNow', { pct: formatNumber(quote.depositPct, locale) })}</dt>
          <dd>{formatMoney(quote.depositMinor, quote.currency, locale)}</dd>
        </div>

        <div className={styles.line}>
          <dt>
            {quote.balanceDueNow
              ? t('restDueNow')
              : quote.balanceDueOn
                ? t('restDueOn', { date: formatDay(quote.balanceDueOn, locale, 'full') })
                : t('restDueBefore')}
          </dt>
          <dd>{formatMoney(quote.balanceMinor, quote.currency, locale)}</dd>
        </div>
      </dl>

      {quote.perVehicle && (
        <p className={styles.note}>
          {t('perVehicleNote', { amount: formatMoney(quote.adultMinor, quote.currency, locale) })}
        </p>
      )}

      {quote.deal && (
        <p className={styles.note}>
          {[
            t('dealOff', { pct: formatNumber(quote.deal.offPct, locale) }),
            quote.deal.seatsLeft === null
              ? null
              : t('dealSeatsLeft', { count: formatNumber(quote.deal.seatsLeft, locale) }),
            quote.deal.endsAt === null
              ? null
              : t('dealEnds', { date: formatCairoDay(quote.deal.endsAt, locale, 'dayMonth') }),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </section>
  );
}

/** The wording the prototype uses for each rule, so a visitor is told why a number moved. */
function reasons(quote: ProgrammeQuote, locale: Language, t: Translate): string[] {
  const lines: string[] = [];
  const pct = (n: number): string => formatNumber(n, locale);

  if (quote.seasonPct > 0) lines.push(t('highSeason', { pct: pct(quote.seasonPct) }));
  if (quote.seasonPct < 0) lines.push(t('lowSeason', { pct: pct(quote.seasonPct) }));
  if (quote.tierPct > 0) {
    lines.push(t('groupTier', { pax: pct(quote.pax), pct: pct(quote.tierPct) }));
  }
  if (quote.dealOffPct > 0) lines.push(t('deal', { pct: pct(quote.dealOffPct) }));

  return lines;
}

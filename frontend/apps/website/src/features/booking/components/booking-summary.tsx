import { formatDay, formatMoney, formatNumber, pickText, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';

import { partyParts, type ProgrammeAddon, type ProgrammeQuote } from '../../programmes';
import type { Group } from '../group';
import { VoucherField } from './voucher-field';
import styles from './booking-summary.module.css';

/** Just enough of `useTranslations` to name a message and fill its holes. */
type Translate = (key: string, values?: Record<string, string>) => string;

/**
 * "2 adults · 1 child · 1 baby", in the prototype's own words.
 *
 * Joined with the prototype's middle dot rather than by `Intl.ListFormat`, which is what the
 * price panel uses: this is a summary column where each part is read on its own, and the dot is
 * the separator the prototype draws there. It reads the same way round in Arabic.
 *
 * The counting itself is `partyParts`, shared with the price panel, and its messages are in the
 * `pricing` namespace — which is the bug this replaced: a second copy here asked `booking` for
 * them and the page printed `booking.adultsMany` instead of "2 adults".
 */
function who(group: Group, locale: Language, t: Translate): string {
  return partyParts(group, locale, t).join(' · ');
}

/**
 * What is being booked and what it costs, beside the choices.
 *
 * **Not one figure on it is worked out here.** The total, the deposit and the day the balance
 * falls due all come from the quote the server answered with (`D7`), so what a visitor reads is
 * what the booking will charge. While a new quote is on its way the old numbers stay on screen,
 * dimmed: blanking them would make every click flash, and a stale price for a moment is easier
 * to understand than no price at all.
 */
export function BookingSummary({
  quote,
  group,
  date,
  addons,
  stale,
  failed,
  canContinue,
  canGoBack,
  onContinue,
  onBack,
  hint,
  note,
  continueLabel,
  onVoucher,
}: {
  quote: ProgrammeQuote;
  group: Group;
  /** Empty until a departure is chosen. */
  date: string;
  /** The catalogue, for turning a priced line's code into the name a visitor chose. */
  addons: readonly ProgrammeAddon[];
  stale: boolean;
  failed: boolean;
  canContinue: boolean;
  canGoBack: boolean;
  onContinue: () => void;
  onBack: () => void;
  /** Why "Continue" is closed, when it is. */
  hint: string | null;
  /** Anything else this step has to say — a refusal from the server, most often. */
  note: string | null;
  /** What the button says. Step three writes, so "Continue" would undersell it. */
  continueLabel: string;
  /** Apply a voucher code. The page asks the server what it is worth; nothing is decided here. */
  onVoucher: (code: string) => void;
}) {
  const locale = useLocale() as Language;
  const t = useTranslations('booking');
  // The party is counted out of `pricing`, where the price panel reads the same eight messages.
  const tPricing = useTranslations('pricing');
  const nameOf = (code: string): string => {
    const name = addons.find((addon) => addon.code === code)?.name;

    return name ? pickText(name, locale) : code;
  };

  return (
    <aside className={styles.summary} aria-label={t('summaryHeading')}>
      <h2 className={styles.heading}>{t('summaryHeading')}</h2>

      <dl className={stale ? `${styles.lines} ${styles.stale}` : styles.lines} aria-busy={stale}>
        <div className={styles.line}>
          <dt>{t('departure')}</dt>
          <dd>{date === '' ? t('notChosenYet') : formatDay(date, locale, 'long')}</dd>
        </div>

        <div className={styles.line}>
          <dt>{t('travellers')}</dt>
          <dd>{who(group, locale, tPricing)}</dd>
        </div>

        {quote.addons.map((line) => (
          <div className={`${styles.line} ${styles.addon}`} key={line.code}>
            <dt>
              {nameOf(line.code)}
              {line.qty > 1 || line.days > 1 ? (
                <span className={styles.lineNote}> × {formatNumber(line.qty * line.days, locale)}</span>
              ) : null}
            </dt>
            <dd>{formatMoney(line.totalMinor, quote.currency, locale)}</dd>
          </div>
        ))}

        {quote.voucher?.applied === true ? (
          <div className={`${styles.line} ${styles.saved}`}>
            <dt>
              {t('voucherLabel')} <span className={styles.code}>{quote.voucher.code}</span>
            </dt>
            <dd>−{formatMoney(quote.voucher.discountMinor, quote.currency, locale)}</dd>
          </div>
        ) : null}

        <div className={`${styles.line} ${styles.total}`}>
          <dt>{t('total')}</dt>
          <dd>{formatMoney(quote.totalMinor, quote.currency, locale)}</dd>
        </div>

        <div className={styles.line}>
          <dt>{t('dueToday')}</dt>
          <dd>
            {formatMoney(quote.depositMinor, quote.currency, locale)}
            <span className={styles.lineNote}>
              {' · '}
              {t('depositPctNote', { pct: formatNumber(quote.depositPct, locale) })}
            </span>
          </dd>
        </div>

        {quote.balanceMinor > 0 ? (
          <div className={styles.line}>
            <dt>{t('rest')}</dt>
            <dd>
              {formatMoney(quote.balanceMinor, quote.currency, locale)}
              <span className={styles.lineNote}>
                {' · '}
                {quote.balanceDueNow
                  ? t('dueWithDeposit')
                  : quote.balanceDueOn === null
                    ? t('onceDateChosen')
                    : t('byDate', { date: formatDay(quote.balanceDueOn, locale, 'long') })}
              </span>
            </dd>
          </div>
        ) : null}
      </dl>

      <VoucherField voucher={quote.voucher} busy={stale} onApply={onVoucher} />

      {failed ? (
        <p className={styles.error} role="alert">
          {t('priceCheckFailed')}
        </p>
      ) : null}

      <button type="button" className={styles.continue} disabled={!canContinue || stale} onClick={onContinue}>
        {continueLabel}
      </button>

      {canGoBack ? (
        <button type="button" className={styles.back} onClick={onBack}>
          {t('back')}
        </button>
      ) : null}

      {canContinue || hint === null ? null : <p className={styles.hint}>{hint}</p>}
      {note === null ? null : (
        <p className={styles.error} role="alert">
          {note}
        </p>
      )}
    </aside>
  );
}

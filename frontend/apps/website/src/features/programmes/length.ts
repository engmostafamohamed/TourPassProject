import { formatNumber, type Language } from '@tourpass/shared';

/** Just enough of `useTranslations`/`getTranslations` to name a message and fill its holes. */
type Translate = (key: string, values?: Record<string, string>) => string;

/**
 * "4 days, 3 nights", "3 days", or "Day trip".
 *
 * One function, because the card and the page both say it and the project has written down
 * twice what two copies of one rule cost (`seatsFor` in `TP-76`, the photo maps in `TP-452`).
 * It is not concatenation: English needs two plural forms and Arabic needs its own, and a
 * number with a word glued to it cannot carry either.
 */
export function programmeLength(days: number, nights: number, locale: Language, t: Translate): string {
  const d = formatNumber(days, locale);

  if (nights > 0) return t('lengthDaysNights', { days: d, nights: formatNumber(nights, locale) });

  return days === 1 ? t('lengthDayTrip') : t('lengthDays', { days: d });
}

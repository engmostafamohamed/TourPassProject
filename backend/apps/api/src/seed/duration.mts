/**
 * How many days a prototype programme lasts.
 *
 * The prototype writes it as prose — `"11 days"`, `"8 hours"`, `"12 hours"` — and six of the
 * twelve programmes are measured in hours. Until TP-33 the seed read the first number and
 * ignored the unit, so a snorkelling day trip of `"8 hours"` was stored as **8 days and 7
 * nights**, and `"13 hours"` as a thirteen-day tour. Half the catalogue had the wrong length.
 *
 * It survived because `TP-89` was checked by counting rows: twelve programmes is twelve
 * programmes whether the numbers inside them are right or not.
 */

/** Anything measured in hours happens in one day and no nights. */
const HOURS = /hour|hr|ساع/i;
const DAYS = /day|يوم|أيام|ايام/i;

/**
 * Arabic-Indic digits to Western ones. The file holds both — `"8 hours"` in `en.dur` and
 * `"\u0668 \u0633\u0627\u0639\u0627\u062a"` in `ar.dur` — and `\d` matches only the second set's Western twin. The seed
 * reads English today; this is here so reading the Arabic later is not a silent 1.
 */
function westernDigits(text: string): string {
  return text.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

export function daysFrom(duration: string | undefined): number {
  const text = westernDigits((duration ?? '').trim());
  const amount = Number(/\d+/.exec(text)?.[0] ?? '');

  // A duration with no number at all — "Full day", or nothing — is one day.
  if (!Number.isFinite(amount) || amount < 1) return 1;

  if (HOURS.test(text)) return 1;
  if (DAYS.test(text)) return amount;

  // A bare number is days: that is how every multi-day programme in the prototype reads.
  return amount;
}

/** Nights are one fewer than days, and never negative. */
export function nightsFrom(days: number): number {
  return Math.max(days - 1, 0);
}

import { formatList, formatNumber, type Language } from '@tourpass/shared';

/** Just enough of `useTranslations`/`getTranslations` to name a message and fill its holes. */
type Translate = (key: string, values?: Record<string, string>) => string;

/** Who is travelling, as a quote counts them. */
export interface Party {
  adults: number;
  children: number;
  infants: number;
  singleRooms: number;
}

/**
 * Each kind of traveller, counted, in the reader's own language and digits.
 *
 * **One rule, two separators.** The price panel joins these with `Intl.ListFormat` and the
 * booking summary with the prototype's middle dot, so the joining is the caller's and the
 * counting is here. It was written twice — the summary had its own copy — and the copy asked the
 * `booking` namespace for keys that live in `pricing`, so six of its eight were missing and the
 * page printed `booking.adultsMany` where it should have said "2 adults". Two copies of one rule
 * is one copy and one bug.
 *
 * The keys are **written out** rather than built as `` t(`${kind}One`) ``, which is how those six
 * hid: a key assembled at run time is invisible to the compiler and to `messages.spec.ts` alike.
 */
export function partyParts(party: Party, locale: Language, t: Translate): string[] {
  const parts = [count(party.adults, 'adultsOne', 'adultsMany', locale, t)];

  if (party.children > 0) parts.push(count(party.children, 'childrenOne', 'childrenMany', locale, t));
  if (party.infants > 0) parts.push(count(party.infants, 'infantsOne', 'infantsMany', locale, t));
  if (party.singleRooms > 0) parts.push(count(party.singleRooms, 'roomsOne', 'roomsMany', locale, t));

  return parts;
}

/**
 * "2 adults, 1 child and 1 single room", or "بالغان وطفل واحد".
 *
 * Joined by `Intl.ListFormat`, not by `parts.join(', ')`: the separator before the last item is
 * part of the language, and Arabic writes `و` with no comma at all.
 */
export function partyText(party: Party, locale: Language, t: Translate): string {
  return formatList(partyParts(party, locale, t), locale);
}

/** One kind of traveller: "1 child", or "3 children" with the figure in the reader's digits. */
function count(n: number, one: string, many: string, locale: Language, t: Translate): string {
  return n === 1 ? t(one) : t(many, { count: formatNumber(n, locale) });
}

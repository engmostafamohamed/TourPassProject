/**
 * The traveller details the form collects, and the rules it checks before the server does.
 *
 * Every rule here is a **copy of one the API enforces** (`modules/booking/domain/travellers.ts`
 * and `modules/customers/domain/phone.ts`), and it exists only so a visitor is told about a typo
 * without a round trip. The server checks all of it again, and the server's answer is the one
 * that counts — this is a convenience, never a gate (CLAUDE.md: the frontend never decides).
 *
 * **The rules name their message, they do not write it.** `leadMessages` and `phoneMessage`
 * return a key into the `booking` namespace, never a sentence: a rule that carried its own
 * English could never be read in Arabic, and the wording belongs in `messages/`, beside every
 * other word on the page. The wording itself is still the prototype's, out of
 * `design/booking-strings.js`.
 */

export type AgeGroup = 'adult' | 'child' | 'infant';

export interface Traveller {
  fullName: string;
  ageGroup: AgeGroup;
}

export interface Lead {
  fullName: string;
  email: string;
  phone: string;
}

export interface PartyCount {
  adults: number;
  children: number;
  infants: number;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Egypt's four mobile prefixes, after the leading zero. */
const EGYPTIAN_MOBILE = /^1[0125]\d{8}$/;

/**
 * The same widening the API makes, and for the same reason: TourPass sells tours in Egypt to
 * people who do not live in Egypt, so an international number is accepted beside an Egyptian one.
 */
export function phoneMessage(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === '') return 'phoneRequired';

  const digits = trimmed.replace(/\D/g, '');
  const local = digits.startsWith('0020')
    ? digits.slice(4)
    : digits.startsWith('20') && digits.length > 10
      ? digits.slice(2)
      : digits.startsWith('0')
        ? digits.slice(1)
        : digits;

  if (EGYPTIAN_MOBILE.test(local)) return null;

  if (trimmed.startsWith('+') && !digits.startsWith('20')) {
    return digits.length >= 8 && digits.length <= 15 ? null : 'phoneNotANumber';
  }

  return 'phoneEgyptian';
}

/** What is wrong with the lead traveller, field by field, each as a message key. */
export function leadMessages(lead: Lead): { fullName?: string; email?: string; phone?: string } {
  const messages: { fullName?: string; email?: string; phone?: string } = {};

  if (lead.fullName.trim() === '') messages.fullName = 'nameRequired';
  if (!EMAIL.test(lead.email.trim())) messages.email = 'emailRequired';

  const phone = phoneMessage(lead.phone);
  if (phone !== null) messages.phone = phone;

  return messages;
}

/** The index of every traveller still missing a name. */
export function unnamedTravellers(travellers: readonly Traveller[]): number[] {
  return travellers.flatMap((traveller, index) => (traveller.fullName.trim() === '' ? [index] : []));
}

/**
 * The party a form opens with: the lead traveller named, everybody else blank.
 *
 * Blank on purpose. The prototype fills the rest in as "Traveller 2", and a name nobody typed is
 * a name nobody checked — the guide meeting fourteen people at an airport cannot work from it.
 */
export function openingParty(leadName: string, expected: PartyCount): Traveller[] {
  const rest: Traveller[] = [];

  for (let i = 1; i < expected.adults; i += 1) rest.push({ fullName: '', ageGroup: 'adult' });
  for (let i = 0; i < expected.children; i += 1) rest.push({ fullName: '', ageGroup: 'child' });
  for (let i = 0; i < expected.infants; i += 1) rest.push({ fullName: '', ageGroup: 'infant' });

  return expected.adults > 0 ? [{ fullName: leadName, ageGroup: 'adult' }, ...rest] : rest;
}

/** Whether the step may be left: every message cleared and everybody named. */
export function partyIsReady(lead: Lead, travellers: readonly Traveller[]): boolean {
  return Object.keys(leadMessages(lead)).length === 0 && unnamedTravellers(travellers).length === 0;
}

/** "Adult", "Child", "Baby" — the message key for what the row is called beside its name field. */
export const AGE_GROUP_KEY: Record<AgeGroup, string> = {
  adult: 'ageAdult',
  child: 'ageChild',
  infant: 'ageInfant',
};

/**
 * The party after the group changed, keeping the names already typed.
 *
 * Matched by position within each age group, which is the only thing the rows have: an adult who
 * was second stays second. Raising the adults from two to three must not blank the two names
 * somebody has just entered, and lowering it must not shuffle a child's name onto an adult row.
 */
export function keepNames(current: readonly Traveller[], next: readonly Traveller[]): Traveller[] {
  const byGroup = new Map<string, string[]>();

  for (const traveller of current) {
    const names = byGroup.get(traveller.ageGroup) ?? [];
    names.push(traveller.fullName);
    byGroup.set(traveller.ageGroup, names);
  }

  return next.map((traveller) => ({
    ...traveller,
    fullName: byGroup.get(traveller.ageGroup)?.shift() ?? '',
  }));
}

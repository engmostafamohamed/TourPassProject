/**
 * Who is actually travelling, and what has to be known about each of them.
 *
 * **The prototype does not ask this.** `tourpass-booking.html` collects the lead traveller's
 * name, email and mobile, then fills the rest of the party in by itself:
 * `k === 0 ? customer.name : 'Traveller ' + (k + 1)`. `UC-B04`'s second acceptance criterion asks
 * for each traveller's full name and age group, so this is designed rather than ported — and the
 * reason the criterion is right is that a guide meeting fourteen people at an airport cannot work
 * from a list that says "Traveller 7".
 *
 * `booking_travellers` has had `full_name` and `age_group` as **required** columns since `TP-88`,
 * so the schema has always expected what the prototype never collected.
 *
 * Passports are deliberately not here. `BookingTraveller.documentId` is nullable, the column is
 * encrypted (`CLAUDE.md`, Law 151 of 2020), and asking for a passport number before anyone has
 * paid collects the most sensitive thing on the form for a booking that may never happen.
 */

import type { FieldProblem } from '@tourpass/shared';

export type AgeGroup = 'adult' | 'child' | 'infant';

export const AGE_GROUPS: readonly AgeGroup[] = ['adult', 'child', 'infant'];

export interface Traveller {
  fullName: string;
  ageGroup: AgeGroup;
}

/** Who the booking is made by, and the only person TourPass has a way of reaching. */
export interface LeadTraveller {
  fullName: string;
  email: string;
  phone: string;
}

/**
 * How many seats a party takes.
 *
 * **Adults and children, never infants** — a baby travels on a lap.
 *
 * A child is counted even on a programme that charges nothing for one. The quote zeroes an
 * unpriced child (`payingChildren` in `pricing/domain/rules/child.ts`, `D43`), and for the money
 * that is right: it is what the prototype charges and what the 242 golden rows assert. For the
 * **seat** it is wrong, and the founder settled it on 2026-12-21 — an unpaid child still sits
 * somewhere (`D48`). A booking that reserved no seat for them puts a family on a coach with
 * nowhere to put half of it, and the manifest the guide reads at the airport already lists them:
 * `booking_travellers` carries one row per traveller, children included.
 *
 * So the price counts charged heads and the coach counts bodies, and they are different
 * questions asked of the same party. `quote.pax` answers the first and is not an answer to the
 * second — taking seats with it is the defect `TP-453` exists for.
 *
 * `frontend/apps/website/src/features/booking/group.ts` has had a `seatsFor` saying exactly this
 * since `TP-42`, which is why the website asked for the right number of seats all along and the
 * API gave it the wrong one. Two copies of a rule are one copy and one bug; this is the copy the
 * API holds, and the only thing allowed to decide how many seats leave a departure.
 */
export function seatsFor(party: { adults: number; children: number }): number {
  return Math.max(party.adults, 0) + Math.max(party.children, 0);
}

export type TravellerProblem =
  | 'lead_name_missing'
  | 'lead_email_invalid'
  | 'traveller_name_missing'
  | 'party_size_wrong'
  | 'age_groups_do_not_match';

/**
 * A name somebody could be called by.
 *
 * One character is enough. Not two words, not letters only: "Ng" is a surname, and a rule
 * demanding a space would refuse people who have one name — this field exists so a guide can
 * greet the right person, and the person is the authority on their own name.
 */
const hasName = (value: string): boolean => value.trim().length > 0;

/**
 * The shape of an address, and nothing about whether it exists.
 *
 * Deliberately simple: something, an `@`, something, a dot, two more characters. The prototype's
 * own test, and the most any regular expression should claim. Whether the address receives mail
 * is answered by sending to it, not by matching it (`TP-53`).
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * What is wrong with the lead traveller, or null.
 *
 * The phone is **not** checked here: `modules/customers`'s `phoneProblem` owns that rule, because
 * the same number has to match an existing account and two opinions about what a number is would
 * be two different answers to the same question.
 */
export function leadTravellerProblem(lead: LeadTraveller): TravellerProblem | null {
  if (!hasName(lead.fullName)) return 'lead_name_missing';
  if (!EMAIL.test(lead.email.trim())) return 'lead_email_invalid';

  return null;
}

/** How many of each age group a party holds. */
export interface PartyCount {
  adults: number;
  children: number;
  infants: number;
}

/**
 * What is wrong with the party, or null.
 *
 * Two things, and the second is the one worth having. A list of the right *length* that holds
 * three adults where the quote priced two adults and a child has been priced wrongly, and nothing
 * further down would notice: the seats add up, the money does not. Checked here so the booking
 * cannot be made against a quote it does not match (`D7`, and `TP-369`'s stored quote).
 *
 * Infants are counted. They take no seat and pay nothing, but the airline, the hotel and the
 * guide all need to know a baby is coming.
 */
export function partyProblem(
  travellers: readonly Traveller[],
  expected: PartyCount,
): TravellerProblem | null {
  const total = expected.adults + expected.children + expected.infants;
  if (travellers.length !== total) return 'party_size_wrong';

  if (travellers.some((traveller) => !hasName(traveller.fullName))) return 'traveller_name_missing';

  const counted = countByAgeGroup(travellers);
  if (
    counted.adults !== expected.adults ||
    counted.children !== expected.children ||
    counted.infants !== expected.infants
  ) {
    return 'age_groups_do_not_match';
  }

  return null;
}

/**
 * The same problem as the one shape an error names an input with (`D51`).
 *
 * **The path lives here, beside the rule, because the rule is what knows which field it is
 * about.** `create-booking.command.ts` only knows it was handed a reason code, and a command that
 * decided `lead_email_invalid` means `lead.email` would be a second opinion about a rule it does
 * not own — the same two-copies fault this project has now recorded five times.
 *
 * The switch carries no `default` on purpose: a seventh `TravellerProblem` fails to compile here
 * rather than reaching a client as a field problem with no field.
 */
export function travellerFieldProblem(problem: TravellerProblem): FieldProblem {
  switch (problem) {
    case 'lead_name_missing':
      return { path: 'lead.fullName', reason: problem, message: 'The lead traveller needs a name.' };
    case 'lead_email_invalid':
      return { path: 'lead.email', reason: problem, message: 'That is not an email address.' };
    case 'traveller_name_missing':
      return { path: 'travellers', reason: problem, message: 'Every traveller needs a name.' };
    case 'party_size_wrong':
      return {
        path: 'travellers',
        reason: problem,
        message: 'The list of travellers is not the size this booking asks for.',
      };
    case 'age_groups_do_not_match':
      return {
        path: 'travellers',
        reason: problem,
        message: 'The age groups do not match the adults, children and infants asked for.',
      };
  }
}

export function countByAgeGroup(travellers: readonly Traveller[]): PartyCount {
  return {
    adults: travellers.filter((traveller) => traveller.ageGroup === 'adult').length,
    children: travellers.filter((traveller) => traveller.ageGroup === 'child').length,
    infants: travellers.filter((traveller) => traveller.ageGroup === 'infant').length,
  };
}

/**
 * The party a form opens with: the lead traveller first, then a blank row for everybody else.
 *
 * The lead is traveller one and is always an adult — somebody has to be able to accept the terms
 * and take the phone call. The rest are blank on purpose: a prefilled "Traveller 2" is exactly
 * what the prototype shipped, and a name nobody typed is a name nobody checked.
 */
export function openingParty(lead: { fullName: string }, expected: PartyCount): Traveller[] {
  const rest: Traveller[] = [];

  for (let i = 1; i < expected.adults; i += 1) rest.push({ fullName: '', ageGroup: 'adult' });
  for (let i = 0; i < expected.children; i += 1) rest.push({ fullName: '', ageGroup: 'child' });
  for (let i = 0; i < expected.infants; i += 1) rest.push({ fullName: '', ageGroup: 'infant' });

  return expected.adults > 0
    ? [{ fullName: lead.fullName, ageGroup: 'adult' }, ...rest]
    : // A party of children with no adult is not something the form can offer, but the quote
      // allows `adults=0`, so this returns the blanks rather than inventing an adult.
      rest;
}

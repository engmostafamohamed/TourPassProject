/**
 * What a programme must say about itself, and when.
 *
 * **A draft only needs its English title.** That is the prototype's own rule, written in its own
 * comment above `peErrors(f, full)` in `design/tourpass-admin.html` — *"what is missing, by tab:
 * a draft only needs its English title"* — and it is the whole of `UC-S02`'s first criterion. A
 * programme is written over days by several people: a planner starts it from a phone call, a
 * content editor writes the Arabic, somebody else prices it. A wizard that demanded the price,
 * the cities, the itinerary and both languages before it would save anything would be a wizard
 * nobody could use, and the work would live in a spreadsheet until it was finished.
 *
 * The fuller list — cities, duration, a blurb, days, a price above zero — is what the prototype
 * checks when `full` is true, which is when it **publishes**. That is `UC-S07`'s ready-to-publish
 * list and `TP-60`'s story, and it is deliberately not here: a draft that fails it is not a
 * broken draft, it is an unfinished one, and the difference is the point.
 *
 * ## What is checked at every save, then
 *
 * Only the things that are wrong at any stage — two numbers that contradict each other. A bound
 * on one field (a price that is not negative, a percentage inside 0–100) belongs in the request
 * schema, where it is also published in the contract; `D51`'s own finding was that a DTO bound
 * shadows a domain rule that repeats it, leaving the domain's half unreachable and untested. So
 * the rules here are the ones **no single field's schema can see**.
 */
import { type FieldProblem, fieldProblem } from '@tourpass/shared';

/** The fields of a programme these rules read. Nothing else, so it stays testable. */
export interface ProgrammeBasics {
  /** Both languages. Arabic may be empty in a draft; English may not, at any stage. */
  title: { en: string; ar: string };
  days: number;
  nights: number;
  /**
   * How many days before the start date the balance falls due, **already resolved** against the
   * company's figure (`D72`): a programme may store null for either of the two below, and a check
   * made on the stored nulls would pass a form that reminds somebody a fortnight too early.
   */
  balanceDueDays: number;
  /** How many days before *that* the traveller is reminded. Resolved, for the same reason. */
  reminderDays: number;
}

/**
 * The first thing wrong with these basics, or `null`.
 *
 * One problem rather than a list, in the order a person would fix them: the title first, because
 * a programme with no name is one nothing else can be said about.
 */
export function basicsProblem(basics: ProgrammeBasics): FieldProblem | null {
  if (basics.title.en.trim().length === 0) {
    return {
      path: 'title.en',
      reason: 'required',
      message: 'A programme needs an English title, even as a draft.',
    };
  }

  // A five-day trip has four nights, or five when the first night is included. Nothing else is a
  // length: six nights in five days is a typo, and three is a night somebody has lost. The seed
  // writes `days - 1` for all twelve programmes, so this refuses nothing that exists — and the
  // defect it is really for is `TP-33`'s, where `"8 hours"` was stored as 8 days and 7 nights
  // and twelve programmes was still twelve programmes.
  if (basics.nights < basics.days - 1 || basics.nights > basics.days) {
    return {
      path: 'nights',
      reason: 'not_a_length',
      message: `A ${String(basics.days)}-day programme has ${String(basics.days - 1)} or ${String(basics.days)} nights.`,
    };
  }

  // The reminder goes out `reminderDays` before the balance falls due, and the balance falls due
  // `balanceDueDays` before the trip. Reminding somebody earlier than the balance window opens is
  // a reminder sent before the booking it is about could exist — `send-balance-reminders` would
  // find nothing, every night, and nobody would be asked for the money.
  if (basics.reminderDays > basics.balanceDueDays) {
    return {
      path: 'reminderDays',
      reason: 'before_balance',
      message: 'The reminder cannot go out before the balance falls due.',
    };
  }

  return null;
}

/** The same problem as `details` for a refusal, in `D51`'s one shape. */
export const basicsRefusal = (problem: FieldProblem): { fields: FieldProblem[] } =>
  fieldProblem(problem.path, problem.reason, problem.message);

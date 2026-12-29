/**
 * What a programme promises, beyond its price — `UC-S03`, criterion 3.
 *
 * `programmes.policy` is one `jsonb` column, and its schema comment has named five keys since
 * `TP-88`: *meeting, pickups, bring, faq, cancellation*. The prototype's own Info tab
 * (`peInfoVals` in `design/tourpass-admin.html`) carries eighteen, so the shape here is that
 * tab's, which is where the data actually comes from.
 *
 * ## `freeH` and `rules` are not ours to rename
 *
 * They are the cancellation policy, and **two things already read them**:
 * `catalog/domain/booking-terms.ts` turns them into a booking's `policySnapshot` (`D7`), and
 * `booking/domain/cancellation-policy.ts` computes a refund from that snapshot (`D59`). Both have
 * been shipped and tested since `TP-34` and `TP-52` against a column that **no screen has ever
 * written** — all twelve seeded programmes carry `policy: {}`, so every refund today is the
 * 24-hour default.
 *
 * This is the screen that finally puts data behind that rule, which makes the spelling a hard
 * constraint rather than a choice: a policies editor that stored `freeHours` and `tiers` would
 * type-check, pass its own tests, and silently refund nobody. `booking-terms.ts`'s own comment
 * already claims *"the admin already enforces these bounds on the way in"* — a sentence that has
 * been describing something that did not exist, and is true from here.
 *
 * ## The two cancellation rules are alternatives
 *
 * `D59`: the free window **or** the highest tier still met, never both. A window of 24 hours puts
 * every tier permanently out of reach, so a programme that wants tiered refunds sets a small
 * window — or nought, which means no free window at all. That is a thing the editor has to be
 * able to say, so nought is a value and not an absence.
 */
import { fieldProblem, type FieldProblem, translatedOf } from '@tourpass/shared';

/** The hours in four weeks. A window longer than the time most people book ahead is a mistake. */
export const MAX_FREE_CANCELLATION_HOURS = 672;

/** More tiers than this is a policy nobody can read, let alone a traveller. */
export const MAX_REFUND_TIERS = 8;

/** How many languages a guide may be listed as speaking, and how long a list may be. */
export const MAX_POLICY_LIST = 20;

/** The prototype's own three, from `peInfoVals`'s `levels` chips. */
export const TRIP_LEVELS = ['easy', 'moderate', 'hard'] as const;

export type TripLevel = (typeof TRIP_LEVELS)[number];

/** The prototype's own two, from its `styles` chips. */
export const TRIP_STYLES = ['shared', 'private'] as const;

export type TripStyle = (typeof TRIP_STYLES)[number];

/**
 * Where a city's travellers are collected, and when.
 *
 * A type alias and not an interface, for the reason `BookingTerms` gives and `ProgrammePolicy`
 * repeats: this is nested inside a value written to a `jsonb` column, and Prisma's
 * `InputJsonValue` wants an implicit index signature — which TypeScript gives a type alias and
 * withholds from an interface, because an interface can be augmented later and so has no closed
 * set of keys. Tidying either of these back into an `interface` fails the build in
 * `save-policies.command.ts`, which is how this was found.
 */
export type Pickup = {
  /** A city, by slug. */
  citySlug: string;
  text: { en: string; ar: string };
  /** `HH:MM`, or null. */
  time: string | null;
};

/** As `Pickup`: an alias, because it is nested inside what the `jsonb` column stores. */
export type FaqEntry = {
  question: { en: string; ar: string };
  answer: { en: string; ar: string };
};

/**
 * The policy as the editor sends it, and as the column stores it.
 *
 * A type alias rather than an interface, for the reason `BookingTerms` gives: this goes into a
 * `jsonb` column and Prisma's `InputJsonValue` wants an implicit index signature, which
 * TypeScript gives an alias and withholds from an interface.
 */
export type ProgrammePolicy = {
  /** Cancel free up to this many hours before departure. 0 means no free window (`D59`). */
  freeH: number;
  /** What comes back outside the window: at least `days` before departure gives `pct` back. */
  rules: { days: number; pct: number }[];
  /** A sentence about the policy, shown under it. */
  noteEn: string;
  noteAr: string;
  /** Where the trip starts and ends, and how to reach it. */
  meetEn: string;
  meetAr: string;
  endEn: string;
  endAr: string;
  accessEn: string;
  accessAr: string;
  seasonEn: string;
  seasonAr: string;
  /** Whether travellers are collected from their hotels at all. */
  pickup: boolean;
  pickups: Pickup[];
  /** `HH:MM`, the hour the trip starts, or null. */
  start: string | null;
  style: TripStyle;
  level: TripLevel;
  /** Language codes the guide speaks. */
  langs: string[];
  /** A guide, by id, or null for whoever is free. */
  guideId: string | null;
  groupMax: number | null;
  minAge: number | null;
  bringEn: string[];
  bringAr: string[];
  faq: FaqEntry[];
};

/** 24-hour clock, as on a day of the itinerary. */
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/u;

/**
 * The policy a programme has if it has set none.
 *
 * `freeH` is 24 because `progx.policy()` in the prototype falls back to 24 hours, which is also
 * what `booking-terms.ts` has been handing every booking since `TP-34`. The two numbers must stay
 * equal: this one is what the editor shows a programme that has never been saved, and that one is
 * what a booking of it actually agrees to, so a difference between them is an editor showing a
 * promise the product does not make. `policies.spec.ts` asserts they match.
 */
export const DEFAULT_POLICY: ProgrammePolicy = {
  freeH: 24,
  rules: [],
  noteEn: '',
  noteAr: '',
  meetEn: '',
  meetAr: '',
  endEn: '',
  endAr: '',
  accessEn: '',
  accessAr: '',
  seasonEn: '',
  seasonAr: '',
  pickup: false,
  pickups: [],
  start: null,
  style: 'shared',
  level: 'easy',
  langs: [],
  guideId: null,
  groupMax: null,
  minAge: null,
  bringEn: [],
  bringAr: [],
  faq: [],
};

/**
 * The policy as the column holds it, read defensively.
 *
 * `programmes.policy` is `jsonb` with no shape behind it and a default of `{}`, so every field is
 * checked rather than trusted — the fault this repository has shipped five times, each time
 * because a *type* promised the data was there (`TP-33`, `TP-440`, `TP-43`, `TP-46`, `TP-54`).
 * Anything unreadable falls back to the default rather than throwing: a policy somebody wrote by
 * hand or a migration half-filled must still open in the editor, or the one screen that could
 * repair it is the one screen that refuses to load.
 */
export function policyOf(value: unknown): ProgrammePolicy {
  if (typeof value !== 'object' || value === null) return DEFAULT_POLICY;

  const row = value as Record<string, unknown>;
  const text = (key: string): string => (typeof row[key] === 'string' ? (row[key] as string) : '');
  const time = (key: string): string | null =>
    typeof row[key] === 'string' && TIME.test(row[key] as string) ? (row[key] as string) : null;
  const count = (key: string): number | null =>
    typeof row[key] === 'number' && Number.isFinite(row[key]) ? (row[key] as number) : null;
  const words = (key: string): string[] =>
    Array.isArray(row[key])
      ? (row[key] as unknown[]).filter((item): item is string => typeof item === 'string')
      : [];

  return {
    freeH: count('freeH') ?? DEFAULT_POLICY.freeH,
    rules: Array.isArray(row.rules)
      ? (row.rules as unknown[])
          .filter(
            (rule): rule is { days: number; pct: number } =>
              typeof rule === 'object' &&
              rule !== null &&
              typeof (rule as { days: unknown }).days === 'number' &&
              typeof (rule as { pct: unknown }).pct === 'number',
          )
          .map((rule) => ({ days: rule.days, pct: rule.pct }))
      : [],
    noteEn: text('noteEn'),
    noteAr: text('noteAr'),
    meetEn: text('meetEn'),
    meetAr: text('meetAr'),
    endEn: text('endEn'),
    endAr: text('endAr'),
    accessEn: text('accessEn'),
    accessAr: text('accessAr'),
    seasonEn: text('seasonEn'),
    seasonAr: text('seasonAr'),
    pickup: row.pickup === true,
    pickups: Array.isArray(row.pickups) ? (row.pickups as unknown[]).flatMap(pickupOf) : [],
    start: time('start'),
    style: isOneOf(row.style, TRIP_STYLES) ? row.style : DEFAULT_POLICY.style,
    level: isOneOf(row.level, TRIP_LEVELS) ? row.level : DEFAULT_POLICY.level,
    langs: words('langs'),
    guideId: typeof row.guideId === 'string' ? row.guideId : null,
    groupMax: count('groupMax'),
    minAge: count('minAge'),
    bringEn: words('bringEn'),
    bringAr: words('bringAr'),
    faq: Array.isArray(row.faq) ? (row.faq as unknown[]).flatMap(faqOf) : [],
  };
}

function pickupOf(value: unknown): Pickup[] {
  if (typeof value !== 'object' || value === null) return [];

  const row = value as Record<string, unknown>;

  if (typeof row.citySlug !== 'string') return [];

  return [
    {
      citySlug: row.citySlug,
      text: translatedOf(row.text),
      time: typeof row.time === 'string' && TIME.test(row.time) ? row.time : null,
    },
  ];
}

function faqOf(value: unknown): FaqEntry[] {
  if (typeof value !== 'object' || value === null) return [];

  const row = value as Record<string, unknown>;

  return [{ question: translatedOf(row.question), answer: translatedOf(row.answer) }];
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

/** Why a policy will not save. */
export type PolicyProblem =
  | 'free_window_negative'
  | 'free_window_too_long'
  | 'tier_days_negative'
  | 'tier_pct_out_of_range'
  | 'too_many_tiers'
  | 'duplicate_tier'
  | 'bad_start_time'
  | 'bad_pickup_time'
  | 'group_max_not_positive'
  | 'min_age_negative'
  | 'list_too_long'
  | 'answer_without_question';

const POLICY_MESSAGES: Readonly<Record<PolicyProblem, string>> = {
  free_window_negative: 'A free cancellation window cannot be negative. Use 0 for no window.',
  free_window_too_long: `A free cancellation window cannot be longer than ${String(MAX_FREE_CANCELLATION_HOURS)} hours.`,
  tier_days_negative: 'A refund step counts days before departure, so it cannot be negative.',
  tier_pct_out_of_range: 'A refund step gives back between 0 and 100 per cent.',
  too_many_tiers: `A policy may have at most ${String(MAX_REFUND_TIERS)} refund steps.`,
  duplicate_tier: 'Two refund steps cannot start the same number of days before departure.',
  bad_start_time: 'Write the start time as HH:MM, such as 08:30.',
  bad_pickup_time: 'Write each pickup time as HH:MM, such as 07:15.',
  group_max_not_positive: 'A group has to hold at least one traveller.',
  min_age_negative: 'A minimum age cannot be negative.',
  list_too_long: `A list may hold at most ${String(MAX_POLICY_LIST)} entries.`,
  answer_without_question: 'Write the question before the answer.',
};

/**
 * The first thing wrong with a policy, or `null`.
 *
 * The bounds are the prototype's own, from `peXErrors` and the editor's inputs, with one
 * addition: **two tiers may not share a day count**. `highestTierMet` picks by comparing, so a
 * pair at 30 days giving 50 % and 30 days giving 25 % is a refund that depends on which was typed
 * first — the one thing that function's own comment says it exists to avoid.
 */
export function policyProblem(policy: ProgrammePolicy): { problem: PolicyProblem; path: string } | null {
  if (policy.freeH < 0) return { problem: 'free_window_negative', path: 'freeH' };
  if (policy.freeH > MAX_FREE_CANCELLATION_HOURS) {
    return { problem: 'free_window_too_long', path: 'freeH' };
  }
  if (policy.rules.length > MAX_REFUND_TIERS) return { problem: 'too_many_tiers', path: 'rules' };

  for (const [index, rule] of policy.rules.entries()) {
    if (rule.days < 0) return { problem: 'tier_days_negative', path: `rules.${String(index)}.days` };
    if (rule.pct < 0 || rule.pct > 100) {
      return { problem: 'tier_pct_out_of_range', path: `rules.${String(index)}.pct` };
    }
  }

  const days = policy.rules.map((rule) => rule.days);

  if (new Set(days).size !== days.length) return { problem: 'duplicate_tier', path: 'rules' };
  if (policy.start !== null && !TIME.test(policy.start)) {
    return { problem: 'bad_start_time', path: 'start' };
  }

  for (const [index, pickup] of policy.pickups.entries()) {
    if (pickup.time !== null && !TIME.test(pickup.time)) {
      return { problem: 'bad_pickup_time', path: `pickups.${String(index)}.time` };
    }
  }

  if (policy.groupMax !== null && !(policy.groupMax > 0)) {
    return { problem: 'group_max_not_positive', path: 'groupMax' };
  }
  if (policy.minAge !== null && policy.minAge < 0) {
    return { problem: 'min_age_negative', path: 'minAge' };
  }

  const tooLong = (
    [
      ['langs', policy.langs.length],
      ['bringEn', policy.bringEn.length],
      ['bringAr', policy.bringAr.length],
      ['faq', policy.faq.length],
      ['pickups', policy.pickups.length],
    ] as const
  ).find(([, size]) => size > MAX_POLICY_LIST);

  if (tooLong) return { problem: 'list_too_long', path: tooLong[0] };

  for (const [index, entry] of policy.faq.entries()) {
    if (entry.question.en.trim() === '' && entry.answer.en.trim() !== '') {
      return { problem: 'answer_without_question', path: `faq.${String(index)}.question.en` };
    }
  }

  return null;
}

/** The refusal, in `D51`'s one shape. */
export function policyFieldProblem(fault: { problem: PolicyProblem; path: string }): {
  fields: FieldProblem[];
  message: string;
} {
  const message = POLICY_MESSAGES[fault.problem];

  return { ...fieldProblem(fault.path, fault.problem, message), message };
}

/**
 * The policy with the entries nobody filled in removed, and the tiers in the order a reader wants.
 *
 * Empty rows are dropped rather than refused, the same as an empty day: a blank line at the end
 * of a list is somebody who changed their mind. The tiers are sorted highest-threshold-first
 * because that is how the site lists them and how `refundTiersOf` hands them back — the rule
 * itself compares every tier, so this is for whoever reads the column.
 */
export function tidyPolicy(policy: ProgrammePolicy): ProgrammePolicy {
  return {
    ...policy,
    rules: [...policy.rules].sort((a, b) => b.days - a.days),
    langs: [...new Set(policy.langs.filter((lang) => lang.trim() !== ''))],
    bringEn: policy.bringEn.map((item) => item.trim()).filter((item) => item !== ''),
    bringAr: policy.bringAr.map((item) => item.trim()).filter((item) => item !== ''),
    pickups: policy.pickups.filter(
      (pickup) => pickup.text.en.trim() !== '' || pickup.text.ar.trim() !== '' || pickup.time !== null,
    ),
    faq: policy.faq.filter((entry) => entry.question.en.trim() !== '' || entry.question.ar.trim() !== ''),
  };
}

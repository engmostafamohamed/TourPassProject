import { describe, expect, it } from 'vitest';

import { bookingTermsOf } from './booking-terms.js';
import {
  DEFAULT_POLICY,
  MAX_FREE_CANCELLATION_HOURS,
  MAX_POLICY_LIST,
  MAX_REFUND_TIERS,
  policyFieldProblem,
  policyProblem,
  type ProgrammePolicy,
  tidyPolicy,
} from './policies.js';

const policy = (edits: Partial<ProgrammePolicy> = {}): ProgrammePolicy => ({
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
  ...edits,
});

describe('TP-56 the policy this writes is the one TP-52 reads', () => {
  // The guard that matters most in this file. `freeH` and `rules` are the prototype's own
  // spelling, and `bookingTermsOf` has been parsing them since TP-34 against a column no screen
  // has ever written. An editor that stored `freeHours` and `tiers` would type-check, pass its
  // own tests, and silently refund nobody.
  it('TP-56 hands bookingTermsOf a free window it understands', () => {
    const terms = bookingTermsOf({ depositPct: 20, balanceDueDays: 14, policy: policy({ freeH: 48 }) });

    expect(terms.freeCancellationHours).toBe(48);
  });

  it('TP-56 lets a programme say it has no free window at all, which D59 needs', () => {
    // Nought is a value and not an absence: a 24-hour window puts every tier permanently out of
    // reach, so a tiered programme has to be able to turn the window off.
    const terms = bookingTermsOf({ depositPct: 20, balanceDueDays: 14, policy: policy({ freeH: 0 }) });

    expect(terms.freeCancellationHours).toBe(0);
  });

  it('TP-56 opens on the same window a booking of an unsaved programme would agree to', () => {
    // The guard the comment on DEFAULT_POLICY promises. `booking-terms.ts` keeps its own
    // DEFAULT_FREE_CANCELLATION_HOURS private, so it is asked rather than imported: a programme
    // with no policy is what both of them are describing, and a difference between the two is an
    // editor showing a promise the product does not make.
    const unsaved = bookingTermsOf({ depositPct: 20, balanceDueDays: 14, policy: {} });

    expect(DEFAULT_POLICY.freeH).toBe(unsaved.freeCancellationHours);
    expect(DEFAULT_POLICY.rules).toEqual(unsaved.refundTiers);
  });

  it('TP-56 hands bookingTermsOf tiers it understands, highest first', () => {
    const saved = tidyPolicy(
      policy({
        freeH: 0,
        rules: [
          { days: 14, pct: 25 },
          { days: 30, pct: 50 },
        ],
      }),
    );
    const terms = bookingTermsOf({ depositPct: 20, balanceDueDays: 14, policy: saved });

    expect(terms.refundTiers).toEqual([
      { days: 30, pct: 50 },
      { days: 14, pct: 25 },
    ]);
  });
});

describe('TP-56 what stops a policy saving', () => {
  it('TP-56 accepts the default policy', () => {
    expect(policyProblem(policy())).toBeNull();
  });

  it('TP-56 refuses a negative window, and the message says to use nought instead', () => {
    const fault = policyProblem(policy({ freeH: -1 }));

    expect(fault).toEqual({ problem: 'free_window_negative', path: 'freeH' });
    expect(policyFieldProblem({ problem: 'free_window_negative', path: 'freeH' }).message).toContain('0');
  });

  it('TP-56 refuses a window longer than four weeks', () => {
    expect(policyProblem(policy({ freeH: MAX_FREE_CANCELLATION_HOURS + 1 }))?.problem).toBe(
      'free_window_too_long',
    );
    expect(policyProblem(policy({ freeH: MAX_FREE_CANCELLATION_HOURS }))).toBeNull();
  });

  it('TP-56 bounds a refund step the way the reading end does', () => {
    // `refundTiersOf` drops a tier outside these bounds; this is the writing end saying the same
    // thing, so a bad step is refused rather than silently ignored later.
    expect(policyProblem(policy({ rules: [{ days: -1, pct: 50 }] }))?.problem).toBe('tier_days_negative');
    expect(policyProblem(policy({ rules: [{ days: 7, pct: 101 }] }))?.problem).toBe('tier_pct_out_of_range');
    expect(policyProblem(policy({ rules: [{ days: 7, pct: -5 }] }))?.problem).toBe('tier_pct_out_of_range');
  });

  it('TP-56 refuses two steps at the same number of days', () => {
    // highestTierMet picks by comparing, so a pair at 30 days giving 50% and 30 days giving 25%
    // is a refund that depends on which was typed first.
    const fault = policyProblem(
      policy({
        rules: [
          { days: 30, pct: 50 },
          { days: 30, pct: 25 },
        ],
      }),
    );

    expect(fault?.problem).toBe('duplicate_tier');
  });

  it('TP-56 refuses more steps than a traveller can read', () => {
    const rules = Array.from({ length: MAX_REFUND_TIERS + 1 }, (_, index) => ({ days: index, pct: 10 }));

    expect(policyProblem(policy({ rules }))?.problem).toBe('too_many_tiers');
  });

  it('TP-56 refuses a start time that is not a 24-hour clock', () => {
    expect(policyProblem(policy({ start: '7am' }))?.problem).toBe('bad_start_time');
    expect(policyProblem(policy({ start: '07:15' }))).toBeNull();
  });

  it('TP-56 refuses a pickup time that is not a 24-hour clock, and names which pickup', () => {
    const fault = policyProblem(
      policy({
        pickups: [
          { citySlug: 'cairo', text: { en: 'Lobby', ar: '' }, time: '07:15' },
          { citySlug: 'luxor', text: { en: 'Lobby', ar: '' }, time: 'early' },
        ],
      }),
    );

    expect(fault).toEqual({ problem: 'bad_pickup_time', path: 'pickups.1.time' });
  });

  it('TP-56 refuses a group of nobody and a negative age', () => {
    expect(policyProblem(policy({ groupMax: 0 }))?.problem).toBe('group_max_not_positive');
    expect(policyProblem(policy({ minAge: -1 }))?.problem).toBe('min_age_negative');
    expect(policyProblem(policy({ groupMax: 12, minAge: 0 }))).toBeNull();
  });

  it('TP-56 refuses an answer with no question', () => {
    const fault = policyProblem(
      policy({ faq: [{ question: { en: '', ar: '' }, answer: { en: 'Yes, bring a hat.', ar: '' } }] }),
    );

    expect(fault).toEqual({ problem: 'answer_without_question', path: 'faq.0.question.en' });
  });

  it('TP-56 bounds each list', () => {
    const many = Array.from({ length: MAX_POLICY_LIST + 1 }, (_, index) => `item ${String(index)}`);

    expect(policyProblem(policy({ bringEn: many }))?.problem).toBe('list_too_long');
    expect(policyProblem(policy({ langs: many }))?.path).toBe('langs');
  });
});

describe('TP-56 the policy as it is stored', () => {
  it('TP-56 drops the blank lines somebody left behind', () => {
    const tidy = tidyPolicy(
      policy({
        bringEn: ['Sunhat', '  ', ''],
        bringAr: [''],
        faq: [
          { question: { en: 'Is lunch included?', ar: '' }, answer: { en: 'Yes.', ar: '' } },
          { question: { en: '', ar: '' }, answer: { en: '', ar: '' } },
        ],
        pickups: [
          { citySlug: 'cairo', text: { en: 'Lobby', ar: '' }, time: null },
          { citySlug: 'luxor', text: { en: '', ar: '' }, time: null },
        ],
      }),
    );

    expect(tidy.bringEn).toEqual(['Sunhat']);
    expect(tidy.bringAr).toEqual([]);
    expect(tidy.faq).toHaveLength(1);
    expect(tidy.pickups).toHaveLength(1);
  });

  it('TP-56 keeps a pickup that has only a time', () => {
    // The time is the useful half: "we collect you at 07:15" says something even with no words.
    const tidy = tidyPolicy(
      policy({ pickups: [{ citySlug: 'cairo', text: { en: '', ar: '' }, time: '07:15' }] }),
    );

    expect(tidy.pickups).toHaveLength(1);
  });

  it('TP-56 keeps a question asked only in Arabic', () => {
    const tidy = tidyPolicy(
      policy({ faq: [{ question: { en: '', ar: 'هل الغداء مشمول؟' }, answer: { en: '', ar: 'نعم.' } }] }),
    );

    expect(tidy.faq).toHaveLength(1);
  });

  it('TP-56 does not list one language twice', () => {
    expect(tidyPolicy(policy({ langs: ['en', 'ar', 'en', ''] })).langs).toEqual(['en', 'ar']);
  });
});

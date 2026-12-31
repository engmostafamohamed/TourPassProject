import { describe, expect, it } from 'vitest';

import {
  COMPANY_DEFAULT_TERMS,
  paymentTermsOf,
  paymentTermsProblem,
  type PaymentTerms,
} from './payment-terms.js';

const COMPANY: PaymentTerms = { depositPct: 25, balanceDueDays: 21, reminderDays: 5 };

describe('paymentTermsOf', () => {
  it('TP-58 takes the company figure where the programme has none', () => {
    expect(paymentTermsOf({ depositPct: null, balanceDueDays: null, reminderDays: null }, COMPANY)).toEqual(
      COMPANY,
    );
  });

  it('TP-58 takes the programme figure where it has one', () => {
    const terms = paymentTermsOf({ depositPct: 50, balanceDueDays: 7, reminderDays: 2 }, COMPANY);

    expect(terms).toEqual({ depositPct: 50, balanceDueDays: 7, reminderDays: 2 });
  });

  it('resolves each of the three on its own, so one override does not drag the others with it', () => {
    const terms = paymentTermsOf({ depositPct: 100, balanceDueDays: null, reminderDays: null }, COMPANY);

    expect(terms).toEqual({ depositPct: 100, balanceDueDays: 21, reminderDays: 5 });
  });

  it('reads 0 as a figure and not as an absence', () => {
    // A programme that takes no deposit is a real thing — it is paid in full at the desk — and
    // `??` is what tells that apart from an empty field. `||` would have silently charged 25 %.
    const terms = paymentTermsOf({ depositPct: 0, balanceDueDays: 0, reminderDays: 0 }, COMPANY);

    expect(terms).toEqual({ depositPct: 0, balanceDueDays: 0, reminderDays: 0 });
  });

  it('falls back to the company defaults when no settings row has been written', () => {
    expect(paymentTermsOf({ depositPct: null, balanceDueDays: null, reminderDays: null })).toEqual(
      COMPANY_DEFAULT_TERMS,
    );
  });

  it('defaults the balance window to 14 days, not the prototype 2 (D43 ruling 2)', () => {
    expect(COMPANY_DEFAULT_TERMS.balanceDueDays).toBe(14);
  });
});

describe('paymentTermsProblem', () => {
  it('accepts the company defaults', () => {
    expect(paymentTermsProblem(COMPANY_DEFAULT_TERMS)).toBeNull();
  });

  it.each([
    ['depositPct', { ...COMPANY_DEFAULT_TERMS, depositPct: 101 }],
    ['depositPct', { ...COMPANY_DEFAULT_TERMS, depositPct: -1 }],
    ['depositPct', { ...COMPANY_DEFAULT_TERMS, depositPct: 12.5 }],
    ['balanceDueDays', { ...COMPANY_DEFAULT_TERMS, balanceDueDays: 366 }],
    ['reminderDays', { ...COMPANY_DEFAULT_TERMS, reminderDays: 400 }],
  ])('refuses %s out of range, naming it', (path, terms) => {
    expect(paymentTermsProblem(terms)?.fields[0]?.path).toBe(path);
  });

  it('refuses a reminder that would go out before the balance falls due', () => {
    const problem = paymentTermsProblem({ depositPct: 20, balanceDueDays: 7, reminderDays: 14 });

    expect(problem?.fields[0]).toMatchObject({ path: 'reminderDays', reason: 'reminder_before_balance' });
  });

  it('allows a reminder on the day the balance falls due', () => {
    expect(paymentTermsProblem({ depositPct: 20, balanceDueDays: 7, reminderDays: 7 })).toBeNull();
  });
});

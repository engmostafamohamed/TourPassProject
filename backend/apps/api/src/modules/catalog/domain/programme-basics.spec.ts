import { describe, expect, it } from 'vitest';

import { basicsProblem, basicsRefusal, type ProgrammeBasics } from './programme-basics.js';

const basics = (over: Partial<ProgrammeBasics> = {}): ProgrammeBasics => ({
  title: { en: 'Luxor and Aswan', ar: 'الأقصر وأسوان' },
  days: 5,
  nights: 4,
  balanceDueDays: 14,
  reminderDays: 3,
  ...over,
});

describe('TP-55 what a draft must carry', () => {
  it('TP-55 asks a draft for its English title and nothing else', () => {
    // The prototype's own rule, from the comment above `peErrors`: a draft only needs its English
    // title. No cities, no price above zero, no Arabic, no itinerary — all of that is the
    // ready-to-publish list (`TP-60`), and refusing a draft for it would be refusing an
    // unfinished programme for being unfinished.
    expect(basicsProblem(basics({ title: { en: 'Just a name', ar: '' } }))).toBeNull();
  });

  it('TP-55 refuses a programme with no English title, however complete the rest is', () => {
    const problem = basicsProblem(basics({ title: { en: '   ', ar: 'الأقصر' } }));

    expect(problem?.path).toBe('title.en');
    expect(problem?.reason).toBe('required');
  });

  it('TP-55 reads the title first, so the answer is the one to fix first', () => {
    // Two things wrong at once. A programme with no name is one nothing else can be said about.
    const problem = basicsProblem(basics({ title: { en: '', ar: '' }, days: 5, nights: 9 }));

    expect(problem?.path).toBe('title.en');
  });
});

describe('TP-55 a length that contradicts itself', () => {
  it.each([
    [5, 4],
    [5, 5],
    [1, 0],
    [1, 1],
    [11, 10],
  ])('TP-55 accepts %i days and %i nights', (days, nights) => {
    expect(basicsProblem(basics({ days, nights }))).toBeNull();
  });

  it.each([
    [5, 9],
    [5, 3],
    [1, 2],
    [4, 0],
  ])('TP-55 refuses %i days and %i nights', (days, nights) => {
    const problem = basicsProblem(basics({ days, nights }));

    expect(problem?.path).toBe('nights');
    expect(problem?.reason).toBe('not_a_length');
  });

  it('TP-55 says which two numbers would be right', () => {
    // `TP-33` stored "8 hours" as 8 days and 7 nights and nobody noticed, because the count of
    // programmes was right. A message that names the two acceptable numbers is what makes the
    // same mistake visible to whoever typed it.
    const problem = basicsProblem(basics({ days: 8, nights: 2 }));

    expect(problem?.message).toContain('7 or 8 nights');
  });

  it('TP-55 accepts every length the seeded catalogue has', () => {
    // The seed writes `nights = max(days - 1, 0)` for all twelve, so this rule refuses nothing
    // that exists. Checked rather than assumed, because a rule that refuses real data is a rule
    // that cannot be deployed.
    for (const days of [1, 2, 3, 4, 5, 11]) {
      expect(basicsProblem(basics({ days, nights: Math.max(days - 1, 0) })), String(days)).toBeNull();
    }
  });
});

describe('TP-55 a reminder that goes out before the balance falls due', () => {
  it('TP-55 accepts the seeded defaults', () => {
    expect(basicsProblem(basics({ balanceDueDays: 14, reminderDays: 3 }))).toBeNull();
  });

  it('TP-55 accepts a reminder on the day the balance falls due', () => {
    expect(basicsProblem(basics({ balanceDueDays: 14, reminderDays: 14 }))).toBeNull();
  });

  it('TP-55 refuses a reminder earlier than the balance window opens', () => {
    // `send-balance-reminders` would look for bookings 20 days before a balance due in 14 and
    // find none, every night, and nobody would ever be asked for the money.
    const problem = basicsProblem(basics({ balanceDueDays: 14, reminderDays: 20 }));

    expect(problem?.path).toBe('reminderDays');
    expect(problem?.reason).toBe('before_balance');
  });
});

describe('TP-55 the refusal shape', () => {
  it('TP-55 answers D51 one list of one', () => {
    const problem = basicsProblem(basics({ title: { en: '', ar: '' } }));

    expect(problem).not.toBeNull();
    if (!problem) return;

    expect(basicsRefusal(problem)).toEqual({
      fields: [{ path: 'title.en', reason: 'required', message: problem.message }],
    });
  });
});

import { describe, expect, it } from 'vitest';

import {
  ENQUIRIES_PER_WINDOW,
  ENQUIRY_WINDOW_MINUTES,
  enquiryWindowStart,
  MAX_MESSAGE_LENGTH,
  MIN_MESSAGE_LENGTH,
  retryAfterSeconds,
} from './enquiry.js';

const at = (iso: string): Date => new Date(iso);

describe('the contact form\u2019s own numbers', () => {
  it('asks for at least the ten characters the prototype asks for', () => {
    // `design/tourpass.html`: `if (s.msg.trim().length < 10) er.msg = L.errMsg;`, and `errMsg`
    // reads "A little more detail, please (10+ characters)." — the sentence names the number, so
    // changing one without the other puts a lie on the form.
    expect(MIN_MESSAGE_LENGTH).toBe(10);
  });

  it('bounds the message, because this is an unauthenticated write', () => {
    expect(MAX_MESSAGE_LENGTH).toBeGreaterThan(MIN_MESSAGE_LENGTH);
  });

  it('allows fewer messages per window than a sign-in allows attempts', () => {
    // `D19` is five attempts in fifteen minutes. Five sign-in attempts are five typings of one
    // password; three enquiries are three separate things somebody chose to say.
    expect(ENQUIRIES_PER_WINDOW).toBeLessThan(5);
    expect(ENQUIRY_WINDOW_MINUTES).toBe(15);
  });
});

describe('the window a count is taken over', () => {
  it('starts exactly the window before now', () => {
    expect(enquiryWindowStart(at('2026-12-30T12:00:00.000Z')).toISOString()).toBe('2026-12-30T11:45:00.000Z');
  });

  it('moves with the clock, so it slides rather than resetting on the hour', () => {
    const early = enquiryWindowStart(at('2026-12-30T12:00:00.000Z'));
    const later = enquiryWindowStart(at('2026-12-30T12:05:00.000Z'));

    expect(later.getTime() - early.getTime()).toBe(5 * 60_000);
  });
});

describe('how long until another message is allowed', () => {
  it('counts from the oldest message in the window, not the newest', () => {
    // The window slides, so the moment a fourth becomes allowed is the moment the **first** of
    // the three stops counting. Measuring from the newest would hold somebody back for a quarter
    // of an hour after a message they sent fourteen minutes ago.
    const oldest = at('2026-12-30T11:50:00.000Z');

    expect(retryAfterSeconds(oldest, at('2026-12-30T12:00:00.000Z'))).toBe(5 * 60);
  });

  it('never answers nought, which would invite a retry that is refused again', () => {
    const oldest = at('2026-12-30T11:45:00.000Z');

    expect(retryAfterSeconds(oldest, at('2026-12-30T12:00:00.000Z'))).toBe(1);
  });

  it('rounds a part second up, so the wait it names is long enough', () => {
    const oldest = at('2026-12-30T11:50:00.500Z');

    // 5 minutes and half a second. 300 would be half a second short, and a client that waited
    // exactly as long as it was told would be refused for it.
    expect(retryAfterSeconds(oldest, at('2026-12-30T12:00:00.000Z'))).toBe(301);
  });
});

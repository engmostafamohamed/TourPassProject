import { ApiError } from '@tourpass/api-client';
import { describe, expect, it } from 'vitest';

import { conflictIn } from './api';

/**
 * `TP-55`. Telling a version conflict apart from every other refusal.
 *
 * It is the one piece of reading the screens do, and it has to be exact: a conflict is answered
 * with a screen that offers a reload, and every other refusal with a sentence beside a control.
 * Mistaking one for the other either throws somebody's work away or leaves them stuck.
 */

const problem = (code: string, details: Record<string, unknown>) =>
  new ApiError({
    type: 'about:blank',
    title: code,
    status: 409,
    code,
    detail: 'Somebody saved first.',
    requestId: 'req-1',
    details,
  } as never);

describe('conflictIn', () => {
  it('reads both versions out of a version conflict', () => {
    expect(conflictIn(problem('VERSION_CONFLICT', { sentVersion: 3, currentVersion: 5 }))).toEqual({
      sentVersion: 3,
      currentVersion: 5,
    });
  });

  /** The same status, a different answer: this one is a sentence next to the slug field. */
  it('is not a conflict when the slug is taken', () => {
    expect(conflictIn(problem('SLUG_TAKEN', { fields: [] }))).toBeNull();
  });

  it('is not a conflict when the programme is archived', () => {
    expect(conflictIn(problem('PROGRAMME_STATE_INVALID', {}))).toBeNull();
  });

  it.each([[new Error('offline')], [null], ['VERSION_CONFLICT']])(
    'is not a conflict for %s, which is not an API refusal at all',
    (thrown) => {
      expect(conflictIn(thrown)).toBeNull();
    },
  );

  /**
   * A conflict whose numbers did not arrive is not a conflict this screen can describe — the
   * notice is two version numbers and a reload, so without them there is nothing to show. It
   * falls back to the ordinary refusal rather than rendering "version undefined".
   */
  it('is not a conflict when the versions are missing or not numbers', () => {
    expect(conflictIn(problem('VERSION_CONFLICT', {}))).toBeNull();
    expect(conflictIn(problem('VERSION_CONFLICT', { sentVersion: '3', currentVersion: 5 }))).toBeNull();
  });
});

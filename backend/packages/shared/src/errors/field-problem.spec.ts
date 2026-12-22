import { describe, expect, it } from 'vitest';

import { fieldProblem, fieldProblems, type FieldProblem } from './field-problem.js';

/**
 * The one shape, asserted where it is declared (`TP-454`, `D51`).
 *
 * Small on purpose: what these two functions do is spell one key the same way every time, and
 * the reason they exist at all is that nine object literals written by hand are how `field` and
 * `fields` came to mean the same thing in one API. The test that matters is
 * `test/integration/field-problems.int-spec.ts`, which asks the running API.
 */
describe('TP-454 fieldProblem', () => {
  it('TP-454 answers a list of one, because a conflict is about one field', () => {
    expect(fieldProblem('email', 'taken', 'That email already has an account.')).toEqual({
      fields: [{ path: 'email', reason: 'taken', message: 'That email already has an account.' }],
    });
  });

  it('TP-454 keeps several in the order they were found', () => {
    const problems: FieldProblem[] = [
      { path: 'lead.fullName', reason: 'required', message: 'A name.' },
      { path: 'lead.email', reason: 'invalid', message: 'An address.' },
    ];

    expect(fieldProblems(problems)).toEqual({ fields: problems });
  });

  it('TP-454 copies the list, so a caller cannot change what was already thrown', () => {
    const problems: FieldProblem[] = [{ path: 'email', reason: 'taken', message: 'Taken.' }];
    const details = fieldProblems(problems);

    problems.push({ path: 'phone', reason: 'taken', message: 'Also taken.' });

    expect(details.fields).toHaveLength(1);
  });

  it('TP-454 answers an empty list for nothing, rather than refusing', () => {
    // A caller that filtered its problems down to none still built valid `details`. Throwing here
    // would turn "there is nothing wrong" into a 500.
    expect(fieldProblems([])).toEqual({ fields: [] });
  });
});

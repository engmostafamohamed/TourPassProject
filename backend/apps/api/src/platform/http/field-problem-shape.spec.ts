import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Nobody brings back a second shape for "which input was wrong" (`TP-454`, `D51`).
 *
 * **Six shapes had grown, in four modules, over three weeks**, and each one was written by
 * somebody looking at the error they were throwing rather than at the five already there. Nothing
 * could have noticed: every one of them type-checked, because `ProblemDetails.details` is
 * `Record<string, unknown>` and always will be — it carries the seats left and a fresh quote id
 * as well as a field name, so it cannot be narrowed to one interface.
 *
 * So the guard is the one this repository already uses for a rule that lives outside the type
 * system: read the source as text and assert what is not in it (`photos.spec.mts` keeps the photo
 * maps equal to the prototype, `schedule-defaults.spec.ts` keeps two defaults equal). It names the
 * five spellings that were removed, so bringing one back fails here with the reason.
 *
 * **What it does not catch**, said plainly rather than left to be discovered: a *new* word nobody
 * has used yet. `details: { emailField: … }` passes this test. It stops the regression that
 * actually happened and it is not a type checker.
 */

const SRC = join(process.cwd(), 'src');

/** The five that `D51` replaced, as they were written. */
const REMOVED = [
  // `{ field: 'email' }` and `{ field: 'phone' }` — a conflict naming one field as a bare string.
  { spelling: 'field:', pattern: /\bfield:\s*'/ },
  // `{ lead }`, `{ party }` — a reason code under the half of the body it came from.
  { spelling: 'lead', pattern: /\{\s*lead\s*[,}]/ },
  { spelling: 'party', pattern: /\{\s*party\s*[,}]/ },
  // `{ group, seats }` — the same, with a fact of its own beside it.
  { spelling: 'group', pattern: /\{\s*group,\s*$/m },
  // `{ quote: mismatch }` — a field name under the name of the thing it disagreed with.
  { spelling: 'quote:', pattern: /\bquote:\s*mismatch\b/ },
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'generated' ? [] : sourceFiles(path);

    return entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts') ? [path] : [];
  });
}

describe('TP-454 one shape for which field was wrong', () => {
  const files = sourceFiles(SRC).map((path) => ({
    path: path.slice(SRC.length + 1).replace(/\\/g, '/'),
    text: readFileSync(path, 'utf8'),
  }));

  it('TP-454 reads the whole source tree, so a pass here means something', () => {
    expect(files.length).toBeGreaterThan(200);
  });

  it.each(REMOVED)('TP-454 nothing throws `$spelling` in its details again', ({ pattern }) => {
    const throwing = files.filter(
      (file) => file.text.includes('new DomainError(') && pattern.test(file.text),
    );

    expect(throwing.map((file) => file.path)).toEqual([]);
  });

  it('TP-454 every file that names a field imports the helper that spells it', () => {
    // `fields: [` written out by hand is how a sixth shape starts: the key is right today and the
    // objects inside it are whatever the writer thought of. The two places that build the list
    // from a rule's own answer are allowed, and named.
    const byHand = files.filter(
      (file) =>
        /\bfields:\s*\[/.test(file.text) &&
        !file.text.includes('fieldProblem') &&
        !file.text.includes('travellerFieldProblem(') &&
        !file.text.includes('groupFieldProblem('),
    );

    expect(byHand.map((file) => file.path)).toEqual([]);
  });
});

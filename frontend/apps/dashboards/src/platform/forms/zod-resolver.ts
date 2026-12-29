import type { FieldValues, Resolver } from 'react-hook-form';
import type { ZodType } from 'zod';

/**
 * Validates a form with the **contract's own** zod schema (`D44`).
 *
 * orval writes one schema per request body from the OpenAPI file, so the rules the browser
 * checks and the rules the server enforces are the same rules — a password minimum changed on
 * the backend arrives here with `pnpm api:generate` and nothing has to be remembered.
 *
 * **Why this and not `@hookform/resolvers`.** That package is the usual answer and it is a
 * library `D29` does not name, for twenty lines of glue. `CLAUDE.md` is explicit that a library
 * absent from `D29` is not added without a new entry, and this is the same call the register
 * already made for reading a cookie header: the code that needs explaining is shorter than the
 * decision to depend on someone else's.
 *
 * **It walks a nested path since `TP-55`, which is this file's second use.** Its own comment used
 * to say nested fields were "an abstraction before its second use" — and the programme editor is
 * that use: `title.en` is a `jsonb { en, ar }` column, so the form registers `title.en` and
 * `title.ar` and zod reports `path: ['title', 'en']`. Keeping only `path[0]` put the message on
 * `title` itself, where react-hook-form looks for it under `errors.title.message` while the field
 * reads `errors.title?.en` — so **the English title could be refused and the form would say
 * nothing at all**, which is worse than saying the wrong thing. Watched failing before it was
 * fixed.
 */
export function zodResolver<T extends FieldValues>(schema: ZodType<T>): Resolver<T> {
  return (values) => {
    const parsed = schema.safeParse(values);

    if (parsed.success) return { values: parsed.data, errors: {} };

    // react-hook-form wants the error at the field's own path — `{ title: { en: { type, message } } }`
    // for `title.en` — and the **first** problem per field: showing somebody two sentences about
    // one box is two things to read and one to fix.
    const errors: Record<string, unknown> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.filter((step): step is string => typeof step === 'string');
      if (path.length === 0) continue;

      place(errors, path, { type: issue.code, message: issue.message });
    }

    return { values: {}, errors: errors as never };
  };
}

/**
 * Puts one field's problem at its own path, keeping whatever is already there.
 *
 * The first problem wins at every level, which is also what stops a nested problem overwriting a
 * problem about the object itself: `title` being absent and `title.en` being empty are the same
 * sentence to whoever is reading the form.
 */
function place(
  errors: Record<string, unknown>,
  path: string[],
  problem: { type: string; message: string },
): void {
  const [head, ...rest] = path as [string, ...string[]];

  if (rest.length === 0) {
    errors[head] ??= problem;
    return;
  }

  const branch = errors[head];
  // Something is already recorded about this object as a whole, so there is nothing to nest into.
  if (branch !== undefined && !isBranch(branch)) return;

  const next: Record<string, unknown> = isBranch(branch) ? branch : {};
  errors[head] = next;
  place(next, rest, problem);
}

/** A node this function put there, rather than a problem it recorded. */
function isBranch(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !('message' in value);
}

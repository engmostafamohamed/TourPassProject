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
 * library `D29` does not name, for fifteen lines of glue. `CLAUDE.md` is explicit that a library
 * absent from `D29` is not added without a new entry, and this is the same call the register
 * already made for reading a cookie header: the code that needs explaining is shorter than the
 * decision to depend on someone else's.
 *
 * What it does not do: nested fields. Every form in this app is flat, and a resolver that walks
 * a path it has never been given is an abstraction before its second use.
 */
export function zodResolver<T extends FieldValues>(schema: ZodType<T>): Resolver<T> {
  return (values) => {
    const parsed = schema.safeParse(values);

    if (parsed.success) return { values: parsed.data, errors: {} };

    // react-hook-form wants `{ [field]: { type, message } }`, and the **first** problem per
    // field: showing somebody two sentences about one box is two things to read and one to fix.
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field !== 'string' || field in errors) continue;

      errors[field] = { type: issue.code, message: issue.message };
    }

    return { values: {}, errors: errors as never };
  };
}

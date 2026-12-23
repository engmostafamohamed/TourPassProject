import { type ArgumentMetadata, Injectable, type PipeTransform } from '@nestjs/common';
import { DomainError, fieldProblems } from '@tourpass/shared';
import type { ZodType } from 'zod';

/**
 * Checks a body, query or parameter against a zod schema, and replaces it with the parsed value.
 *
 * Two things come out of this, and the second is the reason it exists:
 *
 *   1. A bad request is refused with VALIDATION_FAILED and a list of what was wrong, in
 *      `details.fields` — the one shape anything that names an input uses (`D51`).
 *   2. What reaches the controller is the **parsed** value, so a number is a number and a date
 *      is a Date. Nothing downstream re-parses, and nothing downstream guesses.
 *
 * The same schemas generate the OpenAPI contract (TP-96), so the client cannot drift from what
 * the server will accept.
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodType) {}

  transform(value: unknown, _metadata: ArgumentMetadata): unknown {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    throw new DomainError(
      'VALIDATION_FAILED',
      'The request did not match what this endpoint accepts.',
      fieldProblems(
        result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          // zod's own vocabulary — `too_small`, `invalid_type`, `invalid_format`. Not ours, but
          // stable and documented, which is what `reason` is for: a client branches on it rather
          // than on the English in `message`.
          reason: issue.code,
          message: issue.message,
        })),
      ),
    );
  }
}

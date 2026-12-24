import type { ArgumentMetadata } from '@nestjs/common';
import { DomainError } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ZodValidationPipe } from './zod-validation.pipe.js';

/**
 * The pipe that refuses a bad request, and **which input it says was wrong** (`D51`, `TP-49`).
 *
 * `field-problem-shape.spec.ts` already asserts that nothing writes a second shape for that
 * answer. What nothing checked is that the shape is filled in: for a single parameter the schema
 * is a bare string, zod has no key to name it with, and the pipe reported an empty path for all
 * seven operations that take one.
 */

const body = (): ArgumentMetadata => ({ type: 'body' });
const param = (name: string): ArgumentMetadata => ({ type: 'param', data: name });

/** The field problems a refusal carries. `details` is optional on a `DomainError`, so it is asked. */
function fieldsOf(error: DomainError): unknown {
  return error.details?.['fields'];
}

function refusalOf(pipe: ZodValidationPipe, value: unknown, metadata: ArgumentMetadata): DomainError {
  try {
    pipe.transform(value, metadata);
  } catch (error) {
    if (error instanceof DomainError) return error;
    throw error;
  }

  throw new Error('It accepted the value.');
}

describe('ZodValidationPipe', () => {
  it('replaces the value with the parsed one, so nothing downstream re-parses', () => {
    const pipe = new ZodValidationPipe(z.object({ adults: z.coerce.number() }));

    expect(pipe.transform({ adults: '2' }, body())).toEqual({ adults: 2 });
  });

  it('names a field inside a body by its dotted path', () => {
    const pipe = new ZodValidationPipe(z.object({ lead: z.object({ email: z.email() }) }));

    const error = refusalOf(pipe, { lead: { email: 'not-an-address' } }, body());

    expect(error.code).toBe('VALIDATION_FAILED');
    expect(fieldsOf(error)).toEqual([
      { path: 'lead.email', reason: 'invalid_format', message: expect.any(String) },
    ]);
  });

  it('names a single parameter by the name Nest gives it', () => {
    // A bare string schema, so zod's own path is empty — the case that used to answer `path: ''`
    // and leave a client guessing which of a route's parameters it meant.
    const pipe = new ZodValidationPipe(z.string().regex(/^TP-/, 'A reference starts with TP-.'));

    const error = refusalOf(pipe, 'not-a-reference', param('ref'));

    expect(fieldsOf(error)).toEqual([
      { path: 'ref', reason: 'invalid_format', message: 'A reference starts with TP-.' },
    ]);
  });

  it('still answers with an empty path when nothing can name the input', () => {
    // A body that is not an object at all: zod reports the root and Nest passes no name. An empty
    // path is the honest answer there, and `D51`'s shape still holds.
    const pipe = new ZodValidationPipe(z.object({ choice: z.string() }));

    const error = refusalOf(pipe, 'a string, not a body', body());

    expect(fieldsOf(error)).toEqual([{ path: '', reason: 'invalid_type', message: expect.any(String) }]);
  });
});

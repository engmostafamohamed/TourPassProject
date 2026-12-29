import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { zodResolver } from './zod-resolver';

/**
 * `TP-55`. The resolver had no spec at all, and the one thing it could not do was the thing the
 * programme editor needed.
 *
 * Every form in this app before `TP-55` was flat, so keeping `issue.path[0]` and throwing the
 * rest away was right and untested. The editor registers `title.en` — a `jsonb { en, ar }`
 * column — and a message left on `title` is a message the field never reads.
 */

const options = { criteriaMode: 'firstError' } as never;

describe('zodResolver', () => {
  it('hands back the parsed values when everything is right', async () => {
    const schema = z.object({ days: z.number().min(1) });

    const result = await zodResolver(schema)({ days: 4 }, undefined, options);

    expect(result).toEqual({ values: { days: 4 }, errors: {} });
  });

  it('puts a flat field’s problem under its own name', async () => {
    const schema = z.object({ slug: z.string().min(3, 'At least three.') });

    const result = await zodResolver(schema)({ slug: 'no' }, undefined, options);

    expect(result.values).toEqual({});
    expect(result.errors).toMatchObject({ slug: { message: 'At least three.' } });
  });

  /** The reason this spec exists. `errors.title.en`, where the field looks for it. */
  it('puts a nested field’s problem at its own path', async () => {
    const schema = z.object({
      title: z.object({ en: z.string().min(1, 'An English title is needed.'), ar: z.string() }),
    });

    const result = await zodResolver(schema)({ title: { en: '', ar: 'رحلة' } }, undefined, options);

    expect(result.errors).toMatchObject({ title: { en: { message: 'An English title is needed.' } } });
    // And nothing on the object itself, which would make the whole group look wrong.
    expect(result.errors.title).not.toHaveProperty('message');
  });

  it('keeps the first problem per field', async () => {
    const schema = z.object({
      slug: z
        .string()
        .min(3, 'Too short.')
        .regex(/^[a-z]+$/u, 'Letters only.'),
    });

    const result = await zodResolver(schema)({ slug: 'A' }, undefined, options);

    expect(result.errors).toMatchObject({ slug: { message: 'Too short.' } });
  });

  it('reports two different fields at once', async () => {
    const schema = z.object({
      title: z.object({ en: z.string().min(1, 'An English title is needed.') }),
      days: z.number().min(1, 'At least one day.'),
    });

    const result = await zodResolver(schema)({ title: { en: '' }, days: 0 }, undefined, options);

    expect(result.errors).toMatchObject({
      title: { en: { message: 'An English title is needed.' } },
      days: { message: 'At least one day.' },
    });
  });

  /** A problem about the object as a whole stays on the object, and nothing nests into it. */
  it('leaves a problem about the object itself where it is', async () => {
    const schema = z.object({ title: z.object({ en: z.string() }) });

    // `title: null` is not what the form holds, which is the point: a value that is not an
    // object at all is what the nesting has to step around rather than crash on.
    const result = await zodResolver(schema)({ title: null } as never, undefined, options);

    expect(result.errors).toMatchObject({ title: { message: expect.any(String) } });
  });
});

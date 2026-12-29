import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { jsonSchema } from './zod-openapi.js';

describe('the contract written from a zod schema', () => {
  it('describes a query parameter with the bounds the pipe will enforce', () => {
    const query = z.object({
      // Coerced: the browser sends the string "3" and the controller is handed the number 3.
      // The documented type is the number, which is what a reader of the contract wants to
      // know; the coercion is how it gets there and is nobody else's business.
      limit: z.coerce.number().int().min(1).max(60).optional(),
    });

    expect(jsonSchema(query, 'input')).toEqual({
      type: 'object',
      properties: { limit: { type: 'integer', minimum: 1, maximum: 60 } },
    });
  });

  it('spells a nullable field the way OpenAPI 3.0 spells it, not the way 2020-12 does', () => {
    const response = z.object({ rating: z.number().nullable() });

    // zod writes `type: ["number", "null"]`. A 3.0 reader rejects that, or drops the field.
    expect(jsonSchema(response)).toMatchObject({
      properties: { rating: { type: 'number', nullable: true } },
    });
  });

  it('translates nullability however deep it is', () => {
    const response = z.object({
      items: z.array(z.object({ blurb: z.string().nullable() })),
    });

    const items = (jsonSchema(response)['properties'] as Record<string, Record<string, unknown>>)['items'];
    const item = items?.['items'] as Record<string, Record<string, unknown>>;

    expect(item['properties']?.['blurb']).toEqual({ type: 'string', nullable: true });
  });

  it('translates a nullable object, which zod writes as a union and not as a type list', () => {
    const response = z.object({ blurb: z.object({ en: z.string() }).nullable() });

    expect(jsonSchema(response)).toMatchObject({
      properties: {
        blurb: { type: 'object', nullable: true, properties: { en: { type: 'string' } } },
      },
    });
  });

  it('wraps a nullable named model in allOf, because 3.0 ignores anything beside a $ref', () => {
    const named = z.object({ en: z.string() }).meta({ id: 'Translated' });
    const response = z.object({ a: named, blurb: named.nullable() });

    const properties = jsonSchema(response)['properties'] as Record<string, Record<string, unknown>>;

    expect(properties['blurb']).toEqual({
      nullable: true,
      allOf: [{ $ref: '#/$defs/Translated' }],
    });
  });

  it('translates a literal, which 2020-12 writes as const and 3.0 has never had', () => {
    // Found by orval refusing the whole document over `TP-54`'s section levels: *"Property const
    // is not expected to be here"*. Every `z.literal()` written from now on would have hit it.
    const response = z.object({ level: z.union([z.literal(1), z.literal(2), z.literal(3)]) });

    const properties = jsonSchema(response)['properties'] as Record<string, Record<string, unknown>>;

    expect(properties['level']).toEqual({
      anyOf: [
        { type: 'number', enum: [1] },
        { type: 'number', enum: [2] },
        { type: 'number', enum: [3] },
      ],
    });
  });

  it('refuses a record, because 3.0 cannot describe a map’s keys', () => {
    // It used to drop `propertyNames` and publish the rest, which generated a model of the wrong
    // shape — `const StaffLevels = { NUMBER_1: 1, … }` where the admin menu wanted a map. A
    // document that will not generate is a problem you find; one that generates the wrong thing
    // is one you ship. The message names the field and says what to write instead.
    const response = z.object({ levels: z.partialRecord(z.enum(['bookings', 'payments']), z.literal(1)) });

    expect(() => jsonSchema(response)).toThrow(/properties\.levels: OpenAPI 3\.0 cannot describe/);
  });

  it('accepts the same grid written as an object, which is what to write instead', () => {
    const response = z.object({
      levels: z.object({ bookings: z.literal(1).optional(), payments: z.literal(1).optional() }),
    });

    const properties = jsonSchema(response)['properties'] as Record<string, Record<string, unknown>>;

    expect(properties['levels']).toMatchObject({
      type: 'object',
      properties: { bookings: { enum: [1] }, payments: { enum: [1] } },
    });
  });

  it('drops the dialect line, which belongs to the document and not to a schema', () => {
    expect(jsonSchema(z.object({}))).not.toHaveProperty('$schema');
  });

  it('keeps the description and the example a schema carries, so the page can show them', () => {
    const response = z.object({
      slug: z.string().describe('The programme, in a URL.').meta({ example: 'cairo4' }),
    });

    expect(jsonSchema(response)).toMatchObject({
      properties: { slug: { description: 'The programme, in a URL.', example: 'cairo4' } },
    });
  });
});

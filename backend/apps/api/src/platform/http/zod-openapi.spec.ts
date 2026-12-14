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

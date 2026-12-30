import { applyDecorators } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBody,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiQuery,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { z, type ZodType } from 'zod';

/**
 * The contract, written from the same schemas the request is checked against.
 *
 * `ZodValidationPipe` has always claimed that "the same schemas generate the OpenAPI contract,
 * so the client cannot drift from what the server will accept". That was not true: the contract
 * held eight paths with no parameters and no response shapes at all, because nothing read the
 * schemas. These helpers are what makes the sentence true.
 *
 * No new library (`D29`): zod 4 emits JSON Schema itself, so the only thing written here is the
 * difference between what it emits and what OpenAPI 3.0 accepts.
 */

/** What `@ApiOkResponse({ schema })` and `@ApiQuery({ schema })` take. */
type Schema = Record<string, unknown>;

/**
 * OpenAPI 3.0 is not JSON Schema 2020-12, and nullability is where they part.
 *
 * zod writes an optional-or-null field as `type: ["string", "null"]`, which 2020-12 and OpenAPI
 * 3.1 both accept and 3.0 does not — a 3.0 reader sees an invalid type and either refuses the
 * document or silently drops the field. 3.0 spells the same thing `nullable: true`.
 *
 * The alternative is to publish 3.1, where no translation is needed. That is a change to every
 * generated client and to `contract-check`, so it is a decision and not a detail; this is the
 * part that can be done without one.
 */
function toOpenApi30(node: unknown, path = ''): unknown {
  if (Array.isArray(node)) return node.map((item, index) => toOpenApi30(item, `${path}[${index}]`));
  if (node === null || typeof node !== 'object') return node;

  const out: Schema = {};
  for (const [key, value] of Object.entries(node as Schema)) {
    // The dialect line is about the document, not about this schema, and OpenAPI 3.0 has no
    // place for it.
    if (key === '$schema') continue;

    // `z.string().nullable()` — a plain value that may be absent.
    if (key === 'type' && Array.isArray(value)) {
      const types = value.filter((t) => t !== 'null');
      if (types.length !== value.length) out['nullable'] = true;
      out['type'] = types.length === 1 ? types[0] : types;
      continue;
    }

    // `translated.nullable()` — an object or a named model that may be absent. zod writes this
    // one as a union with null instead, so it needs its own translation.
    if (key === 'anyOf' && Array.isArray(value)) {
      const members = value
        .filter((member) => !isNullType(member))
        .map((member) => toOpenApi30(member, path));
      if (members.length === value.length) {
        out[key] = members;
        continue;
      }

      out['nullable'] = true;
      const only = members[0] as Schema | undefined;
      if (members.length !== 1 || only === undefined) {
        out['anyOf'] = members;
      } else if ('$ref' in only) {
        // A 3.0 reader ignores everything beside a `$ref`, so `nullable` would be lost. One
        // `allOf` around it is the spelling that survives.
        out['allOf'] = [only];
      } else {
        Object.assign(out, only);
      }
      continue;
    }

    /*
     * `z.record(…)` and `z.partialRecord(…)` — a map whose keys are a known set. 2020-12 says
     * `propertyNames`; **OpenAPI 3.0 has no equivalent at all**, so there is nothing to translate
     * it into: 3.0 constrains a map's values with `additionalProperties` and its keys not at all.
     *
     * **Refused rather than dropped, and that is what `TP-54` learnt the hard way.** The first
     * version of this translation dropped the key with a comment saying a generated client would
     * type it as a plain string. What orval actually did with the leftovers was turn the sixteen
     * section levels into `const StaffLevels = { NUMBER_1: 1, NUMBER_2: 2, NUMBER_3: 3 }` with no
     * type at all — so `levels` on the one model the admin menu is drawn from was silently the
     * wrong shape, and `levels[section]` did not compile. A document that will not generate is a
     * problem you find; a document that generates the wrong thing is one you ship.
     *
     * The fix at the call site is an **object with a property per key**, which 3.0 expresses
     * exactly and which a generated client reads as an interface — see `staff.response.dto.ts`.
     *
     * **`{ "type": "string" }` is the exception, and it is dropped rather than refused**
     * (`TP-38`). A JSON object's keys are strings in every version of the spec, so that one says
     * nothing a reader or a generator does not already know — it is what `z.record(z.string(),
     * …)` emits for a map whose keys are genuinely free, which `cms_texts` is: a content page
     * answers `{ title: …, "value1.body": … }` and the set of keys is whatever staff have typed.
     * An object with a property per key cannot express that at all, so refusing it would refuse
     * the one shape 3.0 *can* describe, as plain `additionalProperties`. Anything narrower — an
     * enum of keys, which is what `TP-54` hit — still throws.
     */
    if (key === 'propertyNames') {
      if (!isFreeStringKey(value)) {
        throw new Error(
          `${path || 'schema'}: OpenAPI 3.0 cannot describe a map's keys. ` +
            'Write it as an object with one optional property per key, not as a record.',
        );
      }
      continue;
    }

    // `z.literal(1)` — one allowed value. 2020-12 says `const`, which OpenAPI 3.0 has never had;
    // 3.0 spells the same thing as a single-member `enum`. Without this, orval refuses the whole
    // document — *"Property const is not expected to be here"* — which is how `TP-54`'s section
    // levels found it, and every `z.literal()` written from now on would have hit it.
    if (key === 'const') {
      out['enum'] = [value];
      continue;
    }

    out[key] = toOpenApi30(value, path === '' ? key : `${path}.${key}`);
  }

  return out;
}

/**
 * `{ "type": "string" }` and nothing else: keys that are not constrained at all.
 *
 * Checked by its own length, so `{ type: 'string', pattern: '^[a-z]+$' }` is **not** this and
 * still throws — a pattern on the keys is a real constraint that 3.0 would silently lose.
 */
function isFreeStringKey(value: unknown): boolean {
  return (
    value !== null &&
    typeof value === 'object' &&
    (value as Schema)['type'] === 'string' &&
    Object.keys(value as Schema).length === 1
  );
}

/** The `{ "type": "null" }` member zod adds to a union to say "or nothing". */
function isNullType(member: unknown): boolean {
  return (
    member !== null &&
    typeof member === 'object' &&
    (member as Schema)['type'] === 'null' &&
    Object.keys(member as Schema).length === 1
  );
}

/**
 * One zod schema as an OpenAPI schema object.
 *
 * `io` decides which side is described. A query schema coerces — `z.coerce.number()` accepts the
 * string `"3"` and produces the number `3` — so its *input* is text and its *output* is a
 * number. A response schema is only ever read one way.
 *
 * `unrepresentable: 'any'` keeps a schema that JSON Schema cannot express (a `Date`, say) from
 * failing the whole build: it becomes an unconstrained value, which is honest, where a thrown
 * error would leave the endpoint undocumented.
 */
export function jsonSchema(schema: ZodType, io: 'input' | 'output' = 'output'): Schema {
  return toOpenApi30(z.toJSONSchema(schema, { io, unrepresentable: 'any' })) as Schema;
}

/**
 * Every property of a query schema, as `@ApiQuery` decorators.
 *
 * Derived rather than listed, so a filter cannot be added to the schema and forgotten in the
 * documentation — which is exactly what had happened to all eight filters of `/programmes`.
 * A description comes from the schema's own `.describe()`, which means it is written once, in
 * the place that also enforces it.
 */
export function ApiQueriesFrom(schema: ZodType): MethodDecorator {
  const root = jsonSchema(schema, 'input');
  const properties = (root['properties'] ?? {}) as Record<string, Schema>;
  const required = new Set((root['required'] ?? []) as string[]);

  // A schema this decorator cannot read publishes **no parameters at all**, silently, and the
  // operation still looks finished: `TP-75`'s `GET /audit` reached the contract with eight
  // filters in its DTO and an empty `parameters` list, because the schema carried
  // `.meta({ id: 'AuditFilter' })` and `jsonSchema` answers a named schema with a `$ref`.
  // Throwing is the same call as `toOpenApi30` refusing `propertyNames` (`TP-54`): a translator
  // that quietly drops what it was given publishes a document nothing downstream can tell is
  // wrong. A query string is a list of parameters, never a model, so the id has no use here.
  if (Object.keys(properties).length === 0) {
    throw new Error(
      'ApiQueriesFrom was given a schema with no readable properties, so it would publish no ' +
        'query parameters. A `.meta({ id })` on the object is the usual cause: it makes ' +
        'jsonSchema answer with a $ref. Take the id off — a query string is parameters, not a ' +
        'model.',
    );
  }

  return applyDecorators(
    ...Object.entries(properties).map(([name, property]) => {
      const { description, ...rest } = property;
      return ApiQuery({
        name,
        required: required.has(name),
        ...(typeof description === 'string' ? { description } : {}),
        schema: rest,
      });
    }),
  );
}

/**
 * A path parameter, described from the schema that validates it.
 *
 * Nest documents a `@Param` as a bare name with no type and no sentence, so `slug` reached the
 * contract four times as nothing at all. The pattern it is checked against is the useful part:
 * it is what tells a reader that `/programmes/Nile Cruise` is a 422 and not a 404.
 *
 * The sentence comes from the schema's own `.describe()`, exactly as a query parameter's does,
 * so it is written once in the place that also enforces it.
 */
export function ApiParamFrom(name: string, schema: ZodType): MethodDecorator {
  const { description, ...rest } = jsonSchema(schema, 'input');

  return ApiParam({
    name,
    required: true,
    ...(typeof description === 'string' ? { description } : {}),
    schema: rest,
  });
}

/**
 * The body an endpoint accepts, described from the schema that validates it.
 *
 * The query twin of this reads every property off the schema because `@ApiQuery` is one
 * decorator per parameter; a body is one schema, so this is the whole of it. Same reason for
 * existing: without it a `POST` reaches the contract with no body at all, and a generated client
 * takes `unknown`.
 *
 * `io: 'input'` matters here more than anywhere — a sign-in body's `password` is a string going
 * in and is never anything going out, and a schema with a `.default()` is optional to the sender
 * and present to the handler.
 */
export function ApiBodyFrom(schema: ZodType, description?: string): MethodDecorator {
  const body = jsonSchema(schema, 'input');
  const { description: own, ...rest } = body;
  const sentence = description ?? (typeof own === 'string' ? own : undefined);

  return ApiBody({
    required: true,
    ...(sentence === undefined ? {} : { description: sentence }),
    schema: rest,
  });
}

/**
 * The failures an endpoint can answer with, every one of them a `ProblemDetails`.
 *
 * Worth stating because a client has to handle them: a 422 is a request to fix, a 404 is an
 * answer, and a 500 is ours. Each is listed once here rather than four times per controller.
 *
 * 422 is on every endpoint that reads anything — `ZodValidationPipe` raises `VALIDATION_FAILED`
 * for a parameter it cannot parse, including one a visitor typed into the address bar. 500 is on
 * all of them, because any of them can fail. The rest only where they can happen: 404 where
 * there is something to look up, 401 where a route needs a session or checks a password, 403
 * where a permission is asked for, 409 where the request was fine and the state was not, 429
 * where there is a limit.
 *
 * **403 arrived with the admin portal** (`TP-72`). It is what `RequirePermissionGuard` answers to
 * a signed-in person whose role does not reach the section, and to a customer or an agent who
 * reaches a staff route at all — so every guarded route can give it, and a client that has not
 * been told has no way to tell "sign in again" from "this is not yours".
 *
 * **502 arrived with the contact form** (`TP-40`). `UPSTREAM_FAILED` has been in the error list
 * since the start and no route had ever declared it, so a client reading any contract would have
 * seen "an outside service failed" as a possibility nowhere — which is the shape of fault
 * `TP-439` found in this document twice.
 *
 * **429 also documents its `Retry-After` header** (`TP-93`). A client that is told only "too many"
 * can say nothing better than "try again later", and a customer who waits thirty seconds and is
 * refused again reads that as broken rather than locked.
 */
export function ApiProblemResponses(
  options: {
    notFound?: string;
    unauthorized?: string;
    forbidden?: string;
    conflict?: string;
    tooManyRequests?: string;
    badGateway?: string;
  } = {},
): MethodDecorator {
  const problem = { $ref: '#/components/schemas/ProblemDetails' };

  return applyDecorators(
    ApiUnprocessableEntityResponse({
      description: 'A parameter did not match what this endpoint accepts. `details.fields` names each one.',
      schema: problem,
    }),
    ...(options.notFound === undefined
      ? []
      : [ApiNotFoundResponse({ description: options.notFound, schema: problem })]),
    ...(options.unauthorized === undefined
      ? []
      : [ApiUnauthorizedResponse({ description: options.unauthorized, schema: problem })]),
    ...(options.forbidden === undefined
      ? []
      : [ApiForbiddenResponse({ description: options.forbidden, schema: problem })]),
    ...(options.conflict === undefined
      ? []
      : [ApiConflictResponse({ description: options.conflict, schema: problem })]),
    ...(options.tooManyRequests === undefined
      ? []
      : [
          ApiTooManyRequestsResponse({
            description: options.tooManyRequests,
            schema: problem,
            headers: {
              'Retry-After': {
                description: 'How many seconds to wait before trying again.',
                schema: { type: 'integer', minimum: 1, example: 900 },
              },
            },
          }),
        ]),
    ...(options.badGateway === undefined
      ? []
      : [ApiBadGatewayResponse({ description: options.badGateway, schema: problem })]),
    ApiInternalServerErrorResponse({
      description: 'Ours, not yours. `requestId` is the same id as the log line.',
      schema: problem,
    }),
  );
}

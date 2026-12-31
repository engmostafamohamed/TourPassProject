import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { CONTRACT_PORTALS, type ContractPortal, ERROR_CODES, portalOfPath } from '@tourpass/shared';

/**
 * One OpenAPI document per portal, built from the running application.
 *
 * The frontend's only view of the API is these files (D6): each app generates its client from
 * its own portal's file and cannot see another portal's endpoints — not because it is asked not
 * to look, but because the types are not there to import.
 *
 * Nest can build one document for the whole application. Splitting it is this file's job, and it
 * is done on the route prefix rather than on a list of modules, because the prefix is already
 * what decides which portal a request belongs to (`@tourpass/shared` `portalOfPath`). One rule,
 * used by the session middleware and by this, so the two cannot drift.
 */

/** The shape Nest's `createDocument` returns, as far as this file needs to know it. */
interface OpenApiDocument {
  openapi: string;
  info: unknown;
  paths: Record<string, unknown>;
  components?: { schemas?: Record<string, unknown>; [key: string]: unknown };
  tags?: unknown[];
  [key: string]: unknown;
}

/**
 * The error body, as every endpoint can return it.
 *
 * Written here rather than decorated onto a class, so the list of codes comes from
 * `ERROR_CODES` itself: adding a code changes the committed contract, and the contract check
 * puts that change in front of a reviewer. A hand-kept copy of the list would drift.
 */
function problemDetailsSchema(): Record<string, unknown> {
  return {
    type: 'object',
    description:
      'RFC 9457 problem details, with a stable `code` added — a client branches on the name, ' +
      'not on the sentence. Returned by any endpoint, with the status the code carries.',
    required: ['code', 'status', 'title', 'requestId'],
    properties: {
      code: {
        type: 'string',
        enum: Object.keys(ERROR_CODES),
        description: 'Never renamed and never reused, so a client may depend on it.',
      },
      status: { type: 'integer', example: 409 },
      title: {
        type: 'string',
        description: "For the developer reading it. The text a person sees is the client's.",
      },
      details: {
        type: 'object',
        additionalProperties: true,
        description:
          'Safe extra facts about the failure: how many seats are left, when to retry, a fresh ' +
          'quote id. `fields` is the one place an input is named (`D51`); everything else is a ' +
          'fact about the failure rather than something a person can correct.',
        properties: {
          fields: {
            type: 'array',
            items: { $ref: '#/components/schemas/FieldProblem' },
            description: 'Which inputs were wrong. One entry for a conflict about a single field.',
          },
          checklist: {
            type: 'array',
            // Described inline rather than as a named model, and the reason is which documents it
            // would land in: `FieldProblem` is a root of the walk because *any* endpoint can
            // answer a validation failure, while this comes from one admin route. `UC-S07` is
            // where the same shape becomes a response model, referenced by a route that returns
            // it, which is where a named model earns its place (`D73`).
            items: {
              type: 'object',
              required: ['key', 'tab', 'message'],
              properties: {
                key: { type: 'string', example: 'titleAr' },
                tab: { type: 'string', example: 'basics' },
                message: { type: 'string' },
              },
            },
            description:
              'What is still missing before a programme may go on the website, each item with ' +
              'the editor tab that fixes it. Sent with `PROGRAMME_NOT_READY`; it is deliberately ' +
              'not `fields`, because none of it is an input of the request that was refused.',
          },
        },
      },
      requestId: {
        type: 'string',
        description: 'The same id as the x-request-id header and the log line.',
      },
    },
  };
}

/**
 * One input the request got wrong (`D51`, `TP-454`).
 *
 * Written here rather than generated from a zod schema, because no request body holds it: it is
 * the shape of an *answer*, and the only schema a response-side model could be generated from
 * would be one written for this and nothing else.
 */
function fieldProblemSchema(): Record<string, unknown> {
  return {
    type: 'object',
    description:
      'Which input was wrong and why. The one shape for this: a validation failure lists several, ' +
      'a conflict about one field lists one.',
    required: ['path', 'reason', 'message'],
    properties: {
      path: {
        type: 'string',
        example: 'lead.email',
        description: 'A dotted path into the request body, so a form can find the control.',
      },
      reason: {
        type: 'string',
        example: 'lead_email_invalid',
        description: 'A stable name for why, never renamed and never reused. Branch on this.',
      },
      message: {
        type: 'string',
        description: "For the developer reading it. The text a person sees is the client's.",
      },
    },
  };
}

/** Builds the whole-application document. One call; the portals are cut from it afterwards. */
export function buildDocument(app: INestApplication): OpenApiDocument {
  const config = new DocumentBuilder()
    .setTitle('TourPass API')
    .setDescription('Tour booking in Egypt. Errors follow RFC 9457 with a stable `code`; see ProblemDetails.')
    .setVersion('v1')
    .addCookieAuth('tp_customer', { type: 'apiKey', in: 'cookie' }, 'customer')
    .addCookieAuth('tp_agent', { type: 'apiKey', in: 'cookie' }, 'agent')
    .addCookieAuth('tp_staff', { type: 'apiKey', in: 'cookie' }, 'staff')
    .build();

  const document = SwaggerModule.createDocument(app, config) as unknown as OpenApiDocument;
  const hoisted = hoistDefinitions(document);

  document.components = {
    ...document.components,
    schemas: {
      ...document.components?.schemas,
      ...hoisted,
      ProblemDetails: problemDetailsSchema(),
      FieldProblem: fieldProblemSchema(),
    },
  };

  return document;
}

/**
 * Moves the models zod names into `components/schemas`, and points the document at them there.
 *
 * A zod schema given `.meta({ id })` is emitted as `$defs` beside the schema that uses it, with
 * `$ref: '#/$defs/City'`. That is correct JSON Schema and invalid OpenAPI, which has one place
 * for models and calls it `components/schemas` — orval refuses the document outright with
 * "Property $defs is not expected to be here".
 *
 * Hoisting rather than inlining is the point: a reader of the page, and a generated client, both
 * get `City`, `Place` and `Translated` by name instead of the same anonymous object written out
 * nine times.
 *
 * A name used twice for two different shapes would be a model silently replaced by another, so
 * it throws. Better a failed build than a contract that describes the wrong body.
 */
function hoistDefinitions(document: OpenApiDocument): Record<string, unknown> {
  const models: Record<string, unknown> = {};

  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (node === null || typeof node !== 'object') return node;

    const source = node as Record<string, unknown>;
    const out: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(source)) {
      if (key === '$defs') {
        for (const [name, model] of Object.entries(value as Record<string, unknown>)) {
          const lifted = walk(model);
          const existing = models[name];
          if (existing !== undefined && JSON.stringify(existing) !== JSON.stringify(lifted)) {
            throw new Error(`Two different schemas are both called ${name}. Give one of them another id.`);
          }
          models[name] = lifted;
        }
        continue;
      }

      if (key === '$ref' && typeof value === 'string' && value.startsWith('#/$defs/')) {
        out[key] = value.replace('#/$defs/', '#/components/schemas/');
        continue;
      }

      out[key] = walk(value);
    }

    return out;
  };

  document.paths = walk(document.paths) as OpenApiDocument['paths'];
  return models;
}

/**
 * Swagger UI, one page per portal, at `/api/docs/<portal>`.
 *
 * The committed `openapi/*.json` files are the contract; this serves the same documents from the
 * running application, so an endpoint can be read and tried in a browser with no account, no
 * Postman and nothing installed. Without it the only way to see the API is to read JSON or to
 * guess a URL, which is how a parameter gets missed.
 *
 * One page per portal rather than one for all four, for the same reason there are four contracts:
 * nobody working on the website should have to scroll past the admin's routes to find theirs.
 *
 * **Never in production.** The admin document is a map of the whole back office — every route,
 * every field, every error code. Behind a login that is a reference; in front of one it is a
 * list of things to try. `main.ts` decides, because that is where the application is wired and
 * where a reader will look for it.
 */
export function serveDocs(app: INestApplication, whole: OpenApiDocument): void {
  for (const portal of CONTRACT_PORTALS) {
    SwaggerModule.setup(
      `api/docs/${portal}`,
      app,
      documentForPortal(whole, portal) as unknown as Parameters<typeof SwaggerModule.setup>[2],
      {
        customSiteTitle: `TourPass API — ${portal}`,
        // The raw document, beside the page: a generated client or another tool needs the JSON,
        // and this way the served contract and the page can never disagree.
        jsonDocumentUrl: `api/docs/${portal}/json`,
        swaggerOptions: { displayRequestDuration: true, persistAuthorization: true },
      },
    );
  }
}

/**
 * The route under the portal, with the part the server URL already carries taken off.
 *
 * `servers` says `/api/v1/website` and the path said `/website/programmes`, so everything that
 * reads a contract the way a contract is meant to be read — Swagger UI's "try it", an API
 * client, a generated SDK — built `/api/v1/website/website/programmes` and got a 404. Nothing
 * had noticed because nothing had called the API from its contract: the website's pages fetch
 * with a base URL of their own, and the generated client had never been wired to anything.
 *
 * Stripping here rather than changing `servers` keeps one address in one place: the portal's
 * prefix belongs to the server, and the path is what follows it.
 */
function withoutPortalPrefix(path: string, portal: ContractPortal): string {
  const marker = `/${portal}`;
  const at = path.indexOf(marker);
  if (at === -1) return path;

  const rest = path.slice(at + marker.length);
  // `/website` itself, with nothing after it, is the portal's own root.
  return rest === '' ? '/' : rest;
}

/**
 * The document for one portal: its paths, and only the schemas those paths can reach.
 *
 * Pruning matters. Without it every portal's file would carry every other portal's models, and
 * the website's generated client would contain the admin's types — which is the thing the split
 * into four contracts exists to prevent (D34).
 */
export function documentForPortal(whole: OpenApiDocument, portal: ContractPortal): OpenApiDocument {
  const paths = Object.fromEntries(
    Object.entries(whole.paths)
      .filter(([path]) => portalOfPath(path) === portal)
      .map(([path, operations]) => [withoutPortalPrefix(path, portal), operations]),
  );

  const schemas = whole.components?.schemas ?? {};
  // Every endpoint can fail, so the error body belongs in every contract whether or not a path
  // happens to name it — and so does whatever it points at. `ProblemDetails.details.fields` refs
  // `FieldProblem` (`D51`), and a kept schema whose `$ref` was pruned is a dangling reference:
  // orval refuses such a document outright. Keeping it as a *root* rather than adding the name
  // afterwards is what makes the walk follow it.
  const kept = reachableSchemas(paths, schemas, ['ProblemDetails']);

  return {
    ...whole,
    info: { ...(whole.info as object), title: `TourPass API — ${portal}` },
    servers: [{ url: `/api/v1/${portal}`, description: `The ${portal} portal` }],
    paths,
    components: {
      ...whole.components,
      schemas: Object.fromEntries(Object.entries(schemas).filter(([name]) => kept.has(name))),
    },
  };
}

/**
 * The names of every schema these paths use, following `$ref` through the schemas themselves.
 *
 * A schema reached only by another schema still has to be kept, or the file references a
 * definition it does not contain — which generates a client that will not compile.
 */
function reachableSchemas(
  paths: Record<string, unknown>,
  schemas: Record<string, unknown>,
  alwaysKeep: readonly string[] = [],
): Set<string> {
  const reached = new Set<string>();
  const queue = [...refsIn(paths), ...alwaysKeep];

  while (queue.length > 0) {
    const name = queue.pop();
    if (!name || reached.has(name)) continue;
    reached.add(name);
    const schema = schemas[name];
    if (schema) queue.push(...refsIn(schema));
  }

  return reached;
}

const REF_PREFIX = '#/components/schemas/';

/** Every schema name a value mentions, at any depth. */
function refsIn(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(refsIn);
  if (value === null || typeof value !== 'object') return [];

  return Object.entries(value).flatMap(([key, child]) =>
    key === '$ref' && typeof child === 'string' && child.startsWith(REF_PREFIX)
      ? [child.slice(REF_PREFIX.length)]
      : refsIn(child),
  );
}

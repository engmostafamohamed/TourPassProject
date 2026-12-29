import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { CONTRACT_PORTALS } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

/**
 * What every published operation must say, checked against the committed contracts.
 *
 * `contract-check` in CI proves the files match the code. This proves the files are worth
 * matching: before it, all eight website paths carried a bare 200 with no shape at all, every
 * one of `/programmes`' ten query parameters was missing, and `ProblemDetails` sat in the
 * document with nothing referring to it. Everything still type-checked and every test passed,
 * because nothing had ever looked.
 *
 * It reads the files rather than building a document, so it fails in the same place a reader
 * would notice: an endpoint added without its shapes leaves a contract that cannot be imported
 * into an API client, and that is what this refuses.
 */

interface Response {
  description?: string;
  content?: Record<string, { schema?: unknown }>;
}

interface Operation {
  summary?: string;
  description?: string;
  parameters?: { name: string; description?: string; required?: boolean; schema?: unknown }[];
  requestBody?: { required?: boolean; content?: Record<string, { schema?: unknown }> };
  responses?: Record<string, Response>;
}

const DOCUMENTS = CONTRACT_PORTALS.map((portal) => ({
  portal,
  document: JSON.parse(readFileSync(join(process.cwd(), 'openapi', `${portal}.json`), 'utf8')) as {
    paths: Record<string, Record<string, Operation>>;
  },
}));

/** Every operation in every contract, as `GET /website/programmes` and its body. */
function operations(): { where: string; operation: Operation }[] {
  return DOCUMENTS.flatMap(({ document }) =>
    Object.entries(document.paths).flatMap(([path, methods]) =>
      Object.entries(methods).map(([method, operation]) => ({
        where: `${method.toUpperCase()} ${path}`,
        operation,
      })),
    ),
  );
}

/** The one 2xx an operation declares, with its status. */
function successOf(operation: Operation): [string | undefined, Response | undefined] {
  const entry = Object.entries(operation.responses ?? {}).find(([status]) => status.startsWith('2'));
  return entry ?? [undefined, undefined];
}

describe('the published contracts', () => {
  it('has at least the website, so an empty read cannot pass as a clean one', () => {
    const website = DOCUMENTS.find((d) => d.portal === 'website');
    expect(Object.keys(website?.document.paths ?? {}).length).toBeGreaterThan(0);
  });

  it("addresses every path from the portal's server URL, and not past it again", () => {
    for (const { portal, document } of DOCUMENTS) {
      const server = (document as unknown as { servers?: { url: string }[] }).servers?.[0]?.url;
      expect(server, `${portal} names no server`).toBe(`/api/v1/${portal}`);

      for (const path of Object.keys(document.paths)) {
        // The fault this exists for: a path of `/website/programmes` under a server of
        // `/api/v1/website` makes every client ask for `/api/v1/website/website/programmes`.
        expect(path.startsWith(`/${portal}/`), `${path} repeats the portal the server already names`).toBe(
          false,
        );
        expect(path.startsWith('/api/'), `${path} repeats the prefix the server already names`).toBe(false);
      }
    }
  });

  it.each(operations())('$where says what it returns', ({ operation }) => {
    // The success status is whichever 2xx the operation declares: a `GET` answers 200, creating
    // something answers 201, and signing out answers 204. Asking only about 200 passed every
    // website endpoint and then failed the first `POST` written — which was the check being
    // narrower than the contract, not the contract being wrong.
    const [status, success] = successOf(operation);
    expect(success, 'an operation with no success response at all').toBeDefined();
    expect(success?.description, 'a success needs a sentence').toBeTruthy();

    // 204 is "nothing came back", so there is nothing to describe the shape of. Every other
    // success carries a body, and a body with no schema gives a client a URL and a guess.
    //
    // **Whatever media type it declares, not `application/json` specifically.** Asking only
    // about JSON was the same mistake as asking only about status 200: narrower than the
    // contract, and it would have failed the first operation that answers with a file
    // (`GET /invoices/:number/pdf`, `TP-51`) for being correct.
    if (status !== '204') {
      const bodies = Object.values(success?.content ?? {});
      expect(bodies.length, 'a success with a status that promises a body and no content').toBeGreaterThan(0);
      for (const [type, body] of Object.entries(success?.content ?? {})) {
        expect(
          body.schema,
          `the ${type} body has no schema — without one a client gets a URL and a guess`,
        ).toBeDefined();
      }
    }
  });

  it.each(operations())('$where says how it fails', ({ operation }) => {
    // Any endpoint that reads a parameter can be sent a bad one, and all of them can fail.
    for (const status of ['422', '500']) {
      const response = operation.responses?.[status];
      expect(response?.description, `${status} is missing`).toBeTruthy();
      expect(response?.content?.['application/json']?.schema).toEqual({
        $ref: '#/components/schemas/ProblemDetails',
      });
    }
  });

  // The body is the parameter story again, one layer in: without `ApiBodyFrom` a `POST`
  // reaches the contract with no body at all, and a generated client takes `unknown` for the
  // one argument that matters. Written from the zod schema that validates it, so the two
  // cannot drift.
  //
  // **Any content type, not only JSON** (`TP-56`). The photograph upload takes the image as the
  // whole body with its format in `Content-Type`, so it is described under `image/jpeg` and the
  // rest; asking only for `application/json` failed a described body for not being JSON, which is
  // the check being narrower than the contract — the same correction `TP-48` made when this spec
  // asked every operation for a 200 and the first `POST` answered 201.
  it.each(operations())('$where describes the body it takes, if it takes one', ({ operation }) => {
    if (!operation.requestBody) return;

    const described = Object.values(operation.requestBody.content ?? {}).filter(
      (media) => media?.schema !== undefined,
    );

    expect(described.length, 'a request body with no schema under any content type').toBeGreaterThan(0);
  });

  it.each(operations())('$where is written for someone to read', ({ operation }) => {
    expect(operation.summary).toBeTruthy();
    expect(operation.description).toBeTruthy();
  });

  it.each(operations())('$where types every parameter it takes', ({ operation }) => {
    for (const parameter of operation.parameters ?? []) {
      expect(parameter.schema, `${parameter.name} has no type`).toBeDefined();
    }
  });

  // A typed parameter with no sentence is a bare name in an API client and in a generated SDK:
  // `featured` says nothing about what `true` keeps, and `slug` reached the contract four times
  // as nothing at all. The sentence lives on the zod schema, which is also what enforces it, so
  // this failing means a `.describe()` is missing rather than that a second place needs editing.
  it.each(operations())('$where describes every parameter it takes', ({ operation }) => {
    for (const parameter of operation.parameters ?? []) {
      expect(parameter.description, `${parameter.name} has no description`).toBeTruthy();
    }
  });

  // **There is deliberately no test that an operation has any parameters at all**, although an
  // operation with none passes both tests above while publishing nothing — which is how
  // `GET /audit` reached the contract with eight filters in its DTO and an empty list. The rule
  // cannot be written here: `GET /cities` and `GET /settings` take no input and are right not
  // to, and every operation declares a 422 because `ApiProblemResponses` adds one. A first
  // attempt at "a `GET` that declares a 422 names its parameters" failed twenty operations that
  // were all correct. The guard is in `ApiQueriesFrom`, which throws when it is handed a schema
  // it cannot read — at the point of the mistake, where it can also say what to do about it.
  it('keeps the error body in every contract, including the portals with no paths yet', () => {
    for (const { portal, document } of DOCUMENTS) {
      const schemas = (document as unknown as { components?: { schemas?: Record<string, unknown> } })
        .components?.schemas;
      expect(schemas?.['ProblemDetails'], `${portal} has no ProblemDetails`).toBeDefined();
    }
  });

  // `details.fields` is the one shape for "which input was wrong" (`D51`), and a contract that
  // describes it as a bare object is a contract a client has to guess at — which is how six
  // shapes grew in the first place. Every portal carries the model, because every portal can
  // refuse a body.
  it('TP-454 describes the one shape a field problem has, in every contract', () => {
    for (const { portal, document } of DOCUMENTS) {
      const components = (
        document as unknown as {
          components?: { schemas?: Record<string, { properties?: Record<string, unknown> }> };
        }
      ).components;
      const schemas = components?.schemas;

      expect(schemas?.['FieldProblem'], `${portal} has no FieldProblem`).toBeDefined();
      expect(schemas?.['FieldProblem']).toMatchObject({
        required: ['path', 'reason', 'message'],
      });

      const details = schemas?.['ProblemDetails']?.properties?.['details'] as
        { properties?: { fields?: { items?: { $ref?: string } } } } | undefined;
      expect(details?.properties?.fields?.items?.$ref, `${portal} does not point details.fields at it`).toBe(
        '#/components/schemas/FieldProblem',
      );
    }
  });
});

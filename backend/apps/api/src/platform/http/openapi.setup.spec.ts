import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { afterEach, describe, expect, it } from 'vitest';

import { documentForPortal, serveDocs } from './openapi.setup.js';

/**
 * A document shaped like the one Nest produces, with paths in three portals and schemas that
 * reference each other. There are no endpoints in the product yet, so the split is proved
 * against this rather than against four empty files.
 */
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const WHOLE = {
  openapi: '3.0.0',
  info: { title: 'TourPass API', version: 'v1' },
  paths: {
    '/api/v1/website/programmes': {
      get: { responses: { '200': { content: { 'application/json': { schema: ref('Programme') } } } } },
    },
    '/api/v1/client/bookings': {
      get: { responses: { '200': { content: { 'application/json': { schema: ref('Booking') } } } } },
    },
    '/api/v1/admin/staff': {
      post: {
        requestBody: { content: { 'application/json': { schema: ref('StaffInput') } } },
        responses: { '201': { content: { 'application/json': { schema: ref('Staff') } } } },
      },
    },
    // Not in any portal: the service route the health check answers on.
    '/api/v1': { get: { responses: { '200': {} } } },
  },
  components: {
    securitySchemes: { staff: { type: 'apiKey' } },
    schemas: {
      Programme: { type: 'object', properties: { city: ref('City') } },
      City: { type: 'object' },
      Booking: { type: 'object', properties: { programme: ref('Programme') } },
      Staff: { type: 'object', properties: { role: ref('Role') } },
      StaffInput: { type: 'object' },
      Role: { type: 'object', properties: { permissions: { type: 'array', items: ref('Permission') } } },
      Permission: { type: 'object' },
      Orphan: { type: 'object' },
      ProblemDetails: { type: 'object' },
    },
  },
};

const pathsOf = (portal: 'website' | 'client' | 'agent' | 'admin') =>
  Object.keys(documentForPortal(WHOLE, portal).paths);

const schemasOf = (portal: 'website' | 'client' | 'agent' | 'admin') =>
  Object.keys(documentForPortal(WHOLE, portal).components?.schemas ?? {}).sort();

describe('splitting the document by portal', () => {
  it('gives each portal its own paths and nobody else’s', () => {
    // Relative to the portal's own server URL, which already carries /api/v1/<portal>.
    expect(pathsOf('website')).toEqual(['/programmes']);
    expect(pathsOf('client')).toEqual(['/bookings']);
    expect(pathsOf('admin')).toEqual(['/staff']);
  });

  it('leaves a portal with no endpoints empty rather than giving it everything', () => {
    expect(pathsOf('agent')).toEqual([]);
  });

  it('drops a path that belongs to no portal', () => {
    for (const portal of ['website', 'client', 'agent', 'admin'] as const) {
      expect(documentForPortal(WHOLE, portal).paths).not.toHaveProperty('/api/v1');
    }
  });

  it('names the portal in the title and the server', () => {
    const document = documentForPortal(WHOLE, 'admin');
    expect((document.info as { title: string }).title).toBe('TourPass API — admin');
    expect(document.servers).toEqual([{ url: '/api/v1/admin', description: 'The admin portal' }]);
  });

  it('keeps what every document needs, such as the security schemes', () => {
    expect(documentForPortal(WHOLE, 'website').components?.securitySchemes).toEqual({
      staff: { type: 'apiKey' },
    });
  });
});

describe('pruning the schemas', () => {
  it('keeps only what the portal’s own paths reach', () => {
    // Programme → City. The admin's Staff and the client's Booking must not be here: shipping
    // them is exactly what four separate contracts exist to prevent.
    expect(schemasOf('website')).toEqual(['City', 'ProblemDetails', 'Programme']);
  });

  it('follows a reference through another schema, not just one level', () => {
    // Staff → Role → Permission. Stopping at the first level would produce a file that refers
    // to a definition it does not contain, and a client that will not compile.
    expect(schemasOf('admin')).toEqual(['Permission', 'ProblemDetails', 'Role', 'Staff', 'StaffInput']);
  });

  it('keeps a schema reached through a request body, not only through a response', () => {
    expect(schemasOf('admin')).toContain('StaffInput');
  });

  it('drops a schema nothing reaches', () => {
    for (const portal of ['website', 'client', 'agent', 'admin'] as const) {
      expect(schemasOf(portal)).not.toContain('Orphan');
    }
  });

  it('keeps the error body even where no path names it', () => {
    // Every endpoint can fail, and a portal with no endpoints yet still needs the type.
    expect(schemasOf('agent')).toEqual(['ProblemDetails']);
  });
});

/**
 * Mounting the pages, on a module with nothing in it: `serveDocs` is given the document, so
 * this proves where the pages land without building the whole application a second time.
 */
@Module({})
class EmptyModule {}

describe('serving the documentation', () => {
  let app: Awaited<ReturnType<typeof NestFactory.create>> | undefined;

  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  /** Every path Express has a handler for, which is where Swagger puts the page and the JSON. */
  async function mountedPaths(): Promise<string[]> {
    app = await NestFactory.create(EmptyModule, { logger: false });
    serveDocs(app, WHOLE as unknown as Parameters<typeof serveDocs>[1]);
    await app.init();

    const instance = app.getHttpAdapter().getInstance() as {
      router?: { stack?: { route?: { path?: string } }[] };
    };

    return (instance.router?.stack ?? [])
      .map((layer) => layer.route?.path)
      .filter((path): path is string => typeof path === 'string');
  }

  it('gives every portal a page and its raw document', async () => {
    const paths = await mountedPaths();

    for (const portal of ['website', 'client', 'agent', 'admin']) {
      expect(paths).toContain(`/api/docs/${portal}`);
      expect(paths).toContain(`/api/docs/${portal}/json`);
    }
  });

  it('mounts outside the versioned prefix, so it is not an endpoint of any portal', async () => {
    const paths = await mountedPaths();

    // `/api/v1/...` belongs to the portals and is matched against their session cookies (D39).
    // A page under it would be one more route the guards have to reason about.
    expect(paths.filter((path) => path.startsWith('/api/docs/'))).not.toHaveLength(0);
    expect(paths.some((path) => path.startsWith('/api/v1/'))).toBe(false);
  });
});

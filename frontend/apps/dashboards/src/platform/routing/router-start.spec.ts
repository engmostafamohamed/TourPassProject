import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * A portal configures itself before its router exists, and in that order.
 *
 * **`createBrowserRouter` ends with `.initialize()`**, so calling it runs the initial location's
 * loaders there and then — not when `<RouterProvider>` mounts. A `router.tsx` that called it at
 * the top level therefore ran the session guard while `main.tsx` was still working through its
 * import list, before `configureApi` had said where the API is. `apiFetch` then has an empty
 * origin, which means same-origin: the guard asked the dashboard's own dev server for
 * `/auth/me`, got `index.html` with a 200, and the whole portal died on
 * `Unexpected token '<', "<!doctype "... is not valid JSON`.
 *
 * Both portals were broken that way from the day each got a router, and nothing caught it: every
 * page here is tested with `renderToStaticMarkup`, which never goes near a router, and the
 * walk-throughs asked the API with `curl` and the dev server for its modules. Only opening the
 * page in a browser shows it.
 *
 * So this reads the two entry points as text. The order of three calls is the whole of the fix
 * and it cannot be typed: an editor that sorts imports is enough to undo it, which is also why
 * the router is a factory rather than a module-scope value.
 */

const portals = [
  { portal: 'client', factory: 'createClientRouter' },
  { portal: 'admin', factory: 'createAdminRouter' },
];

function source(portal: string, file: string): string {
  return readFileSync(join(import.meta.dirname, '..', '..', 'portals', portal, file), 'utf8');
}

describe.each(portals)('the $portal portal starts in order', ({ portal, factory }) => {
  it('builds its router in a factory, never at import time', () => {
    const router = source(portal, 'router.tsx');

    expect(router).toContain(`export function ${factory}()`);
    expect(router).not.toMatch(/export const router\s*=/u);
  });

  it('says where the API is before the first loader can ask', () => {
    const main = source(portal, 'main.tsx');

    const configured = main.indexOf('configureApi(');
    const started = main.indexOf('startI18n()');
    const built = main.indexOf(`${factory}()`);

    expect(configured).toBeGreaterThan(-1);
    expect(built).toBeGreaterThan(configured);
    expect(built).toBeGreaterThan(started);
  });
});

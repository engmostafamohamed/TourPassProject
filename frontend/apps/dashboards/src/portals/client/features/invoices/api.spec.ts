import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { invoicePdfUrl } from './api';
import { invoicePath } from './paths';

/**
 * `TP-51`. Where the PDF is, and where a document is in this app.
 *
 * **The address is derived from the hostname, never written down.** That is `TP-85`'s ruling and
 * the reason `apiUrlFor` exists: the three dashboards are built once and one image serves every
 * environment, so a link with an origin baked into it would send a customer on
 * `app.tourpass.com` to their own machine. These assert the *whole* address rather than the
 * path, because the origin is the half that was wrong before.
 */

const location = globalThis.location as unknown;

beforeEach(() => {
  // `vitest.config.mts` runs this app in `node`, so there is no `location` at all. A hostname is
  // the one thing `apiUrlFor` reads and there is no shape here that can be wrong — unlike the
  // request and Prisma-error doubles `CLAUDE.md` records, which were plausible and fiction.
  Object.defineProperty(globalThis, 'location', {
    value: { hostname: 'app.tourpass.com' },
    configurable: true,
  });
});

afterEach(() => {
  Object.defineProperty(globalThis, 'location', { value: location, configurable: true });
});

describe('invoicePdfUrl (TP-51)', () => {
  it('asks this environment’s API, in the language the dashboard is showing', () => {
    expect(invoicePdfUrl('TPI-2026-0007', 'en')).toBe(
      'https://api.tourpass.com/api/v1/client/invoices/TPI-2026-0007/pdf?lang=en',
    );
    expect(invoicePdfUrl('TPI-2026-0007', 'ar')).toBe(
      'https://api.tourpass.com/api/v1/client/invoices/TPI-2026-0007/pdf?lang=ar',
    );
  });

  it('follows the environment, so a staging dashboard never asks production', () => {
    Object.defineProperty(globalThis, 'location', {
      value: { hostname: 'app.staging.tourpass.com' },
      configurable: true,
    });

    expect(invoicePdfUrl('TPC-2026-0001', 'en')).toBe(
      'https://api.staging.tourpass.com/api/v1/client/invoices/TPC-2026-0001/pdf?lang=en',
    );
  });

  it('escapes the number, so nothing in it can be read as more of the address', () => {
    expect(invoicePdfUrl('TPI-2026-0007/../me', 'en')).toContain('/invoices/TPI-2026-0007%2F..%2Fme/pdf');
  });
});

describe('invoicePath (TP-51)', () => {
  it('addresses a document by its number', () => {
    expect(invoicePath('TPI-2026-0007')).toBe('/invoices/TPI-2026-0007');
    expect(invoicePath('TPC-2026-0001')).toBe('/invoices/TPC-2026-0001');
  });

  it('escapes it too', () => {
    expect(invoicePath('a/b')).toBe('/invoices/a%2Fb');
  });
});

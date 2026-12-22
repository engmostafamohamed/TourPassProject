import { afterEach, describe, expect, it, vi } from 'vitest';

import { apiBase } from './api';

/**
 * Where the website asks the API.
 *
 * Worth a test of its own because the way this goes wrong is silent. A fallback address is a
 * developer's convenience and a deployed outage: the renderer asks the machine it is running
 * on, nothing answers, every page shows "could not be loaded", and the log says a connection
 * was refused — which reads as the API being down rather than as a variable nobody set. The
 * API's own `PUBLIC_API_URL` had the same shape and was handing Paymob a localhost callback.
 */
describe('apiBase', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('asks the address the server was given', () => {
    vi.stubEnv('API_URL', 'http://api:4000/api/v1/website');

    expect(apiBase()).toBe('http://api:4000/api/v1/website');
  });

  // These pages render on the server, so the request goes container-to-container and the
  // browser's address is the wrong one. It is still better than nothing when only it is set.
  it('prefers the server address over the browser one', () => {
    vi.stubEnv('API_URL', 'http://api:4000/api/v1/website');
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.tourpass.com/api/v1/website');

    expect(apiBase()).toBe('http://api:4000/api/v1/website');
  });

  it('falls back to the browser address when that is all there is', () => {
    vi.stubEnv('API_URL', undefined);
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.tourpass.com/api/v1/website');

    expect(apiBase()).toBe('https://api.tourpass.com/api/v1/website');
  });

  it('falls back to this machine for a developer who has set neither', () => {
    vi.stubEnv('API_URL', undefined);
    vi.stubEnv('NEXT_PUBLIC_API_URL', undefined);
    vi.stubEnv('NODE_ENV', 'development');

    expect(apiBase()).toBe('http://localhost:4000/api/v1/website');
  });

  it('refuses to guess in production, where this machine is never the answer', () => {
    vi.stubEnv('API_URL', undefined);
    vi.stubEnv('NEXT_PUBLIC_API_URL', undefined);
    vi.stubEnv('NODE_ENV', 'production');

    expect(() => apiBase()).toThrowError(/API_URL is not set/);
  });

  /**
   * The first version of the refusal above asked `NODE_ENV` alone and broke `next build`, which
   * sets it to `production` and then prerenders every page with no API running anywhere — CI
   * builds the image from a clean checkout. Building is not serving, and only the phase says
   * which one this is.
   */
  it('does not refuse during the build, which runs as production with nothing to ask', () => {
    vi.stubEnv('API_URL', undefined);
    vi.stubEnv('NEXT_PUBLIC_API_URL', undefined);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');

    expect(apiBase()).toBe('http://localhost:4000/api/v1/website');
  });
});

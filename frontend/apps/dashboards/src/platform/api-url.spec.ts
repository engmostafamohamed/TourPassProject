import { describe, expect, it } from 'vitest';

import { apiUrlFor } from './api-url';

/**
 * `TP-85`. These exist because the bug they guard against is invisible everywhere it is cheap to
 * look: the old `http://localhost:4000` fallback type-checked, passed every test, worked on every
 * developer's machine, and would have made each deployed dashboard call the visitor's own
 * computer. Only a browser on a real hostname would ever have shown it.
 */
describe('apiUrlFor (TP-85)', () => {
  it.each([
    ['app.tourpass.com', 'https://api.tourpass.com/api/v1/client'],
    ['app.staging.tourpass.com', 'https://api.staging.tourpass.com/api/v1/client'],
  ])('TP-85 on %s asks %s', (host, expected) => {
    expect(apiUrlFor('client', host)).toBe(expected);
  });

  it('TP-85 keeps the portal, so admin never asks the client endpoints', () => {
    expect(apiUrlFor('admin', 'admin.tourpass.com')).toBe('https://api.tourpass.com/api/v1/admin');
    expect(apiUrlFor('agent', 'partners.tourpass.com')).toBe('https://api.tourpass.com/api/v1/agent');
  });

  // `127.0.0.1` is the one that caught the first version of this function: it has four labels,
  // so a rule that only counted dots turned it into `https://api.0.0.1`.
  it.each(['localhost', '127.0.0.1', '192.168.1.14', '::1', 'tourpass.com'])(
    'TP-85 on %s falls back to the local API',
    (host) => {
      expect(apiUrlFor('client', host)).toBe('http://localhost:4000/api/v1/client');
    },
  );
});

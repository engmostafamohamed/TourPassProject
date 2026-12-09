import { describe, expect, it } from 'vitest';

import { audienceForPath } from './portal-audience.js';

describe('audienceForPath', () => {
  it('reads the portal out of the path, with or without the global prefix', () => {
    expect(audienceForPath('/api/v1/admin/bookings')).toBe('staff');
    expect(audienceForPath('/admin/bookings')).toBe('staff');
    expect(audienceForPath('/api/v1/client/bookings/123')).toBe('customer');
    expect(audienceForPath('/api/v1/agent/stats')).toBe('agent');
  });

  it('reads a customer session on the public website, because the cookie is shared', () => {
    // The website is public, but the greeting and the "your bookings" link need to know.
    expect(audienceForPath('/api/v1/website/programmes')).toBe('customer');
  });

  it('reads no session for webhooks', () => {
    // A webhook proves itself with a signature. Reading a cookie here would be the first step
    // towards a browser being able to call it.
    expect(audienceForPath('/api/v1/webhooks/paymob')).toBeNull();
  });

  it('reads no session outside the portals', () => {
    expect(audienceForPath('/api/v1/health')).toBeUndefined();
    expect(audienceForPath('/')).toBeUndefined();
    expect(audienceForPath('')).toBeUndefined();
  });

  it('does not match a portal name that is only a prefix of the segment', () => {
    // `/api/v1/administration` is not the admin portal.
    expect(audienceForPath('/api/v1/administration/x')).toBeUndefined();
    expect(audienceForPath('/api/v1/clients/x')).toBeUndefined();
  });
});

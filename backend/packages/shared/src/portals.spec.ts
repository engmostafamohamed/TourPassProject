import { describe, expect, it } from 'vitest';

import { CONTRACT_PORTALS, isPortal, PORTALS, portalOfPath } from './portals.js';

describe('the portal list', () => {
  it('holds the five route prefixes the product serves', () => {
    expect([...PORTALS]).toEqual(['website', 'client', 'agent', 'admin', 'webhooks']);
  });

  it('gives a contract to the four a frontend app talks to, and not to webhooks', () => {
    // A payment provider calls webhooks with a signature; no app of ours generates a client.
    expect([...CONTRACT_PORTALS]).toEqual(['website', 'client', 'agent', 'admin']);
    expect(CONTRACT_PORTALS).not.toContain('webhooks');
  });

  it('every portal with a contract is a portal', () => {
    for (const portal of CONTRACT_PORTALS) expect(isPortal(portal)).toBe(true);
  });
});

describe('portalOfPath', () => {
  it('reads the portal with the global prefix and without it', () => {
    expect(portalOfPath('/api/v1/admin/bookings')).toBe('admin');
    expect(portalOfPath('/admin/bookings')).toBe('admin');
    expect(portalOfPath('admin/bookings')).toBe('admin');
  });

  it('reads a portal on its own, with no path after it', () => {
    expect(portalOfPath('/api/v1/website')).toBe('website');
  });

  it('is undefined for a path outside the portals', () => {
    expect(portalOfPath('/api/v1/health')).toBeUndefined();
    expect(portalOfPath('/api/v1')).toBeUndefined();
    expect(portalOfPath('/')).toBeUndefined();
    expect(portalOfPath('')).toBeUndefined();
  });

  it('does not match a name that merely starts with a portal', () => {
    // `/administration` is not the admin portal, and `/clients` is not the client one.
    expect(portalOfPath('/api/v1/administration/x')).toBeUndefined();
    expect(portalOfPath('/api/v1/clients/x')).toBeUndefined();
  });

  it('tolerates a doubled or trailing slash', () => {
    expect(portalOfPath('/api/v1/agent/')).toBe('agent');
    expect(portalOfPath('//api//v1//agent//stats')).toBe('agent');
  });
});

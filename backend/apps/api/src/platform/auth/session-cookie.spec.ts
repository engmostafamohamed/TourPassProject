import type { CookieOptions, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import {
  clearSessionCookie,
  cookieName,
  hashSessionToken,
  newSessionToken,
  readSessionToken,
  sessionExpiry,
  setSessionCookie,
} from './session-cookie.js';

const withCookies = (header: string | undefined): Request =>
  ({ headers: header === undefined ? {} : { cookie: header } }) as Request;

describe('the session token', () => {
  it('is long, random and URL-safe', () => {
    const a = newSessionToken();
    const b = newSessionToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('is stored only as a hash, which the token cannot be read back from', () => {
    const token = newSessionToken();
    const hash = hashSessionToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashSessionToken(token)).toBe(hash);
  });
});

describe('readSessionToken', () => {
  it('finds its own cookie among others', () => {
    const header = `other=1; ${cookieName('staff')}=abc123; last=2`;
    expect(readSessionToken(withCookies(header), 'staff')).toBe('abc123');
  });

  it('reads one audience and not another', () => {
    const header = `${cookieName('customer')}=cust`;
    expect(readSessionToken(withCookies(header), 'customer')).toBe('cust');
    expect(readSessionToken(withCookies(header), 'staff')).toBeUndefined();
    expect(readSessionToken(withCookies(header), 'agent')).toBeUndefined();
  });

  it('decodes a percent-encoded value and strips quotes', () => {
    expect(readSessionToken(withCookies(`${cookieName('staff')}="a%2Bb"`), 'staff')).toBe('a+b');
  });

  it('survives a malformed escape rather than throwing', () => {
    expect(readSessionToken(withCookies(`${cookieName('staff')}=100%`), 'staff')).toBe('100%');
  });

  it('is undefined when there is no header, no cookie, or an empty value', () => {
    expect(readSessionToken(withCookies(undefined), 'staff')).toBeUndefined();
    expect(readSessionToken(withCookies('unrelated=1'), 'staff')).toBeUndefined();
    expect(readSessionToken(withCookies(`${cookieName('staff')}=`), 'staff')).toBeUndefined();
  });
});

describe('the cookie itself', () => {
  /**
   * A spy per method, typed the way this code calls Express, so the assertions read the options
   * object without a cast. Express's own overloads make the third argument optional, which TypeScript
   * then refuses to read back out of a recorded call.
   */
  function response() {
    const cookie = vi.fn<(name: string, value: string, options: CookieOptions) => void>();
    const clearCookie = vi.fn<(name: string, options: CookieOptions) => void>();
    return { cookie, clearCookie, res: { cookie, clearCookie } as unknown as Response };
  }

  it('is httpOnly, lax and secure in production', () => {
    const { cookie, res } = response();
    setSessionCookie(res, 'staff', 'tok', { isProduction: true });

    expect(cookie).toHaveBeenCalledWith(
      'tp_staff',
      'tok',
      expect.objectContaining({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' }),
    );
  });

  it('is not secure in development, where there is no HTTPS to be secure over', () => {
    const { cookie, res } = response();
    setSessionCookie(res, 'staff', 'tok', { isProduction: false });

    const options = cookie.mock.calls[0]?.[2];
    expect(options?.secure).toBe(false);
    expect(options?.domain).toBeUndefined();
  });

  it('scopes the customer to the parent domain and nobody else', () => {
    // This is the whole reason the portals sit on separate hosts: a staff cookie on
    // `.tourpass.com` would be sent to the customer's origin too.
    const { cookie, res } = response();
    setSessionCookie(res, 'customer', 'tok', { isProduction: true });
    setSessionCookie(res, 'agent', 'tok', { isProduction: true });
    setSessionCookie(res, 'staff', 'tok', { isProduction: true });

    expect(cookie.mock.calls.map((call) => call[2].domain)).toEqual(['.tourpass.com', undefined, undefined]);
  });

  it('clears with the same name and options, or the browser keeps the old one', () => {
    const { cookie, clearCookie, res } = response();
    setSessionCookie(res, 'customer', 'tok', { isProduction: true });
    clearSessionCookie(res, 'customer', { isProduction: true });

    const set = cookie.mock.calls[0];
    const cleared = clearCookie.mock.calls[0];
    expect(cleared?.[0]).toBe(set?.[0]);
    expect(cleared?.[1].domain).toBe(set?.[2].domain);
    expect(cleared?.[1].path).toBe(set?.[2].path);
  });

  it('expires each audience after its own number of days', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    const days = (audience: 'customer' | 'agent' | 'staff') =>
      (sessionExpiry(audience, now).getTime() - now.getTime()) / 86_400_000;

    expect(days('customer')).toBe(30);
    expect(days('agent')).toBe(7);
    expect(days('staff')).toBe(1);
  });
});

import { createHash, randomBytes } from 'node:crypto';

import type { CookieOptions, Request, Response } from 'express';

/**
 * The session cookie: how it is named, scoped, set and read.
 *
 * A session is a row in PostgreSQL (D13), not a signed blob the browser carries. The cookie
 * holds a random token and nothing else; the row holds who it is, when it expires and whether
 * it has been revoked. That is what lets any instance serve any request, a deploy sign nobody
 * out, and a session be ended the moment it needs to be — none of which a stateless token does.
 *
 * **Only the hash of the token is stored.** Someone who reads the sessions table cannot sign in
 * as anybody, the same way a leaked password table of hashes is not a list of passwords.
 */

/** Which audience a cookie belongs to. Three cookies, never one shared. */
export type SessionAudience = 'customer' | 'agent' | 'staff';

interface AudienceCookie {
  readonly name: string;
  /**
   * Left undefined for a host-only cookie: the browser then sends it to that host alone.
   *
   * This is the control the separate hostnames depend on. A cookie with a parent domain goes to
   * **every** subdomain, so a staff session scoped to `.tourpass.com` would be readable by
   * script on the customer's origin — and the split into separate hosts would buy nothing.
   */
  readonly domain?: string;
  readonly maxAgeDays: number;
}

/**
 * The customer's cookie is the one exception, and it is deliberate: the public website and the
 * client dashboard are different hosts and a customer moves between them mid-journey, so it is
 * scoped to the parent domain. Agents and staff never need that, so they do not get it.
 */
const AUDIENCES: Readonly<Record<SessionAudience, AudienceCookie>> = {
  customer: { name: 'tp_customer', domain: '.tourpass.com', maxAgeDays: 30 },
  agent: { name: 'tp_agent', maxAgeDays: 7 },
  staff: { name: 'tp_staff', maxAgeDays: 1 },
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** A token nobody can guess: 32 random bytes, URL-safe. */
export const newSessionToken = (): string => randomBytes(32).toString('base64url');

/** What goes in the database. Never the token itself. */
export const hashSessionToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export const sessionExpiry = (audience: SessionAudience, now = new Date()): Date =>
  new Date(now.getTime() + AUDIENCES[audience].maxAgeDays * DAY_MS);

export const cookieName = (audience: SessionAudience): string => AUDIENCES[audience].name;

/**
 * Sets the cookie.
 *
 * `httpOnly` so no script can read it — which is why `platform/auth` on the frontend asks the
 * API who the actor is rather than parsing a token. `sameSite: 'lax'` so it rides an ordinary
 * link from an email but not a cross-site form post. `secure` everywhere but development,
 * where there is no HTTPS to be secure over.
 */
export function setSessionCookie(
  res: Response,
  audience: SessionAudience,
  token: string,
  options: { isProduction: boolean; now?: Date },
): void {
  const cookie = AUDIENCES[audience];
  res.cookie(cookie.name, token, {
    ...baseOptions(cookie, options.isProduction),
    expires: sessionExpiry(audience, options.now),
  });
}

/**
 * Clears it.
 *
 * The same name, domain and path, or the browser keeps the old one alongside the empty one and
 * the next request still carries a session. Clearing the cookie is only half of signing out:
 * the row is revoked too, so a copy of the token taken earlier is already dead.
 */
export function clearSessionCookie(
  res: Response,
  audience: SessionAudience,
  options: { isProduction: boolean },
): void {
  const cookie = AUDIENCES[audience];
  res.clearCookie(cookie.name, baseOptions(cookie, options.isProduction));
}

/**
 * Reads the token out of the request, if it is there.
 *
 * Parsed from the header here rather than with `cookie-parser`, for two reasons: it is one
 * dependency and one `app.use` line that has to be registered before anything that reads a
 * cookie — and if it is ever forgotten, every request looks signed out instead of failing — and
 * the code that writes the cookie is in this same file, so the two cannot drift. `res.cookie`
 * percent-encodes the value, so this decodes it back.
 */
export function readSessionToken(req: Request, audience: SessionAudience): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;

  const wanted = AUDIENCES[audience].name;
  for (const pair of header.split(';')) {
    const eq = pair.indexOf('=');
    if (eq < 0) continue;
    if (pair.slice(0, eq).trim() !== wanted) continue;

    const raw = pair.slice(eq + 1).trim();
    // A cookie value may be quoted. Ours never is, but another cookie on the domain may be.
    const unquoted = raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1) : raw;
    return unquoted.length > 0 ? decode(unquoted) : undefined;
  }
  return undefined;
}

/** A malformed escape is a cookie we did not write; take it as it came rather than throwing. */
function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function baseOptions(cookie: AudienceCookie, isProduction: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    // In development everything is localhost, where a parent domain means nothing and setting
    // one makes the browser drop the cookie without saying so.
    ...(cookie.domain && isProduction ? { domain: cookie.domain } : {}),
  };
}

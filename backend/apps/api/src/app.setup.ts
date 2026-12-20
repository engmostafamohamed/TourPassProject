import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { ProblemDetailsFilter } from './platform/http/index.js';

/**
 * How the application is constructed, in one place because two callers must agree.
 *
 * `rawBody` is the one that matters. A webhook signature is computed over the **bytes** the
 * provider sent, and Nest hands a controller the parsed object — re-serialising that gives a
 * string that is equal to a human and different to a digest, because key order, spacing and
 * number formatting are all free to change. With this, `req.rawBody` is the Buffer as it
 * arrived and `TP-101` can verify what was actually signed.
 *
 * It lives beside `configureHttp` for the same reason that function does: `main.ts` and the
 * integration harness have to build the *same* application. An option set in one and not the
 * other is a test that proves less than it appears to.
 */
export const NEST_APP_OPTIONS = { bufferLogs: true, rawBody: true } as const;

/** What `configureHttp` needs from the environment. Defaults are the local ones. */
export interface HttpSettings {
  /** Browser origins allowed to call this API with a cookie. Empty means same-origin only. */
  allowedOrigins?: readonly string[];
  /** How many reverse proxies are in front of this process. */
  trustProxyHops?: number;
}

/**
 * The HTTP setup that is not in `AppModule`: the version prefix, the one error shape, and which
 * browser origins may call this API.
 *
 * It is a function rather than a handful of lines in `main.ts` because an integration test has to
 * apply exactly what `main.ts` applies. An app booted a slightly different way is a slightly
 * different application, and a test of it proves slightly less than it appears to.
 *
 * That is not a theory here. `SessionMiddleware` is mounted at this prefix, and the defect it
 * carried from 2026-12-11 to 2026-12-15 — never reading a session, in any portal — **only
 * happens when the prefix is there**, because Express moves the matched mount path into
 * `req.baseUrl`. A test that called `app.init()` and skipped `setGlobalPrefix` would have passed
 * against the broken code and the fixed code alike (`TP-319`).
 */
export function configureHttp(app: INestApplication, settings: HttpSettings = {}): void {
  // `/health` is not part of any portal's contract and is never versioned: a load balancer polls
  // the same path for the life of the service (INFRASTRUCTURE.md §3.2).
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.useGlobalFilters(new ProblemDetailsFilter());
  configureCors(app, settings.allowedOrigins ?? []);
  trustTheProxiesInFront(app, settings.trustProxyHops ?? 0);
}

/**
 * Teach Express how far away the visitor is, so `req.ip` is theirs and not the proxy's.
 *
 * Express reads the socket's address unless this is set. Behind Caddy that address is a container
 * on the Docker network, so **every `customer_sessions.ip` would record the proxy** — a session
 * list that tells a customer every device signed in from the same unknown address — and `D19`'s
 * per-IP limit would treat the entire internet as one address, locking everyone out together
 * after five failures by anyone.
 *
 * A count rather than `true`: `X-Forwarded-For` is a header any client can send, and trusting it
 * wholesale lets a visitor declare whatever address they like, which defeats the limit it was
 * added for. Trusting exactly the hops that exist reads the value from the right end and ignores
 * a forged prefix (`TP-85`).
 */
function trustTheProxiesInFront(app: INestApplication, hops: number): void {
  if (hops <= 0) return;
  (app as NestExpressApplication).set('trust proxy', hops);
}

/**
 * Who may call this API from a browser, and with a cookie.
 *
 * **Nothing in this repository needed this until now, and that is why it was missing.** The
 * website is Next.js and fetches on the server, so it is never a browser origin; the three
 * dashboards are separate hosts — `app.`, `partners.`, `admin.` against `api.` — and every call
 * they make is cross-origin **with credentials**, which a browser refuses outright unless the
 * server names the origin and says credentials are allowed. `TP-272`, the sign-in screen, is the
 * first screen that will try, and it would have failed in a browser while passing every test.
 *
 * An empty list disables CORS entirely rather than allowing everything. `origin: true` reflects
 * whatever origin asked, and together with `credentials: true` that is every site on the internet
 * able to make authenticated requests as whoever is signed in. A missing entry fails as a blocked
 * request a developer sees at once; a permissive default fails as a hole nobody sees at all
 * (`TP-85`).
 */
function configureCors(app: INestApplication, allowedOrigins: readonly string[]): void {
  if (allowedOrigins.length === 0) return;

  app.enableCors({
    origin: [...allowedOrigins],
    credentials: true,
    // The session cookie rides on these; `DELETE` is how a device is withdrawn (`TP-102`).
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Idempotency-Key'],
    // `x-request-id` is on every response and is what a bug report quotes, so a browser has to be
    // allowed to read it (`TP-91`); `retry-after` is what a rate-limited form reads (`D19`).
    exposedHeaders: ['x-request-id', 'retry-after'],
    maxAge: 86_400,
  });
}

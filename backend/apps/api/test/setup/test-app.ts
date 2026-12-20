import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { AddressInfo } from 'node:net';

import { AppModule } from '../../src/app.module.js';
import { configureHttp, NEST_APP_OPTIONS } from '../../src/app.setup.js';
import { ConfigService } from '../../src/platform/config/index.js';
import { PrismaService } from '../../src/platform/database/index.js';
import { PinoLogger } from '../../src/platform/logger/index.js';

/**
 * Starts the real API on a real port, against a real PostgreSQL, and talks to it over HTTP.
 *
 * Nothing here is a double. That is the whole point of the file: the two defects found on
 * 2026-12-15 were both a plausible fake that was wrong in a way the real thing is not — a
 * request object whose `path` held the route (Express puts it in `baseUrl`), and a Prisma error
 * carrying `meta.target` (Prisma 7 reports the constraint name somewhere else). Eight unit tests
 * passed against each. Only running it found them.
 *
 * So: `AppModule` built whole, `configureHttp` applied exactly as `main.ts` applies it, a socket
 * on a port the operating system picks, and `fetch`. No mocking layer, and no `supertest`
 * either — Node has `fetch`, and a library nobody needed is a library nobody should add (D29).
 *
 * `NestFactory.create` rather than `@nestjs/testing`'s `Test.createTestingModule`, for the same
 * reason: `Test` earns its place when a test overrides a provider, and nothing here overrides
 * anything. Using the factory `main.ts` uses means the application under test is built by the
 * same call as the one that ships, and it keeps `@nestjs/testing` out of the dependency list.
 */

/** What came back. `body` is already parsed when the reply carried JSON. */
export interface Reply<T = unknown> {
  readonly status: number;
  readonly body: T;
  readonly headers: Headers;
}

/**
 * One browser: its own cookie jar, kept the way a browser keeps one.
 *
 * Tests ask for several, because what the sessions feature is *for* is telling this phone from
 * that tablet, and a shared jar cannot show that working.
 */
export interface Browser {
  call<T = unknown>(path: string, init?: RequestInit): Promise<Reply<T>>;
  /** The cookie header this browser would send, for asserting on it directly. */
  cookieHeader(): string;
  /** Whether it is holding a cookie by that name — a cleared cookie is not held. */
  holds(name: string): boolean;
}

export interface TestApi {
  /** A fresh browser, holding no cookies. */
  browser(userAgent?: string): Browser;
  /** The database the app is using, for arranging rows and clearing up afterwards. */
  readonly prisma: PrismaService;
  /**
   * One of the application's own providers, out of the real module graph.
   *
   * For a rule the API deliberately exposes **no endpoint** for. `UC-B04`'s customer match is
   * the first: an anonymous visitor who could ask "does this email have an account" could ask it
   * about anybody's, so the lookup happens inside the booking and its answer never travels on
   * its own. There is still a real unique index and a real normalisation to check, and a fake
   * Prisma could only say the fake was called.
   *
   * It is `app.get`, not `@nestjs/testing` — nothing here overrides a provider, so the graph
   * `main.ts` builds is the graph under test.
   */
  get<T>(token: new (...args: never[]) => T): T;
  close(): Promise<void>;
}

export async function startApi(): Promise<TestApi> {
  const app: INestApplication = await NestFactory.create(AppModule, NEST_APP_OPTIONS);

  // The same logger the process uses, so a log line written during a request is exercised here
  // too. `LOG_LEVEL=warn` in the integration config is what keeps the output readable.
  app.useLogger(app.get(PinoLogger));

  // The settings come from the environment here exactly as they do in `main.ts`, so a
  // misconfigured origin list or proxy count fails the same way in both (`TP-85`).
  const config = app.get(ConfigService);
  configureHttp(app, {
    allowedOrigins: config.allowedOrigins,
    trustProxyHops: config.trustProxyHops,
  });

  // Port 0: the operating system hands out a free one, so a developer running the API and these
  // tests at the same time does not get a confusing EADDRINUSE from the wrong process.
  await app.listen(0);
  const { port } = app.getHttpServer().address() as AddressInfo;
  const origin = `http://127.0.0.1:${port}`;

  return {
    prisma: app.get(PrismaService),
    get: (token) => app.get(token),
    browser: (userAgent = 'TourPass-Test/1.0') => newBrowser(origin, userAgent),
    close: () => app.close(),
  };
}

function newBrowser(origin: string, userAgent: string): Browser {
  const jar = new Map<string, string>();

  const cookieHeader = (): string => [...jar].map(([name, value]) => `${name}=${value}`).join('; ');

  return {
    cookieHeader,
    holds: (name) => jar.has(name),

    async call<T>(path: string, init: RequestInit = {}): Promise<Reply<T>> {
      const headers = new Headers(init.headers);
      headers.set('user-agent', userAgent);
      if (jar.size > 0) headers.set('cookie', cookieHeader());
      if (init.body !== undefined && !headers.has('content-type')) {
        headers.set('content-type', 'application/json');
      }

      const response = await fetch(`${origin}${path}`, { ...init, headers, redirect: 'manual' });
      remember(jar, response);

      return { status: response.status, body: (await parse(response)) as T, headers: response.headers };
    },
  };
}

/**
 * Keeps what the response set, and drops what it cleared.
 *
 * `clearSessionCookie` sends the same name with an empty value and a past expiry, which is how a
 * browser is told to forget it. A jar that only ever added would keep sending a dead token and
 * `sign out` would look broken when it is not — or, worse, look fine when it is.
 */
function remember(jar: Map<string, string>, response: Response): void {
  for (const line of response.headers.getSetCookie()) {
    const [pair = ''] = line.split(';');
    const eq = pair.indexOf('=');
    if (eq < 0) continue;

    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1).trim();
    if (value === '') jar.delete(name);
    else jar.set(name, value);
  }
}

async function parse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === '') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

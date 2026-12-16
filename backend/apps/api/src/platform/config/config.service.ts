import { Injectable } from '@nestjs/common';

import { type Env, readEnv } from './env.schema.js';

/**
 * The checked environment, as one injectable object.
 *
 * Nothing else in the codebase reads `process.env`. A module asks this service, so every value
 * has been through the schema and has the type the schema gives it — `port` is a number here,
 * not a string that looks like one.
 */
@Injectable()
export class ConfigService {
  /**
   * Read once, when the service is built. Nest injects nothing here on purpose: an injected
   * `Env` would be a token Nest has to resolve, and a test that wants a different environment
   * is better served by `new ConfigService(env)` than by a provider override.
   */
  private readonly env: Env;

  constructor(env?: Env) {
    this.env = env ?? readEnv();
  }

  get nodeEnv(): Env['NODE_ENV'] {
    return this.env.NODE_ENV;
  }

  get port(): number {
    return this.env.PORT;
  }

  get databaseUrl(): string {
    return this.env.DATABASE_URL;
  }

  get sessionSecret(): string {
    return this.env.SESSION_SECRET;
  }

  get isProduction(): boolean {
    return this.env.NODE_ENV === 'production';
  }

  get logLevel(): string {
    return this.env.LOG_LEVEL;
  }

  /** Undefined when no account is configured, which is what keeps reporting inert (D41). */
  get sentryDsn(): string | undefined {
    return this.env.SENTRY_DSN;
  }

  /** The browser origins allowed to call this API with a cookie. Empty means same-origin only. */
  get allowedOrigins(): readonly string[] {
    return this.env.ALLOWED_ORIGINS;
  }

  /** How many proxies are in front, so `req.ip` is the visitor and not the proxy (`TP-85`). */
  get trustProxyHops(): number {
    return this.env.TRUST_PROXY_HOPS;
  }
}

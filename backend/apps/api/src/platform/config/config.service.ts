import { Injectable } from '@nestjs/common';

import { mailSettings, type MailSettings } from '../mail/mail.settings.js';
import { storageSettings, type StorageSettings } from '../storage/storage.settings.js';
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

  /** The schema pg-boss owns, which is never `public` (`TP-92`). */
  get jobsSchema(): string {
    return this.env.JOBS_SCHEMA;
  }

  /**
   * The per-IP sign-in limit this process enforces (`D19`).
   *
   * Production's per-IP layer is Cloudflare; this is the stand-in for development and CI, where
   * nothing sits in front of the API. The per-**address** limit is not here: it is a PostgreSQL
   * table owned by the customers module, because an in-process count is silently wrong the
   * moment a second instance starts.
   */
  get ipRateLimit(): { limit: number; ttlMillis: number } {
    return {
      limit: this.env.RATE_LIMIT_IP_MAX,
      ttlMillis: this.env.RATE_LIMIT_IP_WINDOW_MINUTES * 60_000,
    };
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

  /** Where this API answers from, for the callback URL a provider is given. No trailing slash. */
  get publicApiUrl(): string {
    return this.env.PUBLIC_API_URL.replace(/\/$/, '');
  }

  /** Where a visitor's browser comes back to after paying. No trailing slash. */
  get publicWebsiteUrl(): string {
    return this.env.PUBLIC_WEBSITE_URL.replace(/\/$/, '');
  }

  /** The client dashboard, which every link in a customer's email points at. No trailing slash. */
  get publicAppUrl(): string {
    return this.env.PUBLIC_APP_URL.replace(/\/$/, '');
  }

  /** Where the admin dashboard is reached. The only link in the lock alert (`TP-54`). */
  get publicAdminUrl(): string {
    return this.env.PUBLIC_ADMIN_URL.replace(/\/$/, '');
  }

  /**
   * The key that encrypts a TOTP secret, or `undefined` on a server that has none (`TP-54`).
   *
   * Unlike `storage` and `mail` above, `undefined` here does not switch a feature off quietly:
   * `SecretBox` throws, so a server that cannot read a secret refuses the sign-in that needs one.
   */
  get secretEncryptionKey(): string | undefined {
    return this.env.SECRET_ENCRYPTION_KEY;
  }

  /** Resend's webhook signing secret, or `undefined` where no bounce can be reported (`TP-53`). */
  get resendWebhookSecret(): string | undefined {
    return this.env.RESEND_WEBHOOK_SECRET;
  }

  /**
   * The bucket, or `undefined` when none is configured (`TP-452`).
   *
   * The reading is `storageSettings`, which has no imports so the seed can load it too. One
   * object rather than five getters: the schema has already refused a half-set bucket, so either
   * all four values are here or none is, and a caller reading them one at a time would have to
   * re-establish that for itself.
   */
  get storage(): StorageSettings | undefined {
    return storageSettings(this.env as unknown as Record<string, string | undefined>);
  }

  /**
   * How email is sent, or `undefined` when nothing is configured (`D15`).
   *
   * The same shape and the same reasoning as `storage` above: the schema has already refused a
   * half-set transport, so either the values that matter are here or none of them is. CI
   * configures no mail server at all, so `undefined` is the state the whole test suite runs in.
   */
  get mail(): MailSettings | undefined {
    return mailSettings(this.env as unknown as Record<string, string | undefined>);
  }

  /** Which payment provider is in use (`D28`). `fake` is refused in production by the schema. */
  get paymentGateway(): 'fake' | 'paymob' {
    return this.env.PAYMENT_GATEWAY;
  }

  get paymobBaseUrl(): string {
    return this.env.PAYMOB_BASE_URL.replace(/\/$/, '');
  }

  /**
   * The three Paymob secrets.
   *
   * Typed as `string` rather than `string | undefined` because the schema has already refused
   * to start without them whenever the gateway is `paymob` — so a caller that has a
   * `PaymobGateway` at all is a caller these exist for. Reading one on the fake path would be
   * a programming mistake, and `??` would hide it behind an empty string.
   */
  get paymobSecretKey(): string {
    return this.required('PAYMOB_SECRET_KEY', this.env.PAYMOB_SECRET_KEY);
  }

  get paymobPublicKey(): string {
    return this.required('PAYMOB_PUBLIC_KEY', this.env.PAYMOB_PUBLIC_KEY);
  }

  get paymobHmacSecret(): string {
    return this.required('PAYMOB_HMAC_SECRET', this.env.PAYMOB_HMAC_SECRET);
  }

  get paymobIntegrationIds(): readonly number[] {
    return this.env.PAYMOB_INTEGRATION_IDS;
  }

  private required(name: string, value: string | undefined): string {
    if (value === undefined || value === '') {
      throw new Error(`${name} was read while PAYMENT_GATEWAY is not paymob.`);
    }

    return value;
  }
}

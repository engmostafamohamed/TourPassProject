import { z } from 'zod';

import { DEFAULT_JOBS_SCHEMA, JOBS_SCHEMA_PATTERN } from '../jobs/queues.js';

/**
 * Hostnames that mean "whichever machine is reading this".
 *
 * Correct for a developer and never correct for a deployed environment, where the reader is a
 * payment provider's server or a customer's browser rather than us.
 */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);

/** What each public address should look like once it is real, for the message below. */
const PUBLIC_URL_EXAMPLES = {
  PUBLIC_API_URL: 'https://api.tourpass.com',
  PUBLIC_WEBSITE_URL: 'https://tourpass.com',
  PUBLIC_APP_URL: 'https://app.tourpass.com',
  PUBLIC_ADMIN_URL: 'https://admin.tourpass.com',
} as const;

function pointsAtThisMachine(url: string): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname);
  } catch {
    return false; // Not a URL at all; `z.url()` has already said so.
  }
}

/**
 * Every environment variable the API reads, and what a usable value looks like.
 *
 * Checked once at startup. A missing or malformed variable stops the process with a message
 * naming it — not three hours later with a connection error nobody can place.
 *
 * Secrets live only here, as values passed in by the server. Never in the database, never in a
 * file in this repository, never in anything a browser receives (CLAUDE.md).
 */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

    PORT: z.coerce.number().int().min(1).max(65535).default(4000),

    DATABASE_URL: z
      .string()
      .min(1, 'DATABASE_URL is required. Copy backend/.env.example to backend/.env.')
      .refine((url) => url.startsWith('postgres://') || url.startsWith('postgresql://'), {
        message: 'DATABASE_URL must be a PostgreSQL connection string.',
      }),

    /**
     * The PostgreSQL schema pg-boss keeps its own tables in (`D2`, `TP-92`).
     *
     * Its own schema and not `public`, so `prisma db pull` and a reader of the 55 tables are
     * never looking at a queue's bookkeeping. It is a variable rather than a constant because
     * the integration suite points a throwaway schema at the same database.
     *
     * Only letters, digits and underscores: this value reaches PostgreSQL as an identifier
     * inside pg-boss's own SQL, not as a bound parameter.
     */
    JOBS_SCHEMA: z
      .string()
      .regex(JOBS_SCHEMA_PATTERN, 'JOBS_SCHEMA must be a plain lower-case SQL identifier.')
      .default(DEFAULT_JOBS_SCHEMA),

    /**
     * Long enough that guessing it is not worth trying. Sessions are rows in the database (D13),
     * so this signs the cookie that names the row; it does not carry the session itself.
     */
    SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters.'),

    /** How much is written. `debug` while working on something; `info` everywhere else. */
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

    /**
     * Where errors are reported. Optional on purpose: there is no Sentry account yet (D27), and
     * without this the reporting path is built, tested and silent (D41). It is a URL, not a
     * secret in the sense a password is, but it still only ever arrives from the server.
     */
    SENTRY_DSN: z.string().url().optional(),

    /**
     * The browser origins allowed to call this API with their session cookie, comma-separated.
     *
     * **Nothing here needed this until a dashboard called the API**, and no dashboard had. The
     * website is Next.js and fetches on the server, so it is not a browser origin at all; the
     * three dashboards are separate hosts (`app.`, `partners.`, `admin.`) and every call they
     * make is cross-origin *with credentials*, which a browser blocks outright unless the server
     * names the origin and allows them. `TP-272` is the first screen that will try.
     *
     * Empty by default, which means same-origin only — correct for a machine running nothing but
     * the API, and the honest default for a value that must list real hostnames.
     */
    /**
     * How many reverse proxies sit in front of this API, counted from the API outwards.
     *
     * **Express reports `req.ip` as the socket's address unless it is told otherwise**, so behind
     * Caddy every session row would record the proxy's container address instead of the visitor's,
     * and `D19`'s per-IP limit would count the whole internet as one address. Both are failures
     * that only appear once something is in front of the API, which is why `TP-85` is where they
     * surface.
     *
     * It is a count and not a boolean because trusting blindly is a vulnerability: `X-Forwarded-For`
     * is a header any client can send, and `trust proxy: true` makes a visitor's own claim about
     * their address authoritative. Trusting exactly the hops that really exist means the value is
     * read from the right end of the list and a forged prefix is ignored.
     *
     * `0` by default — nothing in front, which is true locally and in CI.
     */
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),

    /**
     * The per-IP sign-in limit for development and CI (`D19`, `TP-93`).
     *
     * **In production this layer is Cloudflare's**, at the edge, where a flood never reaches the
     * server at all. Nothing is in front of the API locally or in CI, so `@nestjs/throttler`
     * stands in — in the process's own memory, which is right with one instance and wrong with
     * two, and is accepted here precisely because the real answer is the edge.
     *
     * `D19` sets five in fifteen minutes. The default is that; the variable exists so the
     * integration suite, which signs in dozens of times from one address, can raise it.
     */
    RATE_LIMIT_IP_MAX: z.coerce.number().int().min(1).default(5),
    RATE_LIMIT_IP_WINDOW_MINUTES: z.coerce.number().int().min(1).default(15),

    ALLOWED_ORIGINS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      )
      .refine((origins) => origins.every((origin) => /^https?:\/\/[^/]+$/.test(origin)), {
        message:
          'ALLOWED_ORIGINS must be a comma-separated list of origins, e.g. https://app.tourpass.com,http://localhost:5173 — scheme and host only, no path.',
      }),

    /**
     * Which payment provider the API talks to (`D28`).
     *
     * `fake` is the deterministic one every test uses and the one the whole booking flow is
     * demonstrated with until `D27` produces a company and `D18` a merchant account. It is
     * **refused in production** below.
     */
    /**
     * Where this API answers from, as the outside world reaches it.
     *
     * Not derivable from a request: a provider's callback URL is sent **before** any request
     * from that provider exists, and behind a proxy `req.host` is whatever a caller put in a
     * header. It is also the one value a caller must never choose — a `notification_url` taken
     * from a request body is a caller pointing our payment callbacks at their own server.
     *
     * The default is the developer's own API and nothing else: **production refuses it below**,
     * so it cannot be what a deployed environment runs on.
     */
    PUBLIC_API_URL: z.url().default('http://localhost:4000'),

    /**
     * Where a visitor's browser is sent back to after paying.
     *
     * Same default and same refusal as `PUBLIC_API_URL`.
     */
    PUBLIC_WEBSITE_URL: z.url().default('http://localhost:3000'),

    /**
     * The client dashboard, where a customer's own trips live (`app.tourpass.com`).
     *
     * Every link this product mails a customer points here: *"Open my trip"* on a confirmation
     * and *"Pay the balance"* on a reminder are the prototype's own `go: { view: 'trips' }`
     * (`pxRemind`), and `D34` builds that portal onto its own hostname.
     *
     * It is a third address and not a path under the website, because it is a third host. The
     * default is the developer's own `vite --mode client`, and **production refuses it below**:
     * an email is read on somebody else's machine, so a link to `localhost` is the one broken
     * link nobody sending it ever sees.
     */
    PUBLIC_APP_URL: z.url().default('http://localhost:5173'),

    /**
     * Where the admin dashboard is reached (`TP-54`).
     *
     * The fourth public address, and it exists for the same reason the other three do: the lock
     * alert's button has to open the staff list, the email outlives the deploy that sent it, and
     * a host written into the code would be a dead link in the owner's inbox for ever.
     *
     * The default is the dashboards' admin port, `5175` — one Vite build per portal, each on its
     * own port locally and its own hostname in production (`D34`).
     */
    PUBLIC_ADMIN_URL: z.url().default('http://localhost:5175'),

    /**
     * The S3-compatible bucket photographs and documents are stored in (`D1`, `TP-452`).
     *
     * **All four together or none at all**, enforced below. Nothing here has a default, because
     * a default would be a guess at somebody else's bucket; when they are absent the storage
     * client is inert, `/health` reports storage as `skipped` and the catalogue answers no
     * photograph — the same shape as `SENTRY_DSN` (`D41`), and the reason a fresh clone with no
     * MinIO running still starts.
     *
     * R2 in production, MinIO locally. The endpoint is the only thing that differs, so there is
     * no variable naming which one it is: a client that behaves differently per provider is a
     * client with two code paths and one of them untested.
     */
    STORAGE_ENDPOINT: z.url().optional(),
    STORAGE_BUCKET: z.string().min(1).optional(),
    STORAGE_ACCESS_KEY_ID: z.string().min(1).optional(),
    STORAGE_SECRET_ACCESS_KEY: z.string().min(1).optional(),

    /**
     * Where a browser fetches a public object from. Defaults to `<endpoint>/<bucket>`.
     *
     * It earns its own variable twice over. In production this is the CDN hostname and has
     * nothing to do with the endpoint the API writes through. In Docker it is not even the same
     * host locally: the API reaches MinIO at `minio:9000` and a browser reaches the same bucket
     * at `localhost:9000`, so a URL derived from the endpoint would 404 in every page.
     */
    STORAGE_PUBLIC_URL: z.url().optional(),

    /**
     * The key that encrypts the few secrets this product has to be able to read back — a staff
     * member's TOTP secret today (`TP-54`), a passport number next. 32 bytes, base64.
     *
     * **Optional, and nothing is inert without it.** The bucket and the mail transport both
     * switch their feature off when unconfigured and say so on `/health`; a secret store cannot,
     * because the two ways of switching off are storing a TOTP secret in the clear and signing
     * somebody in without checking the code. So this is validated here when it is present and
     * every use of it throws when it is absent, which is a 500 with a request id rather than a
     * downgrade nobody notices.
     *
     * CI sets nothing and no seeded staff member has 2FA on, so that is the state the whole
     * suite runs in. `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
     * prints one.
     */
    SECRET_ENCRYPTION_KEY: z
      .string()
      .optional()
      .refine(
        (value) => value === undefined || Buffer.from(value, 'base64').byteLength === 32,
        'SECRET_ENCRYPTION_KEY must be 32 bytes of base64.',
      ),

    /**
     * How email leaves this process (`D15`). Unset means it does not: the API starts, `/health`
     * reports email as skipped, and nothing is sent. CI sets nothing, so that is the state the
     * whole test suite runs in and it has to be one that works.
     */
    MAIL_TRANSPORT: z.enum(['resend', 'smtp']).optional(),

    /** The `From` header as a person reads it: `TourPass <no-reply@tourpass.com>`. */
    MAIL_FROM: z.string().optional(),

    /** Resend's bearer token. Required only when the transport is `resend`. */
    RESEND_API_KEY: z.string().optional(),

    /**
     * The signing secret of Resend's webhook, `whsec_…` (`TP-53`).
     *
     * Optional, and **not** tied to the transport: a bounce can only be reported by Resend, and
     * an environment on SMTP has nothing to verify. Without it `/api/v1/webhooks/resend` refuses
     * everything, which is the right refusal — an endpoint that accepted unsigned callbacks
     * would let anybody on the internet mark a customer's address dead.
     */
    RESEND_WEBHOOK_SECRET: z.string().optional(),

    /** `smtp://mailpit:1025`. Required only when the transport is `smtp`. */
    SMTP_URL: z.string().optional(),

    PAYMENT_GATEWAY: z.enum(['fake', 'paymob']).default('fake'),

    /** Paymob's regional host. The same host serves test and live; the keys decide which. */
    PAYMOB_BASE_URL: z.url().default('https://accept.paymob.com'),

    /** `Authorization: Token <this>`. Required only when the gateway is `paymob`. */
    PAYMOB_SECRET_KEY: z.string().optional(),

    /** Goes in the checkout URL the visitor is sent to, so it is public by design. */
    PAYMOB_PUBLIC_KEY: z.string().optional(),

    /** Signs the callbacks. The one secret here that an attacker would most like to have. */
    PAYMOB_HMAC_SECRET: z.string().optional(),

    /**
     * Which of Paymob's integrations to offer — card, wallet, kiosk. Integers from the merchant
     * account, comma separated. Their Live/Test status has to match the secret key's.
     */
    PAYMOB_INTEGRATION_IDS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((id) => id.trim())
          .filter((id) => id !== '')
          .map(Number),
      )
      .refine((ids) => ids.every((id) => Number.isInteger(id) && id > 0), {
        message: 'PAYMOB_INTEGRATION_IDS must be comma-separated integers, e.g. 1256,1257.',
      }),
  })
  .superRefine((env, ctx) => {
    // `D28`'s own rule, in the place that can enforce it: "`FakeGateway` must never be
    // selectable in production. The env schema rejects it when the environment is production
    // and the application **refuses to start**, rather than quietly accepting fake payments."
    if (env.NODE_ENV === 'production' && env.PAYMENT_GATEWAY === 'fake') {
      ctx.addIssue({
        code: 'custom',
        path: ['PAYMENT_GATEWAY'],
        message:
          'PAYMENT_GATEWAY must not be `fake` in production: it accepts every payment without taking any money (D28).',
      });
    }

    // The three public addresses, for the same reason and with more at stake than a default looks
    // like it carries. `PUBLIC_API_URL` is what a payment provider is told to call back on,
    // `PUBLIC_WEBSITE_URL` is where a paying visitor's browser is sent afterwards, and
    // `PUBLIC_APP_URL` is the link inside every email a customer receives, and
    // `PUBLIC_ADMIN_URL` the link inside the one the owner receives. Left at their
    // defaults in production, Paymob is asked to call the machine it is running on — so the
    // webhook never arrives, and a held booking is confirmed *only* by a payment event (`D31 §2`)
    // — the customer who has just paid lands on a dead page on their own computer, and every
    // confirmation mailed out invites them to open a trip on a machine that is not theirs.
    //
    // Checking the value and not merely that one was set is the stronger guard: it catches the
    // variable nobody set *and* the deploy that copied `.env.example` without editing it.
    if (env.NODE_ENV === 'production') {
      for (const name of [
        'PUBLIC_API_URL',
        'PUBLIC_WEBSITE_URL',
        'PUBLIC_APP_URL',
        'PUBLIC_ADMIN_URL',
      ] as const) {
        if (pointsAtThisMachine(env[name])) {
          ctx.addIssue({
            code: 'custom',
            path: [name],
            message: `${name} is ${env[name]}, which is this machine. In production set it to the address the outside world reaches, e.g. ${PUBLIC_URL_EXAMPLES[name]}.`,
          });
        }
      }
    }

    // All of the bucket or none of it. Three variables out of four is a bucket that accepts a
    // file and cannot be read, or one the SDK refuses to sign for — and both of those fail on
    // the first upload rather than at startup, which is the whole reason this file exists.
    const storageSet = (
      ['STORAGE_ENDPOINT', 'STORAGE_BUCKET', 'STORAGE_ACCESS_KEY_ID', 'STORAGE_SECRET_ACCESS_KEY'] as const
    ).filter((name) => env[name] !== undefined);

    if (storageSet.length > 0 && storageSet.length < 4) {
      ctx.addIssue({
        code: 'custom',
        path: ['STORAGE_BUCKET'],
        message: `The bucket needs STORAGE_ENDPOINT, STORAGE_BUCKET, STORAGE_ACCESS_KEY_ID and STORAGE_SECRET_ACCESS_KEY together, or none of them. Set: ${storageSet.join(', ')}.`,
      });
    }

    // The transport and the sender travel together: a transport with no `From` is a message no
    // provider will accept, and a `From` with no transport is a setting nothing reads.
    if ((env.MAIL_TRANSPORT === undefined) !== (env.MAIL_FROM === undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['MAIL_FROM'],
        message: 'MAIL_TRANSPORT and MAIL_FROM are set together, or neither is.',
      });
    }

    // Asked for at startup rather than on the first email somebody is waiting for.
    if (env.MAIL_TRANSPORT === 'resend' && !env.RESEND_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['RESEND_API_KEY'],
        message: 'RESEND_API_KEY is required when MAIL_TRANSPORT is `resend`.',
      });
    }

    if (env.MAIL_TRANSPORT === 'smtp' && !env.SMTP_URL) {
      ctx.addIssue({
        code: 'custom',
        path: ['SMTP_URL'],
        message: 'SMTP_URL is required when MAIL_TRANSPORT is `smtp`.',
      });
    }

    // Asked for at startup rather than on the first booking somebody tries to pay for.
    if (env.PAYMENT_GATEWAY === 'paymob') {
      for (const name of ['PAYMOB_SECRET_KEY', 'PAYMOB_PUBLIC_KEY', 'PAYMOB_HMAC_SECRET'] as const) {
        if (!env[name]) {
          ctx.addIssue({
            code: 'custom',
            path: [name],
            message: `${name} is required when PAYMENT_GATEWAY is \`paymob\`.`,
          });
        }
      }

      if (env.PAYMOB_INTEGRATION_IDS.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['PAYMOB_INTEGRATION_IDS'],
          message:
            'PAYMOB_INTEGRATION_IDS is required when PAYMENT_GATEWAY is `paymob`: with none, Paymob has no payment method to offer.',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Reads and checks the environment, or throws with every problem at once.
 *
 * Every problem at once on purpose: fixing one variable, restarting, and being told about the
 * next one is a slow way to learn you were missing four.
 */
export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(withoutBlanks(source));
  if (result.success) return result.data;

  const problems = result.error.issues
    .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');

  throw new Error(`The environment is not usable, so the API did not start:\n${problems}`);
}

/**
 * A variable set to nothing means it was not set.
 *
 * Every place these values come from renders "unset" as the empty string: `KEY=` on a line of
 * `.env.example`, `${KEY:-}` in `compose.prod.yml`, an unset secret in a GitHub Actions `env:`
 * block. Without this, each of those is a *value* — and an empty one fails `.url()`, fails an
 * enum and coerces to `0`, so a variable nobody filled in is worse than one nobody mentioned.
 *
 * Found by `env.schema.spec.ts` on 2026-12-19, and it was not hypothetical: `compose.prod.yml`
 * renders `SENTRY_DSN: ""` for the api and the worker alike, so **a deploy with no Sentry
 * account would have refused to start** and `deploy.sh` would have rolled it back. `LOG_LEVEL=`
 * and `SENTRY_DSN=` in `backend/.env.example` were the same fault: a fresh clone that copied the
 * file as instructed got an API that would not run.
 *
 * A required variable is unaffected — blank or absent, it is still missing, and the message says
 * so either way.
 */
function withoutBlanks(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
}

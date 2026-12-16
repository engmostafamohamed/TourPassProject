import { z } from 'zod';

/**
 * Every environment variable the API reads, and what a usable value looks like.
 *
 * Checked once at startup. A missing or malformed variable stops the process with a message
 * naming it — not three hours later with a connection error nobody can place.
 *
 * Secrets live only here, as values passed in by the server. Never in the database, never in a
 * file in this repository, never in anything a browser receives (CLAUDE.md).
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required. Copy backend/.env.example to backend/.env.')
    .refine((url) => url.startsWith('postgres://') || url.startsWith('postgresql://'), {
      message: 'DATABASE_URL must be a PostgreSQL connection string.',
    }),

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
});

export type Env = z.infer<typeof envSchema>;

/**
 * Reads and checks the environment, or throws with every problem at once.
 *
 * Every problem at once on purpose: fixing one variable, restarting, and being told about the
 * next one is a slow way to learn you were missing four.
 */
export function readEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues
    .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');

  throw new Error(`The environment is not usable, so the API did not start:\n${problems}`);
}

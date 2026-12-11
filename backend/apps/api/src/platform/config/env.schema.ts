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

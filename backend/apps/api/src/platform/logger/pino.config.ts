import type { LoggerOptions } from 'pino';

import { currentRequestId } from './request-context.js';

/**
 * Paths pino replaces with `[redacted]` before anything is written.
 *
 * This is the last line of defence, not the first: the rule is that secrets are never put in a
 * log call. But a log call often takes a whole object — a request, a config, an error with a
 * `config` on it — and the field nobody meant to include is the one that ends up in a log
 * aggregator that half the company can read.
 *
 * Wildcards cover the shapes these arrive in: `req.headers.authorization`, and the same header
 * nested inside an error's own copy of the request.
 */
const REDACT = [
  'req.headers.authorization',
  'req.headers.cookie',
  'headers.authorization',
  'headers.cookie',
  '*.authorization',
  '*.cookie',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.secret',
  '*.sessionToken',
  '*.cardNumber',
  '*.cvv',
  '*.passportNumber',
  '*.iban',
  'password',
  'token',
  'secret',
];

/**
 * How the API writes logs.
 *
 * JSON on one line per event in production, because that is what a collector parses and what
 * makes "every failed payment in the last hour" a query rather than a grep. A developer gets
 * `pino-pretty` instead, which is the same events, readable.
 */
export function pinoOptions(options: { level: string; pretty: boolean }): LoggerOptions {
  return {
    level: options.level,
    redact: { paths: REDACT, censor: '[redacted]' },

    // Every line carries the request it belongs to, with no caller passing it in.
    mixin: () => {
      const requestId = currentRequestId();
      return requestId ? { requestId } : {};
    },

    // `level: "info"` rather than `level: 30`, so a person reading raw JSON does not need the
    // table of numbers.
    formatters: { level: (label) => ({ level: label }) },

    ...(options.pretty
      ? {
          transport: {
            target: 'pino-pretty',
            options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
          },
        }
      : {}),
  };
}

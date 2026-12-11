import * as Sentry from '@sentry/node';

import { currentRequestId } from '../logger/request-context.js';

/**
 * Error reporting, built now and silent until somebody pays for it.
 *
 * There is no Sentry account — the company does not exist yet (D27) — so `SENTRY_DSN` is
 * optional. Unset, this does nothing and says so once; every call site stays the same. Turning
 * it on later is one environment variable, which is the whole point of writing it this way
 * rather than leaving a TODO (D28's pattern, D41).
 */
let enabled = false;

export function initSentry(options: {
  dsn?: string | undefined;
  environment: string;
  release: string;
}): boolean {
  if (!options.dsn) return false;

  Sentry.init({
    dsn: options.dsn,
    environment: options.environment,
    release: options.release,

    // Sentry's request integration attaches the request to an event, cookies and headers with
    // it. A session cookie in an error report is a session anyone with Sentry access can use,
    // so they are removed here rather than by a flag: `sendDefaultPii` was an option in
    // Sentry 8 and is not one in 11, and an option that silently stops existing is not a
    // control. This runs on every event, whatever the SDK decides to collect.
    beforeSend(event) {
      if (event.request) {
        delete event.request.cookies;
        delete event.request.headers;
        delete event.request.data;
      }
      return event;
    },
  });

  enabled = true;
  return true;
}

/**
 * Reports an error, tagged with the request that caused it.
 *
 * Safe to call when Sentry is off: it returns immediately. Callers do not ask whether reporting
 * is configured, because a caller that asks is a caller that can forget to.
 */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  if (!enabled) return;

  Sentry.withScope((scope) => {
    const requestId = currentRequestId();
    if (requestId) scope.setTag('requestId', requestId);
    if (context) scope.setContext('details', context);
    Sentry.captureException(error);
  });
}

/** Lets the process wait for reports in flight before it exits. */
export async function flushSentry(timeoutMs = 2000): Promise<void> {
  if (!enabled) return;
  await Sentry.flush(timeoutMs);
}

/** Whether reports are actually going anywhere. `/health` says so, so nobody has to guess. */
export function sentryEnabled(): boolean {
  return enabled;
}

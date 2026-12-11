import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Carries the current request's id to anything that logs during it.
 *
 * A log line is only useful if it can be tied to the request that caused it, and passing the id
 * down through every function that might log is the kind of plumbing that gets dropped the first
 * time somebody is in a hurry. Node's AsyncLocalStorage keeps it beside the call stack instead,
 * across awaits, so a service three layers down logs the right id without being told it.
 *
 * `RequestIdMiddleware` makes the id and opens the store; nothing else writes to it.
 */
const store = new AsyncLocalStorage<{ requestId: string }>();

/** Runs `work` with `requestId` attached to everything it does, however deeply nested. */
export function withRequestId<T>(requestId: string, work: () => T): T {
  return store.run({ requestId }, work);
}

/** The current request's id, or undefined outside a request — in a job, or at startup. */
export function currentRequestId(): string | undefined {
  return store.getStore()?.requestId;
}

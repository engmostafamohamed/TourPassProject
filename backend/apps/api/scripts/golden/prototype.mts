/**
 * Runs the prototype's own pricing code in Node.
 *
 * `design/tp-store.js` is a browser script: one IIFE that hangs `window.TPData` off the global
 * object. Nothing here reimplements it — a second implementation of the arithmetic is exactly
 * what the golden file exists to catch, so this file only builds enough of a browser for the
 * real one to load, and hands back what it exported.
 */
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

/** The slice of `window.TPData` the golden file asks questions of. */
export interface Prototype {
  progx: {
    pricing(programme: unknown, db: unknown): PrototypePricing;
    quote(programme: unknown, options: unknown, db: unknown): PrototypeQuote;
  };
  addons: {
    quote(progId: string, pax: number, days: number, picks: unknown[], db: unknown): PrototypeAddons;
  };
}

export interface PrototypePricing {
  depositPct: number;
  balanceDays: number;
  remindDays: number;
}

export interface PrototypeQuote {
  pax: number;
  adults: number;
  kids: number;
  inf: number;
  singles: number;
  unit: number;
  childUnit: number;
  fullUnit: number;
  childFull: number;
  list: number;
  seasonPct: number;
  tierPct: number;
  vehicles: number;
  perVehicle: boolean;
  gross: number;
  singleUsd: number;
  total: number;
  listUsd: number;
  depositPct: number;
  balanceDays: number;
}

export interface PrototypeAddons {
  lines: { id: string; qty: number; days: number; total: number }[];
  usd: number;
}

/**
 * What the prototype wrote to the console while loading. It tries to reach its own data source
 * on start-up and cannot here, which is fine — every call below is given its database as an
 * argument — but the complaint is kept rather than swallowed, so a real failure is still visible.
 */
export const startupMessages: string[] = [];

function fakeBrowser(): Record<string, unknown> {
  const storage = new Map<string, string>();
  const quiet = (...parts: unknown[]): void => void startupMessages.push(parts.join(' '));

  const document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
    addEventListener() {},
    referrer: '',
    hidden: true,
    body: { appendChild() {}, removeChild() {} },
  };

  const window = {
    document,
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, String(value)),
      removeItem: (key: string) => void storage.delete(key),
    },
    addEventListener() {},
    location: { href: 'http://localhost/', hostname: 'localhost', search: '' },
    navigator: { userAgent: 'node', language: 'en' },
  };

  const context: Record<string, unknown> = {
    window,
    document,
    console: { log: quiet, warn: quiet, error: quiet, info: quiet, debug: quiet },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    // No network: the prototype falls back to the database it is handed.
    fetch: () => Promise.reject(new Error('the golden file runs offline')),
    crypto: globalThis.crypto,
    TextEncoder,
    TextDecoder,
    URL,
  };
  context['globalThis'] = context;
  context['self'] = context;
  return context;
}

/** Loads `design/tp-store.js` and returns the pricing functions it exports. */
export function loadPrototype(storePath: URL): Prototype {
  const context = fakeBrowser();
  createContext(context);
  runInContext(readFileSync(storePath, 'utf8'), context, { filename: 'tp-store.js' });

  const api = (context['window'] as { TPData?: Prototype }).TPData;
  if (!api?.progx?.quote || !api.addons?.quote) {
    throw new Error(`tp-store.js loaded but exported no quote function. ${startupMessages.join(' ')}`);
  }
  return api;
}

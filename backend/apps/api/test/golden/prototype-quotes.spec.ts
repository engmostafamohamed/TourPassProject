/**
 * Guards `prototype-quotes.json` itself.
 *
 * The file is generated — `pnpm --filter @tourpass/api golden:generate` — and is the reference
 * every pricing change is measured against (D17). It is also a plain JSON file that a merge, a
 * formatter or a well-meaning edit could quietly damage, and a damaged reference is worse than
 * none: the suite would still pass and the prices would still be wrong.
 *
 * So this checks the arithmetic that must hold inside each row, whatever the prototype said.
 * Whether the numbers are the prototype's is the generator's job, not this file's.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

interface Row {
  name: string;
  given: { programme: { id: string; listUsd: number }; days: number };
  expect: Record<string, number | boolean>;
}

const golden = JSON.parse(readFileSync(join(__dirname, 'prototype-quotes.json'), 'utf8')) as {
  cases: number;
  rows: Row[];
};

const MONEY = [
  'listUsd',
  'fullUnitUsd',
  'unitUsd',
  'childFullUsd',
  'childUnitUsd',
  'tripUsd',
  'singleSupplementUsd',
  'quoteTotalUsd',
  'addonsUsd',
  'totalUsd',
  'depositUsd',
  'balanceUsd',
] as const;

describe('the golden price file', () => {
  it('holds cases, and says how many it holds', () => {
    expect(golden.rows.length).toBeGreaterThan(0);
    expect(golden.cases).toBe(golden.rows.length);
  });

  it('names every case once', () => {
    const names = golden.rows.map((row) => row.name);
    expect(new Set(names).size).toBe(names.length);
  });

  describe.each(golden.rows.map((row) => [row.name, row] as const))('%s', (_name, row) => {
    const e = row.expect as Record<string, number>;

    it('quotes whole dollars, never negative', () => {
      for (const field of MONEY) {
        expect(Number.isInteger(e[field]), `${field} is ${e[field]}`).toBe(true);
        expect(e[field]).toBeGreaterThanOrEqual(0);
      }
    });

    it('adds up: trip + single rooms + add-ons = the total', () => {
      expect(e['quoteTotalUsd']).toBe(e['tripUsd']! + e['singleSupplementUsd']!);
      expect(e['totalUsd']).toBe(e['quoteTotalUsd']! + e['addonsUsd']!);
    });

    it('splits the total into a deposit and a balance that meet again', () => {
      expect(e['depositUsd']).toBe(Math.round((e['totalUsd']! * e['depositPct']!) / 100));
      expect(e['depositUsd']! + e['balanceUsd']!).toBe(e['totalUsd']);
    });

    it('counts heads consistently, and leaves infants out of them', () => {
      expect(e['pax']).toBe(e['adults']! + e['kids']!);
      expect(e['singles']).toBeLessThanOrEqual(e['adults']!);
    });

    it('charges per vehicle or per traveller, never both', () => {
      if (e['perVehicle'] as unknown as boolean) {
        expect(e['vehicles']).toBeGreaterThan(0);
      } else {
        expect(e['vehicles']).toBe(0);
        expect(e['tripUsd']).toBe(e['adults']! * e['unitUsd']! + e['kids']! * e['childUnitUsd']!);
      }
    });
  });
});

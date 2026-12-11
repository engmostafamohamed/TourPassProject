/**
 * Writes test/golden/prototype-quotes.json: every number our pricing engine will have to match.
 *
 *   pnpm --filter @tourpass/api golden:generate
 *
 * D17 allows no pricing code before this file exists, and the reason is in how it is produced.
 * The quotes are not calculated here and they are not read off a screen — the prototype's own
 * `pxQuote` and `addonQuote` are loaded and asked, so the file cannot inherit a mistake in
 * anybody's reading of them. When our engine disagrees with a row, the engine is wrong.
 *
 * Re-runnable: same input, same output, byte for byte. The prototype's demo clock does not
 * reach the arithmetic — a departure generated for a weekly or daily programme carries no price
 * of its own, and fixed-date departures are read with `all`, which skips every clock filter.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CASES, PROGRAMMES, type Case } from './golden/cases.mts';
import { loadPrototype, startupMessages, type Prototype } from './golden/prototype.mts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..', '..');
const STORE = new URL(`file:///${join(REPO, 'design', 'tp-store.js').replace(/\\/g, '/')}`);
const SEED = join(REPO, 'seed', 'seed-db.json');
const OUT = join(HERE, '..', 'test', 'golden', 'prototype-quotes.json');

/** One row of the golden file: what was asked, and what the prototype answered. */
interface GoldenRow {
  name: string;
  given: {
    programme: { id: string; type: string; listUsd: number; pricing: Record<string, unknown> };
    travellers: Case['travellers'];
    addons: NonNullable<Case['addons']>;
    days: number;
  };
  expect: Record<string, number | boolean>;
}

/**
 * The money a booking actually asks for, which is three numbers the quote alone does not carry.
 * `tourpass-booking.html` builds them this way; promo codes, vouchers and custom routes belong
 * to later epics and are left out rather than guessed at.
 */
function amountsDue(tripUsd: number, addonsUsd: number, depositPct: number) {
  const total = tripUsd + addonsUsd;
  const deposit = Math.round((total * depositPct) / 100);
  return { totalUsd: total, depositUsd: deposit, balanceUsd: total - deposit };
}

function ask(prototype: Prototype, db: unknown, testCase: Case): GoldenRow {
  const programme = PROGRAMMES[testCase.programme];
  if (!programme) throw new Error(`${testCase.name}: no programme fixture "${testCase.programme}"`);

  const days = testCase.days ?? 1;
  const picks = testCase.addons ?? [];

  const quote = prototype.progx.quote(programme, testCase.travellers, db);
  const addons = prototype.addons.quote(programme.id, quote.pax, days, picks, db);
  const due = amountsDue(quote.total, addons.usd, quote.depositPct);

  return {
    name: testCase.name,
    given: {
      programme: {
        id: programme.id,
        type: programme.type,
        listUsd: programme.price,
        pricing: programme.x.pricing,
      },
      travellers: testCase.travellers,
      addons: picks,
      days,
    },
    expect: {
      // who is counted
      pax: quote.pax,
      adults: quote.adults,
      kids: quote.kids,
      infants: quote.inf,
      singles: quote.singles,
      // what one traveller pays
      listUsd: quote.list,
      fullUnitUsd: quote.fullUnit,
      unitUsd: quote.unit,
      childFullUsd: quote.childFull,
      childUnitUsd: quote.childUnit,
      // which rules fired
      seasonPct: quote.seasonPct,
      tierPct: quote.tierPct,
      perVehicle: quote.perVehicle,
      vehicles: quote.vehicles,
      // the trip
      tripUsd: quote.gross,
      singleSupplementUsd: quote.singleUsd,
      beforeDiscountUsd: quote.listUsd,
      quoteTotalUsd: quote.total,
      // the add-ons
      addonsUsd: addons.usd,
      addonLines: addons.lines.length,
      // what is actually charged, and when the rest falls due
      ...due,
      depositPct: quote.depositPct,
      balanceDueDaysBeforeStart: quote.balanceDays,
    },
  };
}

async function main(): Promise<void> {
  const seed = JSON.parse(await readFile(SEED, 'utf8')) as Record<string, unknown>;

  // Everything `pxQuote` and `addonQuote` read. The add-ons are the seed's real 116; the
  // programmes come from the fixtures, so `extra` and `meta` stay empty on purpose.
  const db = { settings: seed['settings'], addons: seed['addons'], bookings: [], extra: [], meta: {} };

  const prototype = loadPrototype(STORE);
  const rows = CASES.map((testCase) => ask(prototype, db, testCase));

  const document = {
    note:
      'Generated from the prototype, never written by hand. Run `pnpm --filter @tourpass/api ' +
      'golden:generate` to rebuild. Our pricing engine must reproduce every `expect` exactly (D17).',
    source: 'design/tp-store.js — pxQuote and addonQuote, called through window.TPData',
    generator: 'backend/apps/api/scripts/generate-golden-quotes.mts',
    currency: 'USD, whole dollars, as the prototype rounds them',
    cases: rows.length,
    rows,
  };

  await mkdir(dirname(OUT), { recursive: true });
  const next = `${JSON.stringify(document, null, 2)}\n`;
  const current = await readFile(OUT, 'utf8').catch(() => '');
  await writeFile(OUT, next, 'utf8');

  console.log(`${rows.length} cases ${current === next ? 'unchanged' : 'written'} → ${OUT}`);
  if (startupMessages.length > 0) {
    console.log(
      `(the prototype logged ${startupMessages.length} start-up message(s); its own data source is not used here)`,
    );
  }

  // The prototype keeps a poll timer alive, as it would in a page that stays open.
  process.exit(0);
}

await main();

/**
 * What the golden file asks the prototype.
 *
 * **Why the programmes are configured here and not read from the seed.** None of the twelve
 * seeded programmes carries a single pricing rule: no child discount, no single supplement, no
 * season, no group tier, no per-vehicle price. Every quote over the seed as it stands runs one
 * line of arithmetic, `adults × round(price)`, and TP-90 asks for a file that covers all of them.
 *
 * So each fixture below starts from a real seeded programme — its id, type and list price — and
 * turns on the rules that programme would plausibly use. In the prototype these live in
 * `meta[id].x.pricing`, written by the programme editor; here they sit on the programme object,
 * which `pxCfg` reads first. The arithmetic is still the prototype's own.
 */

/** A programme as `pxQuote` wants it: the seeded fields, plus the rules under `x`. */
export interface ProgrammeFixture {
  id: string;
  type: 'package' | 'day' | 'route';
  price: number;
  seats: number;
  x: { pricing: Record<string, unknown> };
}

const programme = (
  id: string,
  type: ProgrammeFixture['type'],
  price: number,
  pricing: Record<string, unknown>,
): ProgrammeFixture => ({ id, type, price, seats: 16, x: { pricing } });

/**
 * Seven programmes: one with no rules at all, five with exactly one rule each so a wrong number
 * names its own cause, and one with all of them, because the rules are applied in an order that
 * only shows up when they meet.
 */
export const PROGRAMMES: Record<string, ProgrammeFixture> = {
  // The seed's own state: nothing configured. The baseline every other case is read against.
  plain: programme('eg11', 'package', 1340, {}),

  // Children aged 2–11 pay 70%. Rounded per traveller, not on the group total.
  child: programme('luxaswan5', 'package', 690, {
    child: { on: true, from: 2, to: 11, pct: 70 },
  }),

  // A room to yourself on a package costs $240 on top, and never more rooms than adults.
  single: programme('cruise', 'route', 780, {
    single: { on: true, usd: 240 },
  }),

  // High season adds a quarter, the shoulder takes a tenth off. Both are a percentage of the
  // list price, applied before any group discount.
  season: programme('cairo4', 'package', 520, {
    seasons: [
      { from: '2026-12-20', to: '2027-01-05', pct: 25 },
      { from: '2027-06-01', to: '2027-08-31', pct: -10 },
    ],
  }),

  // The group tier is chosen by head count, and the last matching tier wins — eight travellers
  // get 10%, not 5% and then 10%.
  tier: programme('siwa3', 'package', 340, {
    tiers: [
      { min: 4, pct: 5 },
      { min: 8, pct: 10 },
    ],
  }),

  // A day trip priced by the car, not by the seat: $260 a vehicle, four travellers to a vehicle.
  // Five travellers need two vehicles and pay for both.
  vehicle: programme('abusimbel', 'day', 95, {
    vehicle: { on: true, usd: 260, cap: 4 },
  }),

  // Everything at once, which is the only way to see the order: season raises the list price,
  // the tier discounts that, the deal discounts that, and only then does the child percentage
  // apply to the result.
  everything: programme('whitedesert', 'package', 180, {
    child: { on: true, from: 2, to: 11, pct: 65 },
    single: { on: true, usd: 90 },
    seasons: [{ from: '2026-12-20', to: '2027-01-05', pct: 25 }],
    tiers: [
      { min: 4, pct: 5 },
      { min: 8, pct: 12 },
    ],
    depositPct: 30,
    balanceDays: 21,
  }),
};

/** Who is travelling. `off` is a live deal, as a percentage. */
export interface Travellers {
  date?: string;
  adults: number;
  children?: number;
  infants?: number;
  singles?: number;
  off?: number;
}

const IN_HIGH_SEASON = '2026-12-28';
const IN_LOW_SEASON = '2027-07-15';
const OUTSIDE_SEASON = '2027-03-10';

/** One question for the prototype: a programme, who is travelling, and which add-ons. */
export interface Case {
  name: string;
  programme: keyof typeof PROGRAMMES;
  travellers: Travellers;
  /** Add-on ids from the seed, with the quantity the traveller picked. */
  addons?: { id: string; qty?: number; date?: string }[];
  /** Nights, for add-ons priced per day. */
  days?: number;
}

export const CASES: Case[] = [
  // ---- the baseline: no rule is on, so the total is adults × price -------------------------
  { name: 'plain · one adult', programme: 'plain', travellers: { adults: 1 } },
  { name: 'plain · two adults', programme: 'plain', travellers: { adults: 2 } },
  // **A child on a programme with no child rule disappears.** `kids` is zeroed, so two children
  // travel free and are not counted in `pax` — which also means they take no seat. The quote is
  // the same as for two adults alone. Recorded because it is surprising, not because it is right.
  {
    name: 'plain · children vanish when no child rule is set',
    programme: 'plain',
    travellers: { adults: 2, children: 2 },
  },
  // Infants are counted and carried, never charged, and never part of pax.
  { name: 'plain · infants are free and not pax', programme: 'plain', travellers: { adults: 2, infants: 2 } },

  // ---- the child percentage ----------------------------------------------------------------
  { name: 'child · adults only', programme: 'child', travellers: { adults: 2 } },
  { name: 'child · one child', programme: 'child', travellers: { adults: 2, children: 1 } },
  { name: 'child · more children than adults', programme: 'child', travellers: { adults: 1, children: 3 } },
  // 70% of an odd price is where per-traveller rounding shows.
  {
    name: 'child · with a deal, so rounding meets rounding',
    programme: 'child',
    travellers: { adults: 2, children: 2, off: 15 },
  },

  // ---- the single supplement ----------------------------------------------------------------
  { name: 'single · nobody alone', programme: 'single', travellers: { adults: 2 } },
  { name: 'single · one room alone', programme: 'single', travellers: { adults: 2, singles: 1 } },
  // More single rooms than adults is impossible; the prototype clamps rather than charging them.
  {
    name: 'single · more rooms than adults is clamped',
    programme: 'single',
    travellers: { adults: 2, singles: 5 },
  },

  // ---- seasons --------------------------------------------------------------------------------
  {
    name: 'season · outside any season',
    programme: 'season',
    travellers: { adults: 2, date: OUTSIDE_SEASON },
  },
  {
    name: 'season · high season adds 25%',
    programme: 'season',
    travellers: { adults: 2, date: IN_HIGH_SEASON },
  },
  {
    name: 'season · low season takes 10% off',
    programme: 'season',
    travellers: { adults: 2, date: IN_LOW_SEASON },
  },
  { name: 'season · no date at all', programme: 'season', travellers: { adults: 2 } },

  // ---- group tiers -----------------------------------------------------------------------------
  { name: 'tier · below the first tier', programme: 'tier', travellers: { adults: 3 } },
  { name: 'tier · exactly at the first tier', programme: 'tier', travellers: { adults: 4 } },
  { name: 'tier · between the two tiers', programme: 'tier', travellers: { adults: 6 } },
  { name: 'tier · at the second tier, the later one wins', programme: 'tier', travellers: { adults: 8 } },
  // The same six adults with two children, on a programme whose child rule is off: the children
  // are dropped before the tier is chosen, so the head count stays six and the tier stays 5%.
  {
    name: 'tier · children dropped, so they do not raise the tier',
    programme: 'tier',
    travellers: { adults: 6, children: 2 },
  },

  // ---- a price per vehicle ------------------------------------------------------------------------
  { name: 'vehicle · one car', programme: 'vehicle', travellers: { adults: 3 } },
  { name: 'vehicle · exactly full', programme: 'vehicle', travellers: { adults: 4 } },
  // The fifth traveller needs a second car, and the car is paid for whole.
  { name: 'vehicle · one over, so two cars', programme: 'vehicle', travellers: { adults: 5 } },
  { name: 'vehicle · a deal applies to the cars', programme: 'vehicle', travellers: { adults: 5, off: 20 } },

  // ---- deals ---------------------------------------------------------------------------------------
  { name: 'deal · none', programme: 'plain', travellers: { adults: 2, off: 0 } },
  { name: 'deal · 15%', programme: 'plain', travellers: { adults: 2, off: 15 } },
  { name: 'deal · 22%, the live eg11 deal', programme: 'plain', travellers: { adults: 2, off: 22 } },
  { name: 'deal · 30%', programme: 'plain', travellers: { adults: 2, off: 30 } },

  // ---- every rule at once, which is where the order of operations shows ----------------------------
  {
    name: 'everything · plain pair, no season',
    programme: 'everything',
    travellers: { adults: 2, date: OUTSIDE_SEASON },
  },
  {
    name: 'everything · season and tier together',
    programme: 'everything',
    travellers: { adults: 4, date: IN_HIGH_SEASON },
  },
  // Seven adults are below the 8-tier; the eighth head is a child, and the tier moves to 12%.
  // This is where children do count, because this programme's child rule is on.
  {
    name: 'everything · a child completes the group tier',
    programme: 'everything',
    travellers: { adults: 7, children: 1, date: OUTSIDE_SEASON },
  },
  {
    name: 'everything · season, tier, children, a room alone and a deal',
    programme: 'everything',
    travellers: { adults: 8, children: 2, infants: 1, singles: 2, date: IN_HIGH_SEASON, off: 22 },
  },

  // ---- add-ons, by the four ways they are charged ---------------------------------------------------
  { name: 'add-on · none', programme: 'plain', travellers: { adults: 2 }, addons: [] },
  {
    name: 'add-on · per booking, charged once',
    programme: 'plain',
    travellers: { adults: 2 },
    addons: [{ id: 'photographer' }],
    days: 11,
  },
  {
    name: 'add-on · per person',
    programme: 'plain',
    travellers: { adults: 2 },
    addons: [{ id: 'balloon', qty: 2 }],
    days: 11,
  },
  {
    name: 'add-on · per day',
    programme: 'plain',
    travellers: { adults: 2 },
    addons: [{ id: 'car-suv' }],
    days: 11,
  },
  {
    name: 'add-on · per person per day',
    programme: 'plain',
    travellers: { adults: 3 },
    addons: [{ id: 'insurance', qty: 3 }],
    days: 11,
  },
  {
    name: 'add-on · several at once',
    programme: 'plain',
    travellers: { adults: 3 },
    addons: [{ id: 'balloon', qty: 3 }, { id: 'car-suv' }],
    days: 11,
  },
  // A `choice` group is one-of: picking a second from the same group must change nothing.
  {
    name: 'add-on · two from one choice group, only the first counts',
    programme: 'plain',
    travellers: { adults: 2 },
    addons: [{ id: 'car-sedan' }, { id: 'car-suv' }],
    days: 11,
  },
  // Quantity above the head count is clamped to it.
  {
    name: 'add-on · per person, more than there are people',
    programme: 'plain',
    travellers: { adults: 2 },
    addons: [{ id: 'balloon', qty: 9 }],
    days: 11,
  },
];

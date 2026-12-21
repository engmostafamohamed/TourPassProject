/**
 * What a pricing rule is (`TP-98`).
 *
 * One table, `pricing_rules`, holds five different rules, so every column on it is nullable and
 * most are null on any given row. Something has to turn those half-filled rows into the numbers
 * a quote is computed from — read the defaults, clamp the nonsense, drop the rules that would
 * have no effect, and put the ordered ones in order.
 *
 * Until `TP-98` all of that lived in one 106-line `pricingRulesOf`, which meant each rule's own
 * file described behaviour it did not contain: `group-tier.ts` said "`pricingRulesOf` sorts them
 * by head count", and `DEFAULT_CHILD_PCT` was declared in `child.ts` **and again** in
 * `pricing-rules.ts`, which never imported it. Two copies of one rule is one copy and one bug —
 * the lesson `TP-76` wrote down after finding `seatsFor` in two workspaces.
 *
 * So a rule now reads its own rows. `pricingRulesOf` is the list of rules and the order they are
 * read in, and nothing else.
 *
 * **This interface is the parse layer, not the arithmetic**, and that is deliberate. `TP-98` asks
 * for "one file per rule behind the PricingRule interface"; the arithmetic cannot honestly go
 * behind one, because the six rules do not share a shape — the season and the tier multiply a
 * price, the child rule changes the head count and yields a second price line, the single room
 * adds a flat amount to the total after every discount, and the vehicle replaces the per-seat
 * price entirely while skipping the tier on purpose. Forcing those through one `apply(ctx) → ctx`
 * would make the context object the real interface and move the order — the only part of pricing
 * that is hard to get right — into an array. `quote()` therefore stays the six readable lines of
 * arithmetic it is, and the reasoning is on the issue.
 */

/**
 * The kinds the database stores, declared here rather than imported from the generated Prisma
 * client so the domain stays testable without one — the convention `booking.ts` and
 * `addon-quote.ts` follow. `pricing-rules.spec.ts` asserts this equals the database enum, so the
 * convenience cannot quietly become a lie: that is exactly how `TP-33` shipped a DTO enum that
 * rejected the commonest programme type there is.
 *
 * **A deal is not among them**, although `rules/deal.ts` exists. A deal is a row in the
 * `deals` table and belongs to the promotions module; by the time a price reaches pricing it is
 * one percentage. So there are five kinds and six rule files, and `deal.ts` is a plain function.
 */
export type PricingRuleKind = 'season' | 'group_tier' | 'child' | 'single_room' | 'vehicle';

/** Every kind, for the guard that each one has a rule to read it. */
export const PRICING_RULE_KINDS: readonly PricingRuleKind[] = [
  'season',
  'group_tier',
  'child',
  'single_room',
  'vehicle',
];

/** A `PricingRule` row with its numbers already read out of Prisma's `Decimal`. */
export interface PricingRuleRow {
  kind: PricingRuleKind;
  /** `2026-12-20`: a season runs over calendar days, not instants (D12). */
  fromDate: string | null;
  toDate: string | null;
  minPax: number | null;
  childAgeFrom: number | null;
  childAgeTo: number | null;
  pct: number | null;
  amountMinor: number | null;
  vehicleCapacity: number | null;
}

/**
 * What a rule needs to know about the programme it is being read for.
 *
 * Only the single-room rule uses it today — a day trip has no night, so there is no room to have
 * to yourself — and it is passed to all five rather than to that one, because an interface with
 * one signature is the whole point of having an interface.
 */
export interface ProgrammeContext {
  /** `package`, `route` or `day`. Not an enum here: `catalog` owns that vocabulary. */
  programmeType: string;
}

/**
 * One rule, reading its own rows.
 *
 * `T` is what the rule contributes to `ProgrammePricing`: one value or null for the rules a
 * programme has at most one of, a sorted list for the ones it can have several of.
 */
export interface PricingRule<T> {
  /** The `pricing_rules.kind` this rule is stored under. */
  readonly kind: PricingRuleKind;

  /**
   * Reads the rows of this kind — and only this kind; the caller has already filtered them —
   * into what a quote needs, or the empty answer when there is nothing usable among them.
   */
  read(rows: readonly PricingRuleRow[], context: ProgrammeContext): T;
}

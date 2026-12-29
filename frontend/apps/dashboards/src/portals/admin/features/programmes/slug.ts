/**
 * A web address proposed from the English title, so the editor does not have to invent one.
 *
 * **It is the backend's `slugify` written again, on purpose.** The two workspaces share no code by
 * design — the only link between them is the contract — which is why `formatMoney`, `formatDay`
 * and `directionOf` each exist twice as well. What keeps them honest is that each side's spec
 * pins the exact strings, so a drift is a red test rather than something a visitor finds.
 *
 * It only ever **proposes**. The field is the editor's to change afterwards, and whether the
 * address is free is the server's answer (`SLUG_TAKEN`). Correcting a slug silently is the thing
 * this must not do: an editor who typed `Luxor & Aswan` and was quietly given `luxor-aswan` has
 * had a decision made for them, and the same code path forgives a typo into an address nobody
 * chose and a visitor eventually finds.
 */

/** The same ceiling the server enforces. Written here rather than imported, as above. */
export const SLUG_MAX = 60;

export function slugify(title: string): string {
  return (
    title
      .normalize('NFKD')
      // Strip the accents NFKD has just split off, so `Café` becomes `cafe` and not `cafe` with a
      // dangling mark that the next step would turn into a hyphen.
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .slice(0, SLUG_MAX)
      // Trim again: the slice can land on a hyphen.
      .replace(/-+$/gu, '')
  );
}

/**
 * The programme screens' own addresses.
 *
 * **`PROGRAMMES_PATH` is the section's own name, and that is not a detail.** `menuFor` builds
 * every menu entry as `/<section>`, so the "Programmes" row has pointed at `/programmes` since
 * `TP-54` built the shell — and has landed on the catch-all ever since, because nothing answered
 * it. `TP-72` found the same thing one section over, where `TP-54` had guessed `/staff` for a
 * page the menu calls `/team`. One word, taken from the section, pinned in a spec.
 */

/** The catalogue, which is the `programmes` section's page. */
export const PROGRAMMES_PATH = '/programmes';

/** The new-programme wizard. Before `/programmes/:id`, so the literal wins. */
export const NEW_PROGRAMME_PATH = '/programmes/new';

/** The editor. */
export const PROGRAMME_PATH = '/programmes/:id';

/** The same address with a real id in it, for a link or a redirect. */
export const programmePathFor = (id: string): string => `/programmes/${id}`;

/**
 * Which parts of a programme the editor can show.
 *
 * **Its own file, and ESLint is what asked for that**: a module that exports a component and a
 * constant breaks fast refresh, so editing the tab bar would reload the whole app instead of
 * swapping the component — the same rule `TP-425` ran into with a helper exported from a page.
 *
 * The prototype has thirteen tabs and this has six, which is the honest shape of what is built:
 * the basics (`TP-55`), the days, the photographs and the policies (`TP-56`), the dates
 * (`TP-57`) and the prices (`TP-58`). Route, add-ons, SEO, languages, agents and history are
 * each their own story, and a tab that led to an empty panel would be a promise the back office
 * does not keep.
 */
export const EDITOR_TABS = ['basics', 'itinerary', 'photos', 'policies', 'dates', 'price'] as const;

export type EditorTab = (typeof EDITOR_TABS)[number];

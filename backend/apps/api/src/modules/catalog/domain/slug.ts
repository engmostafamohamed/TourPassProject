/**
 * A programme's slug: what it is called in a URL, and how one is proposed from a title.
 *
 * **The prototype has none.** Its programmes carry ids it made up — `eg11`, `cairo4`, and for a
 * new one `'new' + now.toString(36)` — and it never puts them in an address, because it has no
 * addresses: `tp-shell.js` routes by hash. Ours is in `/programs/<slug>`, in the sitemap, in
 * every link a traveller has mailed to a friend and in whatever Google has indexed. So this is
 * ours, and it is checked rather than tidied up silently.
 *
 * Silently tidying is the tempting version and it is the wrong one. An editor who types
 * `Luxor & Aswan` and gets `luxor-aswan` has had a decision made for them; an editor who types
 * `Luxor   Aswan!!` and gets `luxor-aswan` has had a typo forgiven. The two are the same code
 * path and the second is a programme published under an address nobody chose. So `slugify` is
 * what the **form** uses to fill the field in, where the editor can see it and change it, and
 * `slugProblem` is what the **server** refuses with.
 */
import { fieldProblem, type FieldProblem } from '@tourpass/shared';

/**
 * Three characters is the shortest thing that reads as a name — `nile` and `giza` are real
 * answers, `a` is a mistake. Sixty is well past any title anybody has written and short enough
 * that the whole URL stays readable in a message.
 */
export const SLUG_MIN = 3;
export const SLUG_MAX = 60;

/**
 * Lower case, `a-z0-9`, single hyphens between them, none at either end.
 *
 * No underscores and no dots: both are legal in a path and both read as a file name rather than
 * a page. No Arabic, although every title has an Arabic half — a percent-encoded Arabic slug is
 * unreadable in exactly the places a slug exists to be readable in, and the Arabic page is
 * `/ar/programs/<slug>`, the same slug under a language prefix (`D50`).
 */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** Why a slug was refused, or `null` when it is fine. One reason, the first that applies. */
export type SlugProblem = 'empty' | 'too_short' | 'too_long' | 'malformed';

export function slugProblem(slug: string): SlugProblem | null {
  if (slug.length === 0) return 'empty';
  if (slug.length < SLUG_MIN) return 'too_short';
  if (slug.length > SLUG_MAX) return 'too_long';

  return SLUG.test(slug) ? null : 'malformed';
}

/** The sentence each refusal earns, as `details` in `D51`'s one shape, pointing at the control. */
export function slugFieldProblem(problem: SlugProblem): { fields: FieldProblem[] } {
  return fieldProblem('slug', problem, SLUG_MESSAGES[problem]);
}

const SLUG_MESSAGES: Readonly<Record<SlugProblem, string>> = {
  empty: 'A programme needs a web address.',
  too_short: `At least ${String(SLUG_MIN)} characters.`,
  too_long: `At most ${String(SLUG_MAX)} characters.`,
  malformed: 'Lower-case letters, numbers and hyphens only.',
};

/**
 * A slug proposed from a title, for the form to fill in.
 *
 * It answers the empty string for a title with nothing usable in it — Arabic alone, or
 * punctuation — rather than inventing something: the editor then types one, which is better than
 * being handed `---` and wondering where it came from. `slugProblem` refuses the empty string,
 * so nothing can be saved on the strength of a bad proposal.
 */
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

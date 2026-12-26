/**
 * Which languages this product is written in.
 *
 * `v1.0.0` ships English and Arabic (`D50`). The prototype's other 25 are an overlay on the
 * English that `cms.prisma` already fits — keyed `@@id([textKey, locale])` — so adding one later
 * unbuilds nothing, and this list is what would grow.
 *
 * **One list, because four files had written it out by hand**: two request DTOs, the programme
 * search and the programme response. That was inert while nothing branched on a language; the
 * first code to choose a template by it is the first code that could get it wrong.
 *
 * The website has its own copy, in `frontend/packages/shared`, and that is the architecture
 * rather than a lapse: the two workspaces share no code at all, by design, and the only thing
 * that crosses is the OpenAPI contract. The contract is what keeps them honest — a locale this
 * list does not hold is refused by the request schema generated from it.
 */
export const LANGUAGES = ['en', 'ar'] as const;

export type Language = (typeof LANGUAGES)[number];

/**
 * What to write in when nobody has said, or has said something this build cannot write.
 *
 * It is a real fallback and not a formality: `customers.locale` is a `String` column, so it can
 * hold `fr` from a prototype import or an empty string from a bad write, and a template looked up
 * by a locale nothing answers for renders an empty email.
 */
export const DEFAULT_LANGUAGE: Language = 'en';

/** The ones written right to left. Three more of the prototype's 27 are (`he`, `fa`, `ur`). */
const RTL: ReadonlySet<string> = new Set(['ar']);

/**
 * `rtl` or `ltr`, for anything the server lays out itself.
 *
 * The invoice PDF needs it, and `layout.tsx` — every email this product sends — had been
 * writing `language === 'ar'` since `TP-103`, which is the comparison that breaks on the fifth
 * language. Four of the prototype's 27 run right to left (`D50`), so it reads this now too. The website has its own copy of this function for `<html dir>`, which is the
 * same arrangement as `formatMoney` and `formatDay` and for the same reason — the two workspaces
 * share no code, so each side's spec pins the answer and a drift is visible rather than found by
 * a reader of a backwards page.
 */
export function directionOf(language: Language): 'ltr' | 'rtl' {
  return RTL.has(language) ? 'rtl' : 'ltr';
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/** Text a traveller reads, in both languages: the shape every title and name is stored in. */
export type Translated = Record<Language, string>;

/**
 * Reads a `jsonb` column into a `Translated`, filling in what is not there.
 *
 * Prisma types a `jsonb` column as `JsonValue`, so **nothing guarantees either key is present**
 * — which `TP-33` found the hard way, where a type that promised a name read `undefined` from
 * the data while every check stayed green, and `TP-440` and `TP-43` repeated it. An empty string
 * renders an empty line; `undefined` renders the word `undefined` in a customer's inbox.
 */
export function translatedOf(value: unknown): Translated {
  const text = (value ?? {}) as Partial<Record<Language, unknown>>;

  return {
    en: typeof text.en === 'string' ? text.en : '',
    ar: typeof text.ar === 'string' ? text.ar : '',
  };
}

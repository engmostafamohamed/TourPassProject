import { z } from 'zod';

/**
 * Text a traveller reads, in both languages.
 *
 * Every programme title, city name and place description is stored as `jsonb { en, ar }`, so it
 * is one shape and it is described once. The API returns both and the screen picks: a client
 * that has the Arabic already does not have to ask again when the visitor switches language.
 *
 * **It lives in `platform/http` because two portals answer with it** — the website's catalogue and
 * now the client dashboard's trip page (`TP-49`). A second copy under another portal was rejected
 * by the contract builder itself: `Two different schemas are both called Translated`, which is
 * that guard doing its job. One model id means one definition, wherever it is used.
 */
export const translated = z
  .object({
    en: z.string(),
    ar: z.string(),
  })
  .meta({ id: 'Translated', example: { en: 'Luxor', ar: 'الأقصر' } });

/** The same, where nobody has written the text yet. */
export const translatedOrNull = translated.nullable();

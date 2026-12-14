import { z } from 'zod';

/**
 * Text a traveller reads, in both languages.
 *
 * Every programme title, city name and place description is stored as `jsonb { en, ar }`, so it
 * is one shape and it is described once. The API returns both and the screen picks: a client
 * that has the Arabic already does not have to ask again when the visitor switches language.
 */
export const translated = z
  .object({
    en: z.string(),
    ar: z.string(),
  })
  .meta({ id: 'Translated', example: { en: 'Luxor', ar: 'الأقصر' } });

/** The same, where nobody has written the text yet. */
export const translatedOrNull = translated.nullable();

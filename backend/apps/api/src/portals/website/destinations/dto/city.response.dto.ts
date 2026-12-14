import { z } from 'zod';

import type { CityListItem } from '../../../../modules/catalog/index.js';
import { translated } from '../../shared/translated.schema.js';

/**
 * What `GET /cities` answers with.
 *
 * The shape is written here, beside the route, and the compile-time check at the bottom is what
 * keeps it honest: if the catalogue's `CityListItem` grows a field or changes one, this file
 * stops compiling rather than quietly publishing a contract that no longer matches the body.
 */
export const cityResponseSchema = z
  .object({
    slug: z.string().describe('The city in a URL, and the value `?city=` takes.').meta({ example: 'luxor' }),
    name: translated.describe('The city, in both languages.'),
    programmeCount: z
      .int()
      .describe('How many programmes a visitor can see in this city. Counted on request, never stored.')
      .meta({ example: 3 }),
  })
  .meta({
    id: 'City',
    example: { slug: 'luxor', name: { en: 'Luxor', ar: 'الأقصر' }, programmeCount: 3 },
  });

export const cityListResponseSchema = z.array(cityResponseSchema).describe('Active cities, in slug order.');

/** A body this contract describes is a body the catalogue actually returns. */
export type CityResponseDto = z.infer<typeof cityResponseSchema>;
export const CITY_RESPONSE_MATCHES_THE_QUERY: (item: CityListItem) => CityResponseDto = (item) => item;

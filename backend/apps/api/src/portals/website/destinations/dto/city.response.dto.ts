import { z } from 'zod';

import type { CityListItem } from '../../../../modules/catalog/index.js';
import { photoOrNull } from '../../shared/photo.schema.js';
import { translated } from '../../../../platform/http/index.js';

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
    photo: photoOrNull.describe(
      "The city's photograph. Null for the three cities the prototype names a file for and never bundled.",
    ),
  })
  .meta({
    id: 'City',
    example: {
      slug: 'luxor',
      name: { en: 'Luxor', ar: 'الأقصر' },
      programmeCount: 3,
      photo: {
        url: 'https://cdn.tourpass.com/catalog/photos/luxor-temple-luxor-egypt.jpg',
        alt: { en: 'Luxor Temple lit after sunset', ar: 'معبد الأقصر مضاءً بعد الغروب' },
        width: 1000,
        height: 746,
      },
    },
  });

export const cityListResponseSchema = z.array(cityResponseSchema).describe('Active cities, in slug order.');

/** A body this contract describes is a body the catalogue actually returns. */
export type CityResponseDto = z.infer<typeof cityResponseSchema>;
export const CITY_RESPONSE_MATCHES_THE_QUERY: (item: CityListItem) => CityResponseDto = (item) => item;

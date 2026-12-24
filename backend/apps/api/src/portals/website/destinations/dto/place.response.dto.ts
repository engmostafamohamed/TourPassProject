import { z } from 'zod';

import type { PlaceListItem } from '../../../../modules/catalog/index.js';
import { photoOrNull } from '../../shared/photo.schema.js';
import { translated, translatedOrNull } from '../../../../platform/http/index.js';

/**
 * What `GET /places` answers with.
 *
 * A place is a sight, not a product: it has no price, no departure and no seats, and it cannot
 * be booked. Everything a card needs is here, its city included, so a screen never has to join
 * two lists by hand.
 */
export const placeResponseSchema = z
  .object({
    slug: z.string().describe('The place in a URL.').meta({ example: 'karnak' }),
    name: translated.describe('The place, in both languages.'),
    kicker: translatedOrNull.describe(
      'The one line above the name on a card. Null when nobody has written one.',
    ),
    body: translatedOrNull.describe('The paragraph the card opens to show.'),
    openingHours: z
      .string()
      .nullable()
      .describe(
        'When the gate is open, as written. Free text, because a temple and a reef do not keep hours alike.',
      )
      .meta({ example: '06:00 – 17:30' }),
    visitLength: z
      .string()
      .nullable()
      .describe('How long to allow for the visit. A different question from the opening hours.')
      .meta({ example: '3 hrs' }),
    city: z
      .object({ slug: z.string(), name: translated })
      .describe('The city it is in, so a card can say so without a second request.'),
    photo: photoOrNull.describe("The place's photograph. Null when none was bundled for it."),
  })
  .meta({
    id: 'Place',
    example: {
      slug: 'karnak',
      name: { en: 'Karnak Temple', ar: 'معبد الكرنك' },
      kicker: { en: 'Thebes', ar: 'طيبة' },
      body: { en: 'The largest religious building ever made.', ar: 'أكبر مبنى ديني شُيّد على الإطلاق.' },
      openingHours: '06:00 – 17:30',
      visitLength: '3 hrs',
      city: { slug: 'luxor', name: { en: 'Luxor', ar: 'الأقصر' } },
      photo: {
        url: 'https://cdn.tourpass.com/catalog/photos/great-hypostyle-hall-karnak.jpg',
        alt: {
          en: 'The carved columns of the Great Hypostyle Hall at Karnak',
          ar: 'أعمدة قاعة الأعمدة الكبرى المنقوشة في الكرنك',
        },
        width: 1000,
        height: 741,
      },
    },
  });

export const placeListResponseSchema = z
  .array(placeResponseSchema)
  .describe("Places grouped by city, then by slug. Every city's, or one city's.");

export type PlaceResponseDto = z.infer<typeof placeResponseSchema>;
export const PLACE_RESPONSE_MATCHES_THE_QUERY: (item: PlaceListItem) => PlaceResponseDto = (item) => item;

import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { StorageClient } from '../../../../platform/storage/index.js';
import { PHOTO_SELECT, photoFrom, type Photo } from '../photo.js';

export interface PlaceListItem {
  slug: string;
  name: { en: string; ar: string };
  /** The one-line label above the name on the card. Null when nobody has written one. */
  kicker: { en: string; ar: string } | null;
  /** The paragraph the card opens to show. */
  body: { en: string; ar: string } | null;
  /** When the gate is open, as written: "08:00 – 17:00". Free text in the prototype. */
  openingHours: string | null;
  /** How long to allow for the visit: "3 hrs". A different question from the opening hours. */
  visitLength: string | null;
  city: { slug: string; name: { en: string; ar: string } };
  /** The place's photograph, or null — `giftun` has none (`TP-452`). */
  photo: Photo | null;
}

/** What `places.body` holds: three translated fields, any of which may be absent. */
interface PlaceBody {
  kicker?: { en: string; ar: string };
  body?: { en: string; ar: string };
  tip?: { en: string; ar: string };
}

/**
 * The places a visitor reads about on the home page and on a city's page.
 *
 * A place is a sight — the Sphinx, Karnak, the Blue Hole — not a programme. The home page
 * shows them under chips that filter by city, so the city comes back with each one rather
 * than in a second request the screen would have to join by hand.
 *
 * `body` is one `jsonb` column holding kicker, body and tip, which is how the schema records
 * it. Reading it is this query's job and not the screen's, so a change to that shape stops
 * here.
 */
@Injectable()
export class ListPlacesQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageClient,
  ) {}

  async run(citySlug?: string): Promise<PlaceListItem[]> {
    const places = await this.prisma.place.findMany({
      where: citySlug === undefined ? {} : { city: { slug: citySlug } },
      select: {
        slug: true,
        name: true,
        body: true,
        openingHours: true,
        visitLength: true,
        photo: { select: PHOTO_SELECT },
        city: { select: { slug: true, name: true } },
      },
      // By city, then by name inside it: the chips group by city, so this is the order they
      // are read in.
      orderBy: [{ city: { slug: 'asc' } }, { slug: 'asc' }],
    });

    return places.map((place) => {
      const body = (place.body ?? {}) as PlaceBody;

      return {
        slug: place.slug,
        name: place.name as { en: string; ar: string },
        kicker: body.kicker ?? null,
        body: body.body ?? null,
        openingHours: place.openingHours,
        visitLength: place.visitLength,
        city: { slug: place.city.slug, name: place.city.name as { en: string; ar: string } },
        photo: photoFrom(place.photo, this.storage),
      };
    });
  }
}

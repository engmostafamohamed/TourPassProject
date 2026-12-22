import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { StorageClient } from '../../../../platform/storage/index.js';
import { visibleToVisitorsWhere } from '../../domain/visibility.js';
import { PHOTO_SELECT, photoFrom, type Photo } from '../photo.js';

export interface CityListItem {
  slug: string;
  name: { en: string; ar: string };
  /**
   * How many programmes a visitor can see in this city.
   *
   * Counted, not stored. The prototype counts the same way — `PROGRAMS.filter(p => p.cities
   * includes c.id).length` — and a stored count is a number that goes stale the first time a
   * programme is archived.
   */
  programmeCount: number;
  /** The city's photograph, or null — three of the ten have none (`TP-452`). */
  photo: Photo | null;
}

/**
 * Every active city, for the home page's strip and chips and for the destinations page.
 *
 * It lists cities with no programme too, because the prototype does: `d.CITIES.map(...)` with
 * no filter, and a city reading "0 programmes" is honest about where we do not operate yet.
 * The screen decides whether to show it; the query does not decide for it.
 *
 * The photograph is `cities.photo_id`, added by `TP-452` — before that `MediaAsset` reached
 * programmes, documents, invoices and posts but no city, so nothing in the database could say
 * which picture belonged to Luxor. It is still nullable and three of the ten cities have none:
 * the prototype names a file for Hurghada, Marsa Alam and Bahariya that it never bundled. The
 * screen shows its tinted placeholder for those, which is what the prototype does too.
 */
@Injectable()
export class ListCitiesQuery {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageClient,
  ) {}

  async run(now: Date = new Date()): Promise<CityListItem[]> {
    const cities = await this.prisma.city.findMany({
      where: { active: true },
      select: {
        slug: true,
        name: true,
        photo: { select: PHOTO_SELECT },
        _count: { select: { programmes: { where: { programme: visibleToVisitorsWhere(now) } } } },
      },
      orderBy: { slug: 'asc' },
    });

    return cities.map((city) => ({
      slug: city.slug,
      name: city.name as { en: string; ar: string },
      programmeCount: city._count.programmes,
      photo: photoFrom(city.photo, this.storage),
    }));
  }
}

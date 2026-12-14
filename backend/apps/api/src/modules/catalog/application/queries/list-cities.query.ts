import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { visibleToVisitorsWhere } from '../../domain/visibility.js';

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
}

/**
 * Every active city, for the home page's strip and chips and for the destinations page.
 *
 * It lists cities with no programme too, because the prototype does: `d.CITIES.map(...)` with
 * no filter, and a city reading "0 programmes" is honest about where we do not operate yet.
 * The screen decides whether to show it; the query does not decide for it.
 *
 * There is no photo here, and that is not an oversight. `MediaAsset` has no relation to a city
 * — it reaches programmes, documents, invoices and posts — so nothing in the database can say
 * which picture belongs to Luxor. The prototype keeps that mapping in `tour-photos.js`, a file.
 * Until the admin's places editor gives a city a photo, the screen shows its placeholder, which
 * is what the prototype does for a city whose file is missing.
 */
@Injectable()
export class ListCitiesQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(now: Date = new Date()): Promise<CityListItem[]> {
    const cities = await this.prisma.city.findMany({
      where: { active: true },
      select: {
        slug: true,
        name: true,
        _count: { select: { programmes: { where: { programme: visibleToVisitorsWhere(now) } } } },
      },
      orderBy: { slug: 'asc' },
    });

    return cities.map((city) => ({
      slug: city.slug,
      name: city.name as { en: string; ar: string },
      programmeCount: city._count.programmes,
    }));
  }
}

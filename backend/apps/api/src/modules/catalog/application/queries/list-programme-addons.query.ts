import { Injectable } from '@nestjs/common';
import { cairoDay, DomainError } from '@tourpass/shared';

import type { AddonKind, AddonUnit } from '../../../../generated/prisma/enums.js';
import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { convertMinor, US_DOLLAR, type Currency } from '../../../settings/index.js';
import { isSoldByNight, offerableNights, type OfferableNight } from '../../domain/addon-nights.js';
import { visibleToVisitorsWhere } from '../../domain/visibility.js';

/** One extra a visitor may add to this trip. */
export interface ProgrammeAddon {
  code: string;
  name: { en: string; ar: string };
  description: { en: string; ar: string } | null;
  /**
   * The database's own enums, not `string`. That makes the hand-written lists in
   * `addons.response.dto.ts` fail to compile the day a kind or a unit is added to the schema
   * without the contract following — the `TP-370` guard, applied to a DTO instead of a domain
   * file.
   */
  kind: AddonKind;
  /** What the price is per: the only thing that says how to multiply it. */
  unit: AddonUnit;
  priceMinor: number;
  /** Which currency `priceMinor` is in, so nothing downstream has to assume one. */
  currency: string;
  /** Hotel stars, 3 to 5, and null for everything that is not a hotel. */
  stars: number | null;
  /** Preselected when the form opens. */
  selectedByDefault: boolean;
  /** Preselected and not removable: part of the trip, listed so a visitor can see it. */
  locked: boolean;
  /**
   * Add-ons sharing a group are one-of — two Cairo hotels, two ways to reach Abu Simbel. Null
   * for an add-on that competes with nothing.
   */
  exclusiveGroup: string | null;
  /**
   * The nights still worth offering, for an add-on sold by the night, and **null** for one that
   * is not. An empty list is not the same answer: it means this is a night-by-night add-on with
   * nothing left, which is why the two are told apart.
   */
  nights: OfferableNight[] | null;
}

/**
 * The extras one programme offers.
 *
 * Its own request rather than a field on the programme, for the reason the departures are: the
 * nights of an event add-on sell out while somebody is reading the page, and the itinerary does
 * not change at all.
 *
 * **A locked add-on is returned, not hidden.** It cannot be removed, but a visitor is entitled to
 * see what the price includes — the prototype lists it with its remove control disabled rather
 * than leaving it out.
 */
@Injectable()
export class ListProgrammeAddonsQuery {
  constructor(private readonly prisma: PrismaService) {}

  /** `currency` is what every price comes back in. Add-ons are priced in dollars (D26). */
  async run(slug: string, now: Date = new Date(), currency: Currency = US_DOLLAR): Promise<ProgrammeAddon[]> {
    const programme = await this.prisma.programme.findFirst({
      where: { slug, ...visibleToVisitorsWhere(now) },
      select: {
        addons: {
          where: { addon: { active: true } },
          select: {
            selectedByDefault: true,
            locked: true,
            addon: {
              select: {
                code: true,
                name: true,
                description: true,
                kind: true,
                unit: true,
                priceMinor: true,
                stars: true,
                groupName: true,
                events: {
                  select: { eventDate: true, seats: true, seatsSold: true, active: true },
                },
              },
            },
          },
        },
      },
    });

    // The same 404 the programme itself gives: an unpublished slug must not be distinguishable
    // from one that never existed.
    if (!programme) throw new DomainError('NOT_FOUND', 'No such programme.', { slug });

    // Cairo's day, not UTC's. A night is a calendar day and the show is in Egypt; asking a UTC
    // timestamp what day it is dated the balance a day early for part of every evening once
    // already (D12, TP-36).
    const today = cairoDay(now);

    return (
      programme.addons
        .map((link) => {
          const addon = link.addon;
          const nights = addon.events.map((event) => ({
            date: event.eventDate.toISOString().slice(0, 10),
            seats: event.seats,
            seatsSold: event.seatsSold,
            active: event.active,
          }));

          return {
            code: addon.code,
            name: translated(addon.name),
            description: addon.description === null ? null : translated(addon.description),
            kind: addon.kind,
            unit: addon.unit,
            priceMinor: convertMinor(addon.priceMinor, currency),
            currency: currency.code,
            stars: addon.stars,
            selectedByDefault: link.selectedByDefault,
            locked: link.locked,
            // The seed writes '' for an add-on in no group, and '' is not a group.
            exclusiveGroup: addon.groupName === null || addon.groupName === '' ? null : addon.groupName,
            nights: isSoldByNight(nights) ? offerableNights(nights, today) : null,
          };
        })
        // An add-on sold by the night with no night left cannot be bought, so it is not offered.
        // Listing it would invite the one question the page cannot answer: when, then?
        .filter((addon) => addon.nights === null || addon.nights.length > 0)
        .sort((a, b) => a.code.localeCompare(b.code))
    );
  }
}

/** Prisma gives `Json`, which is `unknown` until something says what shape it is. */
function translated(value: unknown): { en: string; ar: string } {
  const text = value as { en?: string; ar?: string } | null;

  return { en: text?.en ?? '', ar: text?.ar ?? '' };
}

import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';

// A value import. See the note in cities.controller.ts.
import { ListPlacesQuery } from '../../../modules/catalog/index.js';
import type { PlaceListItem } from '../../../modules/catalog/index.js';
import { ZodValidationPipe } from '../../../platform/http/index.js';

/** A slug, or nothing. The same shape a programme's slug takes, for the same reasons. */
const citySchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/)
  .optional();

/**
 * The sights a visitor reads about: the Sphinx, Karnak, the Blue Hole.
 *
 * A place is not a programme and cannot be booked. The home page shows them under chips that
 * filter by city, which is what `?city=` is for; the destinations page asks for one city's.
 */
@ApiTags('places')
@Controller('places')
export class PlacesController {
  constructor(private readonly listPlaces: ListPlacesQuery) {}

  @Get()
  @ApiOperation({
    summary: 'The places a visitor can read about',
    description:
      "Every place, or one city's, grouped by city and then by slug. Each carries its city, " +
      'so the screen does not have to join two lists by hand.',
  })
  @ApiQuery({ name: 'city', required: false, description: 'A city slug. Omit for all of them.' })
  @ApiOkResponse({ description: 'The places, by city then by slug.' })
  async list(@Query('city', new ZodValidationPipe(citySchema)) city?: string): Promise<PlaceListItem[]> {
    return this.listPlaces.run(city);
  }
}

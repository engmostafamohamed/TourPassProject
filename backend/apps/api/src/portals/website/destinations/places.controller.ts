import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import. See the note in cities.controller.ts.
import { ListPlacesQuery } from '../../../modules/catalog/index.js';
import type { PlaceListItem } from '../../../modules/catalog/index.js';
import {
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { placeListQuerySchema, type PlaceListQueryDto } from './dto/place-list.query.dto.js';
import { placeListResponseSchema } from './dto/place.response.dto.js';

/**
 * The sights a visitor reads about: the Sphinx, Karnak, the Blue Hole.
 *
 * A place is not a programme and cannot be booked. The home page shows a few under chips that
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
      'so the screen does not have to join two lists by hand. A place has no price and no ' +
      'departure: it is what a programme goes to see, not a thing to book.',
  })
  @ApiQueriesFrom(placeListQuerySchema)
  @ApiOkResponse({
    description: 'The places, by city then by slug.',
    schema: jsonSchema(placeListResponseSchema),
  })
  @ApiProblemResponses()
  async list(
    @Query(new ZodValidationPipe(placeListQuerySchema)) query: PlaceListQueryDto,
  ): Promise<PlaceListItem[]> {
    return this.listPlaces.run(query.city);
  }
}

import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import, not `import type`: Nest reads the constructor's metadata at runtime and an
// erased import leaves the global `Function` behind, which no test but app.module.spec.ts
// catches (D29).
import { ListCitiesQuery } from '../../../modules/catalog/index.js';
import type { CityListItem } from '../../../modules/catalog/index.js';
import { ApiProblemResponses, jsonSchema } from '../../../platform/http/index.js';
import { cityListResponseSchema } from './dto/city.response.dto.js';

/**
 * The cities the website can start a visitor from.
 *
 * Read by the home page's strip and by the destinations page. It takes no parameters: there are
 * ten cities and they change about once a year, so paging it would be ceremony around a list
 * that fits on one screen.
 */
@ApiTags('cities')
@Controller('cities')
export class CitiesController {
  constructor(private readonly listCities: ListCitiesQuery) {}

  @Get()
  @ApiOperation({
    summary: 'Every city, with how many programmes visit it',
    description:
      'Active cities in slug order, each with the number of programmes a visitor can see in ' +
      'it. A city with none is still listed — the screen decides whether to show it, and the ' +
      'destinations page shows them all while the home page leaves the empty ones out.',
  })
  @ApiOkResponse({ description: 'The cities, in slug order.', schema: jsonSchema(cityListResponseSchema) })
  @ApiProblemResponses()
  async list(): Promise<CityListItem[]> {
    return this.listCities.run();
  }
}

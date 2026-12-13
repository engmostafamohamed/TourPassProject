import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

// A value import, not `import type`: `emitDecoratorMetadata` writes this class into the
// constructor's metadata and Nest resolves the dependency from it. An editor that "organises"
// this into `import type` leaves the application unable to start while tsc and ESLint stay
// green — see `src/app.module.spec.ts`, which is the test that catches it.
import { GetProgrammeReviewsQuery, type ProgrammeReviews } from '../../../modules/catalog/index.js';
import { ZodValidationPipe } from '../../../platform/http/index.js';
import { programmeSlugSchema } from './dto/programme-slug.param.dto.js';
import { reviewListQuerySchema, type ReviewListQueryDto } from './dto/review-list.query.dto.js';

/**
 * What travellers said about one programme.
 *
 * Its own endpoint rather than a field on the programme, for the same reason as the
 * departures: a programme has as many reviews as it has had travellers, and a page that has
 * to carry all of them before it can be read is a page that gets slower the better the trip
 * sells. The average and the count come with each page, so a "show more" never has to ask the
 * programme endpoint again to keep its header honest.
 */
@ApiTags('programmes')
@Controller('programmes/:slug/reviews')
export class ReviewsController {
  constructor(private readonly getReviews: GetProgrammeReviewsQuery) {}

  @Get()
  @ApiOperation({
    summary: 'Reviews and the rating they make',
    description:
      'Featured reviews first, then the newest. A review hidden by staff is never returned ' +
      'and never counts towards the average. 404 for an unknown or unpublished programme, as ' +
      'the programme endpoint does. `rating.average` is null for a programme nobody has ' +
      'reviewed, which the page shows as "New" rather than as nought stars.',
  })
  // Written out because the whole query object goes through one pipe: Swagger reads decorators,
  // not Zod, so without these the contract would describe an endpoint that takes nothing.
  @ApiQuery({
    name: 'limit',
    required: false,
    schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
    description: 'How many reviews to return.',
  })
  @ApiQuery({
    name: 'offset',
    required: false,
    schema: { type: 'integer', minimum: 0, maximum: 10000, default: 0 },
    description: 'How many to skip, for the page after the first.',
  })
  @ApiOkResponse({ description: 'One page of reviews, with the rating of all of them.' })
  async list(
    @Param('slug', new ZodValidationPipe(programmeSlugSchema)) slug: string,
    @Query(new ZodValidationPipe(reviewListQuerySchema)) query: ReviewListQueryDto,
  ): Promise<ProgrammeReviews> {
    return this.getReviews.run(slug, query);
  }
}

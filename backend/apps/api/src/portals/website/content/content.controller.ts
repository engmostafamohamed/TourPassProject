import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import, not `import type`: Nest reads the constructor's metadata at runtime and an
// erased import leaves the global `Function` behind (D29).
import { GetPageQuery } from '../../../modules/cms/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  ZodValidationPipe,
  jsonSchema,
} from '../../../platform/http/index.js';
import { pageSlugSchema } from './dto/page.param.dto.js';
import { pageResponseSchema, type PageResponseDto } from './dto/page.response.dto.js';

/**
 * The pages whose words are typed rather than computed: About, the team, Careers, the Journal,
 * the FAQ, Contact, and the four a launch needs.
 *
 * `UC-W06`'s second criterion is the reason this is an endpoint at all — *"staff publish a text
 * change in the admin, then the website shows it without a deploy"*. Copy compiled into the
 * bundle could not meet it, and these pages are the ones a business edits most.
 */
@ApiTags('content')
@Controller('pages')
export class ContentController {
  constructor(private readonly page: GetPageQuery) {}

  @Get(':slug')
  @ApiOperation({
    summary: 'A content page',
    description:
      'The blocks to draw and the words to draw in them, in both languages. A page that is ' +
      'still a draft answers 404, the same as one nothing has written: whether a page exists is ' +
      'not something to tell a visitor before it is published.',
  })
  @ApiParamFrom('slug', pageSlugSchema)
  @ApiOkResponse({
    description: 'The page, its sections in order, and every text it holds.',
    schema: jsonSchema(pageResponseSchema),
  })
  @ApiProblemResponses({ notFound: 'No published page with that slug.' })
  async read(@Param('slug', new ZodValidationPipe(pageSlugSchema)) slug: string): Promise<PageResponseDto> {
    const page = await this.page.run(slug);
    if (page === null) throw new NotFoundException('No published page with that slug.');

    return page;
  }
}

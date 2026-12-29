import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it (`src/app.module.spec.ts`).
import {
  AdminProgrammeListQuery,
  AdminProgrammeQuery,
  CreateProgrammeCommand,
  ProgrammeTypesQuery,
  UpdateProgrammeCommand,
} from '../../../modules/catalog/index.js';
import { RequirePermission, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import {
  programmeBody,
  programmeListBody,
  programmeListResponseSchema,
  programmeResponseSchema,
  programmeTypesBody,
  programmeTypesResponseSchema,
  type ProgrammeListResponseDto,
  type ProgrammeResponseDto,
  type ProgrammeTypesResponseDto,
} from './dto/programme.response.dto.js';
import {
  createdProgrammeResponseSchema,
  newProgrammeBodySchema,
  saveProgrammeBodySchema,
  savedProgrammeResponseSchema,
  type CreatedProgrammeResponseDto,
  type NewProgrammeBodyDto,
  type SaveProgrammeBodyDto,
  type SavedProgrammeResponseDto,
} from './dto/upsert-programme.dto.js';

/** The id in the path, described once for the two routes that take one. */
const programmeIdParam = z.uuid().describe('The programme this is about, as `GET /programmes` lists them.');

/**
 * The programmes, as the back office writes them (`UC-S02`).
 *
 * **The first route in this portal that is not about people**, and the first write in the product
 * that several staff reach for at once on purpose: a planner on the itinerary, a content editor
 * on the Arabic, a manager on the price. That is what the version on every save is for.
 *
 * **This list shows every status and the website's list shows none of the drafts**, which is the
 * same row answered two ways on purpose. `ListProgrammesQuery` filters by
 * `visibleToVisitorsWhere`; these routes do not filter at all. Two queries rather than one with a
 * flag, because a flag on the query the website calls is a flag that is eventually passed wrongly.
 *
 * **`AuditInterceptor` is not applied here**, and `TP-55` is where that was decided rather than
 * assumed. Both writes record their own row inside their own transaction, with `before` and
 * `after` — which an interceptor cannot do, because it runs outside the handler and has only the
 * request body. Adding it on top would write a second, worse row for every save (`D65`).
 */
@ApiTags('programmes')
@Controller('programmes')
export class ProgrammesController {
  constructor(
    private readonly listProgrammes: AdminProgrammeListQuery,
    private readonly getProgramme: AdminProgrammeQuery,
    private readonly createProgramme: CreateProgrammeCommand,
    private readonly updateProgramme: UpdateProgrammeCommand,
    private readonly programmeTypes: ProgrammeTypesQuery,
  ) {}

  @Get()
  @RequirePermission('programmes.view')
  @ApiOperation({
    summary: 'List every programme',
    description:
      'Whatever its status, the most recently saved first — so a draft somebody started this ' +
      "morning is at the top, and the website still shows nobody. `liveOnSite` is the website's " +
      'own answer about each row rather than a reading of the status, because a `scheduled` ' +
      'programme whose moment has passed is live and a status alone cannot say so.',
  })
  @ApiOkResponse({ description: 'The catalogue.', schema: jsonSchema(programmeListResponseSchema) })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. This role does not reach the programmes section.',
  })
  async list(): Promise<ProgrammeListResponseDto> {
    return programmeListBody(await this.listProgrammes.run());
  }

  /**
   * Declared **before** `GET /:id`, so the literal path wins.
   *
   * Nest matches in declaration order, and `types` is not a uuid — below `:id` this address would
   * reach the parameter route and be refused by its own validation, which reads as "no such
   * programme" for a list that has nothing to do with one.
   */
  @Get('types')
  @RequirePermission('programmes.view')
  @ApiOperation({
    summary: 'List the kinds of programme',
    description:
      'What the editor and the wizard offer, because `programme_types` is a table and not a ' +
      'list in the browser. Writing the three codes into a form would be two copies of one list: ' +
      'a fourth kind added to the database could not be offered, and its English and Arabic ' +
      'names would have to be written again beside the ones already in the row.',
  })
  @ApiOkResponse({ description: 'Every kind.', schema: jsonSchema(programmeTypesResponseSchema) })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. This role does not reach the programmes section.',
  })
  async types(): Promise<ProgrammeTypesResponseDto> {
    return programmeTypesBody(await this.programmeTypes.run());
  }

  @Get(':id')
  @RequirePermission('programmes.view')
  @ApiOperation({
    summary: 'Read one programme, to edit it',
    description:
      'The editor loads this and sends `version` back with the save. Everything the basics ' +
      'screen holds, and nothing it does not: the itinerary, the photographs, the pricing rules ' +
      'and the departures belong to their own screens, so no two forms save the same column.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiOkResponse({ description: 'The programme.', schema: jsonSchema(programmeResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. This role does not reach the programmes section.',
  })
  async one(@Param('id', new ZodValidationPipe(programmeIdParam)) id: string): Promise<ProgrammeResponseDto> {
    return programmeBody(await this.getProgramme.run(id));
  }

  @Post()
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Start a programme',
    description:
      'Creates it **draft**, which is criterion 1: the website does not list it, does not serve ' +
      'its page and will not quote it. The status is not a parameter — publishing is its own ' +
      'decision with a checklist in front of it. Almost nothing is asked for, because a draft ' +
      "needs its English title and nothing more: that is the prototype's own rule, and a wizard " +
      'that demanded the price and the itinerary first is a wizard whose work lives in a ' +
      'spreadsheet until it is finished. The currency comes from settings, never from the ' +
      'request.',
  })
  @ApiBodyFrom(newProgrammeBodySchema)
  @ApiCreatedResponse({
    description: 'The draft exists.',
    schema: jsonSchema(createdProgrammeResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Creating a programme needs edit on the programmes section.',
    conflict: '`SLUG_TAKEN`. Another programme already uses that web address.',
  })
  async create(
    @Body(new ZodValidationPipe(newProgrammeBodySchema)) body: NewProgrammeBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<CreatedProgrammeResponseDto> {
    return this.createProgramme.run(body, { id: actorId, ip: req.ip ?? null });
  }

  @Patch(':id')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Save a programme',
    description:
      'The whole of the basics, with the `version` the form was loaded at. If somebody else has ' +
      'saved since, this answers `VERSION_CONFLICT` carrying both versions and **writes ' +
      'nothing** — criterion 2. It is refused rather than made to wait: the form was filled in ' +
      'against a programme that no longer exists in that shape, so letting it wait and then win ' +
      "is exactly how one person's afternoon disappears. Every save is in the audit log with " +
      'what the row held before and after it (criterion 3).',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(saveProgrammeBodySchema)
  @ApiOkResponse({ description: 'Saved.', schema: jsonSchema(savedProgrammeResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Saving needs edit on the programmes section.',
    conflict:
      '`VERSION_CONFLICT` when somebody saved first — the body carries `sentVersion` and ' +
      '`currentVersion`. `SLUG_TAKEN` when the new web address belongs to another programme. ' +
      '`PROGRAMME_STATE_INVALID` on an archived programme, which has to be restored first.',
  })
  async save(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(saveProgrammeBodySchema)) body: SaveProgrammeBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<SavedProgrammeResponseDto> {
    const { version, ...edits } = body;

    return this.updateProgramme.run(id, version, edits, { id: actorId, ip: req.ip ?? null });
  }
}

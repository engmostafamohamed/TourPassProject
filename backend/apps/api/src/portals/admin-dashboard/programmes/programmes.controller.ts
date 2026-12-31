import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req } from '@nestjs/common';
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it (`src/app.module.spec.ts`).
import {} from '../../../modules/pricing/index.js';
import {
  AdminProgrammeListQuery,
  AdminProgrammeQuery,
  CreateProgrammeCommand,
  ProgrammeTypesQuery,
  SaveItineraryCommand,
  SavePoliciesCommand,
  SetProgrammePhotosCommand,
  UpdateProgrammeCommand,
} from '../../../modules/catalog/index.js';
import { MAX_UPLOAD_BYTES, UploadImageCommand } from '../../../modules/media/index.js';
import { RequirePermission, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  readRequestBytes,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import {} from './dto/pricing.dto.js';
import {
  savedItineraryResponseSchema,
  saveItineraryBodySchema,
  type SavedItineraryResponseDto,
  type SaveItineraryBodyDto,
} from './dto/itinerary.dto.js';
import {
  savedPhotosResponseSchema,
  setProgrammePhotosBodySchema,
  uploadAltQuerySchema,
  uploadedPhotoResponseSchema,
  UPLOAD_LIMITS,
  type SavedPhotosResponseDto,
  type SetProgrammePhotosBodyDto,
  type UploadAltQueryDto,
  type UploadedPhotoResponseDto,
} from './dto/photos.dto.js';
import {
  savedPoliciesResponseSchema,
  savePoliciesBodySchema,
  type SavedPoliciesResponseDto,
  type SavePoliciesBodyDto,
} from './dto/policies.dto.js';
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
    private readonly saveItinerary: SaveItineraryCommand,
    private readonly savePolicies: SavePoliciesCommand,
    private readonly setPhotos: SetProgrammePhotosCommand,
    private readonly uploadImage: UploadImageCommand,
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
  @Put(':id/itinerary')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Save the day-by-day plan',
    description:
      'The whole plan, in order, every time — `UC-S03` criterion 1. **A day has no number**: its ' +
      'position in the list is its day number and the server renumbers from 1, so reordering is ' +
      'sending the same days differently and removing one is sending the list without it. A card ' +
      'with nothing written in it is dropped rather than refused, because a planner who adds a ' +
      'row and then changes their mind should not have to find a delete button. The day count is ' +
      "**not** held to the programme's own `days`: the prototype does not hold it either, and a " +
      'five-day trip is often written three days at a time.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(saveItineraryBodySchema)
  @ApiOkResponse({ description: 'Saved.', schema: jsonSchema(savedItineraryResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Saving needs edit on the programmes section.',
    conflict:
      '`VERSION_CONFLICT` when somebody saved first — the body carries `sentVersion` and ' +
      '`currentVersion`, and nothing is written. `PROGRAMME_STATE_INVALID` on an archived ' +
      'programme.',
  })
  async itinerary(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(saveItineraryBodySchema)) body: SaveItineraryBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<SavedItineraryResponseDto> {
    return this.saveItinerary.run(id, body.version, body.days, { id: actorId, ip: req.ip ?? null });
  }

  @Put(':id/policies')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Save what the programme promises',
    description:
      'The cancellation terms, where it meets and ends, what to bring, the questions and the ' +
      'rest — `UC-S03` criterion 3, and the screen `booking-terms.ts` has been waiting for. ' +
      '**The free window and the refund steps are alternatives, not layers** (`D59`): a window of ' +
      'any length answers every step, so a programme that sells on steps sets `freeH` to 0. Two ' +
      'steps at the same number of days are refused, because the refund would then depend on ' +
      'which was typed first. A pickup for a city the programme does not visit is refused too.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(savePoliciesBodySchema)
  @ApiOkResponse({ description: 'Saved.', schema: jsonSchema(savedPoliciesResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Saving needs edit on the programmes section.',
    conflict: '`VERSION_CONFLICT` when somebody saved first. `PROGRAMME_STATE_INVALID` on an archived one.',
  })
  async policies(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(savePoliciesBodySchema)) body: SavePoliciesBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<SavedPoliciesResponseDto> {
    return this.savePolicies.run(id, body.version, body.policy, { id: actorId, ip: req.ip ?? null });
  }

  /**
   * The file is the whole body, and the programme row is **not** touched.
   *
   * Uploading fills the form; saving writes the row. That is `D65`'s "a whole form, not a patch"
   * applied to this tab: an upload that appended to the gallery by itself would bump the version
   * under the three other tabs the editor has open, and a person who then saved the basics would
   * be refused for something they did not do. So this answers an id and an address, and the
   * gallery is written by `PUT :id/photos` with the version in it.
   *
   * The id in the path names the folder the object goes in and nothing else, so a programme's
   * files are grouped. It is deliberately not checked against a row: an upload against an id that
   * does not exist is a few kilobytes nobody can reach — `cleanup-orphans.job.ts` is planned for
   * exactly that — while listing it on a programme would be refused by the save anyway.
   */
  @Post(':id/photos')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Upload a photograph',
    description:
      'The bytes are the whole body, with the format in `Content-Type` — JPEG, PNG or WebP. ' +
      '**The declared type is a hint and the magic bytes are the truth**, so a `.jpg` that is ' +
      'really a PDF is refused whatever it says it is. The file is re-encoded to at most ' +
      `${String(UPLOAD_LIMITS.maxEdge)} pixels on its longest edge and **never enlarged**, and ` +
      'every piece of metadata is dropped — a phone photograph carries where it was taken, and a ' +
      'public catalogue is no place for it (Law 151 of 2020). It is in the bucket when this ' +
      'answers and on no programme until a save lists it.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiQueriesFrom(uploadAltQuerySchema)
  @ApiConsumes('image/jpeg', 'image/png', 'image/webp')
  @ApiBody({
    required: true,
    description: `The image itself, at most ${String(UPLOAD_LIMITS.maxMegabytes)} MB.`,
    schema: { type: 'string', format: 'binary' },
  })
  @ApiCreatedResponse({ description: 'Stored.', schema: jsonSchema(uploadedPhotoResponseSchema) })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Uploading needs edit on the programmes section.',
    conflict:
      '`STORAGE_UNAVAILABLE` when no bucket is configured. A write cannot report `skipped` the ' +
      'way a read does: a save that stored nothing and said it succeeded is a published ' +
      'programme with a missing picture and nobody with a reason to look.',
  })
  async upload(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Query(new ZodValidationPipe(uploadAltQuerySchema)) alt: UploadAltQueryDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<UploadedPhotoResponseDto> {
    const bytes = await readRequestBytes(req, MAX_UPLOAD_BYTES);
    const stored = await this.uploadImage.run({
      bytes,
      folder: `catalog/programmes/${id}`,
      alt: { en: alt.altEn, ar: alt.altAr },
      uploadedBy: actorId,
    });

    return {
      mediaId: stored.id,
      url: stored.url,
      alt: stored.alt,
      width: stored.width,
      height: stored.height,
      bytes: stored.bytes,
    };
  }

  @Put(':id/photos')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Set the photographs and their order',
    description:
      'Every photograph on the programme, in the order it is shown, every time — `UC-S03` ' +
      'criterion 2. **The position is the order**, so reordering is sending the same ids ' +
      'differently and removing one is sending the list without it. Removing it here does not ' +
      'delete the file: a city tile or a place card may point at the same photograph, and a save ' +
      'on one programme has no business deleting another screen’s picture.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(setProgrammePhotosBodySchema)
  @ApiOkResponse({ description: 'Saved.', schema: jsonSchema(savedPhotosResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Saving needs edit on the programmes section.',
    conflict: '`VERSION_CONFLICT` when somebody saved first. `PROGRAMME_STATE_INVALID` on an archived one.',
  })
  async photos(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(setProgrammePhotosBodySchema)) body: SetProgrammePhotosBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<SavedPhotosResponseDto> {
    return this.setPhotos.run(id, body.version, body.photos, { id: actorId, ip: req.ip ?? null });
  }
}

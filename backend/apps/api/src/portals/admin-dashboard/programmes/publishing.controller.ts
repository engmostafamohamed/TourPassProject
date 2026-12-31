import { Body, Controller, HttpCode, Param, Post, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';

// A value import, not `import type`: `emitDecoratorMetadata` writes the class into the
// constructor's metadata and Nest resolves the dependency from it (`src/app.module.spec.ts`).
import { PublishProgrammeCommand } from '../../../modules/catalog/index.js';
import { RequirePermission, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import {
  type PublishedProgrammeResponseDto,
  publishedProgrammeResponseSchema,
  type PublishProgrammeBodyDto,
  publishProgrammeBodySchema,
} from './dto/publish-programme.dto.js';

const programmeIdParam = z.uuid().describe('The programme to publish, as `GET /programmes` lists them.');

/**
 * Putting a programme on the website — `UC-S06`, the editor's publish panel (`TP-59`).
 *
 * Its own controller, which the plan has always had, and for the reason `PricingController` gives
 * one tab over: *what a programme says* and *whether the world can see it* are different
 * surfaces, decided by different people. `programmes.edit` is the planner and the content editor;
 * **publishing is `programmes.publish`, which is the owner and the manager alone** — read out of
 * the prototype's own role grid, where `programmes: 3` is those two, and out of `UC-S06` being
 * written *"As a manager"* where `UC-S02` is *"As a planner, content editor or manager"*.
 *
 * `UC-S07`'s read of the checklist and `UC-S08`'s revisions join it here as they are built; the
 * controller is named for the subject rather than for this one route.
 */
@ApiTags('programmes')
@Controller('programmes')
export class PublishingController {
  constructor(private readonly publishProgramme: PublishProgrammeCommand) {}

  /**
   * Publish now, or schedule it — one route, because they are one decision.
   *
   * A `POST` and not a `PUT`: publishing is an event with a record behind it (a revision and an
   * audit row), not a field being set to a value. Sending the same body twice therefore does
   * something — it writes a second revision — which is exactly what re-publishing an edited page
   * means, and is why the version in the body is what stops an accidental double press.
   */
  @Post(':id/publish')
  // 200, not Nest's 201 for a POST. The answer describes the **programme's** new state rather
  // than a thing that was made, there is no address to hand back, and `POST :id/pricing/preview`
  // already reads the same way one tab over. A revision row is written, but it is the record of
  // the change rather than the subject of the request.
  @HttpCode(200)
  @RequirePermission('programmes.publish')
  @ApiOperation({
    summary: 'Publish a programme, now or at a time',
    description:
      'Checks the ready-to-publish list, saves a full revision and puts the programme on the ' +
      'website — `UC-S06`. **An incomplete programme is refused with the whole list**, each item ' +
      'carrying the editor tab that fixes it, under `details.checklist` of a ' +
      '`PROGRAMME_NOT_READY`. The list is read inside the saving transaction rather than from the ' +
      "screen's own answer, so a photograph somebody deleted a minute ago still counts. With " +
      '`when` set the programme becomes `scheduled` and `UC-J04` publishes it at that time; the ' +
      '**revision is written now either way**, because `ProgrammeRevision.staffId` is not ' +
      'nullable and the person who decided is the manager who pressed the button, not the job ' +
      'that carried it out.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(publishProgrammeBodySchema)
  @ApiOkResponse({
    description: 'Published, or scheduled.',
    schema: jsonSchema(publishedProgrammeResponseSchema),
  })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Publishing needs full on the programmes section — the owner or a manager.',
    conflict:
      '`PROGRAMME_NOT_READY` with the missing items in `details.checklist`. `VERSION_CONFLICT` ' +
      'when somebody saved while the form was open, carrying both versions and writing nothing. ' +
      '`PROGRAMME_STATE_INVALID` for a move the status cannot make, such as publishing an ' +
      'archived programme before it is a draft again.',
  })
  async publish(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(publishProgrammeBodySchema)) body: PublishProgrammeBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<PublishedProgrammeResponseDto> {
    const published = await this.publishProgramme.run(
      id,
      body.version,
      // The instant travels as a string and the domain counts in `Date`s. Translated here rather
      // than in the command, because the wire format is the portal's business.
      { when: body.when === null ? null : new Date(body.when), reason: body.reason },
      { id: actorId, ip: req.ip ?? null },
    );

    return { ...published, publishAt: published.publishAt?.toISOString() ?? null };
  }
}

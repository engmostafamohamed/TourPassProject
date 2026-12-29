import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Req } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it (`src/app.module.spec.ts`).
import {
  AddDepartureCommand,
  AdminDeparturesQuery,
  DepartureWaitlistQuery,
  RemoveWaitlistEntryCommand,
  SaveScheduleCommand,
  SetDepartureCommand,
} from '../../../modules/availability/index.js';
import { RequirePermission, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import {
  addDepartureBodySchema,
  addedDepartureResponseSchema,
  departuresResponseSchema,
  departureWaitlistResponseSchema,
  saveDepartureBodySchema,
  savedDepartureResponseSchema,
  type AddDepartureBodyDto,
  type AddedDepartureResponseDto,
  type DeparturesResponseDto,
  type DepartureWaitlistResponseDto,
  type SaveDepartureBodyDto,
  type SavedDepartureResponseDto,
} from './dto/departures.dto.js';
import {
  savedScheduleResponseSchema,
  saveScheduleBodySchema,
  type SavedScheduleResponseDto,
  type SaveScheduleBodyDto,
} from './dto/schedule.dto.js';

const programmeIdParam = z.uuid().describe('The programme whose dates these are.');
const departureIdParam = z.uuid().describe('The departure, as `GET /programmes/:id/departures` lists them.');
const entryIdParam = z.uuid().describe('The waitlist entry, as `GET /departures/:id/waitlist` lists them.');

/**
 * Departures, seats and the waitlist — `UC-S04`, the editor's fifth tab.
 *
 * ## It has no controller prefix, because it serves two resources
 *
 * A schedule belongs to a programme and a departure is its own thing with its own version and its
 * own waitlist, so the addresses are `programmes/:id/...` and `departures/:id/...`. Nesting the
 * second under the first would make a departure's id meaningless without its programme's, and a
 * planner changing one row would be sending two ids where the row has one.
 *
 * ## `programmes.edit`, because there is no departures section
 *
 * `D37`'s catalogue has sixteen sections and `departures` is not one of them, so
 * `departures.edit` and `waitlist.manage` — which `structure.txt` plans in
 * `availability/permissions.ts` — cannot be declared at all: `sectionOf` refuses a code that does
 * not start with a section, at import, which is `TP-461` finding out the same thing about
 * `audit.view`. Managing a programme's dates **is** editing the programme, and this is the same
 * reading `D66` made for `media.upload`.
 *
 * ## `AuditInterceptor` is not applied here either
 *
 * Every write records its own row inside its own transaction, with `before` and `after` — which
 * an interceptor cannot do, because it runs outside the handler and has only the request body
 * (`D65`). "The seats were not quietly reduced below what is sold" is a claim only
 * before-and-after supports.
 */
@ApiTags('departures')
@Controller()
export class DeparturesController {
  constructor(
    private readonly departures: AdminDeparturesQuery,
    private readonly waitlist: DepartureWaitlistQuery,
    private readonly saveSchedule: SaveScheduleCommand,
    private readonly setDeparture: SetDepartureCommand,
    private readonly addDeparture: AddDepartureCommand,
    private readonly removeEntry: RemoveWaitlistEntryCommand,
  ) {}

  @Get('programmes/:id/departures')
  @RequirePermission('programmes.view')
  @ApiOperation({
    summary: 'Read the schedule and every departure',
    description:
      'Today onwards, soonest first, **whatever its status** — the one person who must see a ' +
      'closed date is the one who closed it. Past departures are left out: a programme that has ' +
      'run for a year has hundreds and none of them can be edited to any purpose. The schedule ' +
      'the dates come from and the guides a row may offer come in the same answer, so the tab is ' +
      'one request.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiOkResponse({ description: 'The dates.', schema: jsonSchema(departuresResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. This role does not reach the programmes section.',
  })
  async list(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
  ): Promise<DeparturesResponseDto> {
    return this.departures.run(id);
  }

  @Put('programmes/:id/schedule')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Save when the programme departs',
    description:
      'The whole schedule, with the blackout dates, and the programme `version` the editor was ' +
      'loaded at — criterion 1. **It generates the dates straight away** and answers how many it ' +
      'created, because the nightly job would otherwise leave a planner looking at an empty ' +
      'list with no way to tell that from a save that failed. Generation only ever adds: a date ' +
      'that already exists may carry seats, a guide or a price, so a narrowed schedule leaves it ' +
      'standing and it simply stops being offered.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(saveScheduleBodySchema)
  @ApiOkResponse({ description: 'Saved.', schema: jsonSchema(savedScheduleResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Saving needs edit on the programmes section.',
    conflict:
      '`VERSION_CONFLICT` when somebody saved first — the body carries `sentVersion` and ' +
      '`currentVersion`, and nothing is written. `PROGRAMME_STATE_INVALID` on an archived one.',
  })
  async schedule(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(saveScheduleBodySchema)) body: SaveScheduleBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<SavedScheduleResponseDto> {
    return this.saveSchedule.run(id, body.version, body.schedule, { id: actorId, ip: req.ip ?? null });
  }

  @Post('programmes/:id/departures')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Add one date by hand',
    description:
      'What `dates` mode is for, and what every mode needs for the one-off: a charter, a date ' +
      'outside the season, a trip somebody asked for. The seats come from the schedule, so a ' +
      'date added here matches the generated ones and a planner is not asked a number the ' +
      'screen already knows. A date in the past is refused, and so is one the programme already ' +
      'has — by the unique index, which is the check rather than a query in front of it.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(addDepartureBodySchema)
  @ApiCreatedResponse({ description: 'It exists.', schema: jsonSchema(addedDepartureResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Adding a date needs edit on the programmes section.',
    conflict: '`PROGRAMME_STATE_INVALID` on an archived programme, which has to be restored first.',
  })
  async add(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(addDepartureBodySchema)) body: AddDepartureBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<AddedDepartureResponseDto> {
    return this.addDeparture.run(id, body.startDate, { id: actorId, ip: req.ip ?? null });
  }

  @Patch('departures/:id')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Save one departure',
    description:
      'Its seats, its price, its status and its guide, as a whole form — criterion 2. ' +
      '**Seats below the number already sold are refused** (criterion 3), and the count they are ' +
      'compared against is read inside the saving transaction rather than taken from the form: ' +
      'a booking taken while the screen was open would otherwise slip under the check, and the ' +
      'failure is a guide at an airport counting more heads than the coach has seats. Closing a ' +
      'departure that has bookings is allowed — those travellers still travel; `closed` stops it ' +
      'being sold.',
  })
  @ApiParamFrom('id', departureIdParam)
  @ApiBodyFrom(saveDepartureBodySchema)
  @ApiOkResponse({ description: 'Saved.', schema: jsonSchema(savedDepartureResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No departure with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Saving needs edit on the programmes section.',
    conflict:
      '`VERSION_CONFLICT` when somebody saved this departure first — the body carries ' +
      '`sentVersion` and `currentVersion`, and nothing is written.',
  })
  async save(
    @Param('id', new ZodValidationPipe(departureIdParam)) id: string,
    @Body(new ZodValidationPipe(saveDepartureBodySchema)) body: SaveDepartureBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<SavedDepartureResponseDto> {
    const { version, ...edits } = body;

    return this.setDeparture.run(id, version, edits, { id: actorId, ip: req.ip ?? null });
  }

  @Get('departures/:id/waitlist')
  @RequirePermission('programmes.view')
  @ApiOperation({
    summary: "Read a departure's waitlist",
    description:
      'In the order it was joined — criterion 4, and the order the offer job works down, which ' +
      'skips a party too large for the seats left rather than stopping at it. Entries that were ' +
      'removed or whose offer lapsed are in the list, because one of them is the row a re-join ' +
      'revives. It carries the address and the number, which no public read does: ringing the ' +
      'next party is the point of being able to see the list at all.',
  })
  @ApiParamFrom('id', departureIdParam)
  @ApiOkResponse({ description: 'The queue.', schema: jsonSchema(departureWaitlistResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No departure with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. This role does not reach the programmes section.',
  })
  async entries(
    @Param('id', new ZodValidationPipe(departureIdParam)) id: string,
  ): Promise<DepartureWaitlistResponseDto> {
    return this.waitlist.run(id);
  }

  @Delete('departures/:id/waitlist/:entryId')
  @RequirePermission('programmes.edit')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Take somebody off the waitlist',
    description:
      'It marks the entry **removed** rather than deleting it: there is one row per address per ' +
      'departure, ever, and a re-join revives that row — so deleting it would let the same ' +
      'person be added twice and lose the fact that they had been taken off. An entry holding ' +
      'an offer may be removed, and that is the urgent case: an offer holds seats, so this is ' +
      'what gives them back when somebody stops answering. A `booked` entry is refused — those ' +
      'seats are a booking now, and cancelling one is `UC-B13` with a refund attached, so that one ' +
      'answers `VALIDATION_FAILED` naming `entryId` with the reason `entry_booked`.',
  })
  @ApiParamFrom('id', departureIdParam)
  @ApiParamFrom('entryId', entryIdParam)
  @ApiNoContentResponse({ description: 'They are off the list.' })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No waitlist entry with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Removing an entry needs edit on the programmes section.',
  })
  async remove(
    @Param('entryId', new ZodValidationPipe(entryIdParam)) entryId: string,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<void> {
    await this.removeEntry.run(entryId, { id: actorId, ip: req.ip ?? null });
  }
}

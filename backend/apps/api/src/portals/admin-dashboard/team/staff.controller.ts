import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Req } from '@nestjs/common';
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
  DisableStaffCommand,
  INVITE_DAYS,
  InviteStaffCommand,
  ListStaffQuery,
  UpdateStaffCommand,
} from '../../../modules/iam/index.js';
import { RequirePermission, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import {
  type InvitedResponseDto,
  inviteStaffBodySchema,
  type InviteStaffBodyDto,
  invitedResponseSchema,
} from './dto/invite.body.dto.js';
import { staffListBody, staffListResponseSchema } from './dto/staff-list.response.dto.js';
import {
  type DisabledResponseDto,
  disabledResponseSchema,
  updateStaffBodySchema,
  type UpdateStaffBodyDto,
} from './dto/update-staff.body.dto.js';

/** The id in the path, described once for the three routes that take one. */
const staffIdParam = z.uuid().describe('The staff member this is about, as `GET /staff` lists them.');

/**
 * The team: who is on it, asking somebody to join, changing what they are, and taking them off.
 *
 * Every route here asks for a permission, so a role that does not reach `team` cannot see that
 * these endpoints exist — the refusal is the same 403 whether the actor is a colleague with a
 * narrower role or a customer's cookie that found its way here.
 *
 * **Accepting an invitation is not on this controller**, and could not be: the person doing it
 * has no account to sign in with yet. It sits beside the sign-in routes, outside the guard, the
 * way `/auth/password-reset` does in the client dashboard.
 */
@ApiTags('staff')
@Controller('staff')
export class StaffController {
  constructor(
    private readonly listStaff: ListStaffQuery,
    private readonly inviteStaff: InviteStaffCommand,
    private readonly updateStaff: UpdateStaffCommand,
    private readonly disableStaff: DisableStaffCommand,
  ) {}

  @Get()
  @RequirePermission('team.view')
  @ApiOperation({
    summary: 'List the team',
    description:
      'Everybody who has an account, oldest first, with the role they hold and what that role ' +
      'reaches. Somebody who has left is **still listed**, as `disabled`: a list that hid them ' +
      'would make "who had access last March" unanswerable, which is half of what an audit is ' +
      'for. No password hash and no authenticator secret is sent — the query never reads them.',
  })
  @ApiOkResponse({ description: 'The team.', schema: jsonSchema(staffListResponseSchema) })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. This role does not reach the team section.',
  })
  async list() {
    return staffListBody(await this.listStaff.run());
  }

  @Post('invite')
  @RequirePermission('team.invite')
  @ApiOperation({
    summary: 'Invite somebody to the team',
    description:
      'Creates the account **invited** — it exists, it holds the role, and nothing can sign in ' +
      'as it — and emails a link that is good for ' +
      String(INVITE_DAYS) +
      ' days. No password is set here and none is generated: the prototype derives a temporary ' +
      'one from the name and the phone number, which is a password anybody who can read the ' +
      'staff list can guess. The person sets their own, with an authenticator, when they accept.',
  })
  @ApiBodyFrom(inviteStaffBodySchema)
  @ApiCreatedResponse({
    description: 'The account exists and the email is queued.',
    schema: jsonSchema(invitedResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Inviting needs edit on the team section.',
    conflict: '`EMAIL_TAKEN`. Somebody with that address is already on the team.',
  })
  async invite(
    @Body(new ZodValidationPipe(inviteStaffBodySchema)) body: InviteStaffBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<InvitedResponseDto> {
    const invited = await this.inviteStaff.run(body, { id: actorId, ip: req.ip ?? null });

    return {
      staffId: invited.staffId,
      email: invited.email,
      expiresAt: invited.expiresAt.toISOString(),
    };
  }

  @Patch(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission('team.edit')
  @ApiOperation({
    summary: "Change somebody's name or role, or clear a lock",
    description:
      'Only the fields sent are changed. **Unlocking is not re-enabling**: it clears the five ' +
      'wrong passwords that locked an account, and it refuses an account that was disabled, ' +
      'because somebody who left should not be let back in by a click meant to help a forgetful ' +
      'colleague. Three refusals protect the back office from being locked out of itself: ' +
      'nobody may change their own role, only an owner may touch an owner, and the last active ' +
      'owner cannot be made anything else.',
  })
  @ApiParamFrom('id', staffIdParam)
  @ApiBodyFrom(updateStaffBodySchema)
  @ApiNoContentResponse({ description: 'Changed.' })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No staff member with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden:
      '`FORBIDDEN`. Either the role does not reach the team section, or the change is one this ' +
      'person may not make: their own role, an owner, or the last owner.',
    conflict: '`VALIDATION_FAILED` on a disabled account that somebody tried to unlock.',
  })
  async update(
    @Param('id', new ZodValidationPipe(staffIdParam)) id: string,
    @Body(new ZodValidationPipe(updateStaffBodySchema)) body: UpdateStaffBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<void> {
    await this.updateStaff.run(id, body, { id: actorId, ip: req.ip ?? null });
  }

  @Post(':id/disable')
  @RequirePermission('team.disable')
  @ApiOperation({
    summary: 'Take somebody off the team',
    description:
      'Marks the account `disabled` **and ends every session it holds, in the same transaction** ' +
      '— which is the whole of criterion 3. A status change that left the cookies alive would ' +
      'leave a departed colleague inside the back office until their session expired on its own, ' +
      'and `sessionsEnded` is the number that says it did not. The row stays, so the audit log ' +
      'and every booking they touched still name a real person.',
  })
  @ApiParamFrom('id', staffIdParam)
  @ApiOkResponse({
    description: 'Disabled, and signed out everywhere.',
    schema: jsonSchema(disabledResponseSchema),
  })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No staff member with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Nobody may disable themselves, an owner, or the last active owner.',
    conflict: '`VALIDATION_FAILED`. That account is already disabled.',
  })
  async disable(
    @Param('id', new ZodValidationPipe(staffIdParam)) id: string,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<DisabledResponseDto> {
    return this.disableStaff.run(id, { id: actorId, ip: req.ip ?? null });
  }
}

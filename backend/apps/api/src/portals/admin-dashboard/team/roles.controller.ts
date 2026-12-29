import { Body, Controller, Get, HttpCode, HttpStatus, Param, Put, Req } from '@nestjs/common';
import { SECTIONS } from '@tourpass/shared';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it (`src/app.module.spec.ts`).
import { grantableLevels, ListRolesQuery, SetRolePermissionsCommand } from '../../../modules/iam/index.js';
import { RequirePermission, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { roleListBody, roleListResponseSchema } from './dto/role-list.response.dto.js';
import { roleLevelsBodySchema, type RoleLevelsBodyDto } from './dto/update-staff.body.dto.js';

const roleIdParam = z.uuid().describe('The role this is about, as `GET /roles` lists them.');

/**
 * The roles and what each one reaches (`UC-S20` criterion 1).
 *
 * The grid is **rebuilt from the grants every time it is read** (`D37`) rather than stored
 * beside them, so the editor and the permission guard cannot come to disagree: what the screen
 * shows is a reduction of the same rows the guard compares against.
 */
@ApiTags('staff')
@Controller('roles')
export class RolesController {
  constructor(
    private readonly listRoles: ListRolesQuery,
    private readonly setPermissions: SetRolePermissionsCommand,
  ) {}

  @Get()
  @RequirePermission('team.view')
  @ApiOperation({
    summary: 'List the roles and what they reach',
    description:
      'Every role with its grid, how many people hold it, and whether it is built in. ' +
      '`sections` says what each of the sixteen parts of the admin **can** be granted, which is ' +
      'read from the permission catalogue rather than assumed to be 1–3 everywhere: a level ' +
      'that no action needs means nothing, and offering it would let somebody store a grid that ' +
      'reads back as something else. Most sections are empty today and fill in as each module ' +
      'lands.',
  })
  @ApiOkResponse({
    description: 'The roles, and the levels each section can be granted.',
    schema: jsonSchema(roleListResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. This role does not reach the team section.',
  })
  async list() {
    return roleListBody(
      await this.listRoles.run(),
      SECTIONS.map((section) => ({ section, levels: [...grantableLevels(section)] })),
    );
  }

  @Put(':id/permissions')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission('team.roles.edit')
  @ApiOperation({
    summary: "Replace a role's permissions",
    description:
      'The body is the **whole** grid: a section left out, or sent as `0`, is hidden. A merge ' +
      'would make "take this away" impossible to say. Three refusals: a built-in role cannot be ' +
      'edited at all, a level no action in that section needs cannot be granted, and **nobody ' +
      'may grant a level above their own** — which is the rule that stops the editor being a way ' +
      'to promote yourself, and it is the prototype\u2019s own `aclWithin`. Every change is in the ' +
      'audit log with the grid before and after it.',
  })
  @ApiParamFrom('id', roleIdParam)
  @ApiBodyFrom(roleLevelsBodySchema)
  @ApiNoContentResponse({ description: 'Replaced.' })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No role with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden:
      '`FORBIDDEN`. A built-in role, a level this section cannot be granted, or a level above ' +
      "the editor's own. `details.fields` names the section.",
  })
  async replacePermissions(
    @Param('id', new ZodValidationPipe(roleIdParam)) id: string,
    @Body(new ZodValidationPipe(roleLevelsBodySchema)) body: RoleLevelsBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<void> {
    await this.setPermissions.run(id, body.levels, { id: actorId, ip: req.ip ?? null });
  }
}

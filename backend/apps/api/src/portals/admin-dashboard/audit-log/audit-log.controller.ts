import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it (`src/app.module.spec.ts`).
import { AuditLogQuery, decodeCursor } from '../../../modules/audit/index.js';
import { RequirePermission } from '../../../platform/auth/index.js';
import {
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { auditLogQuerySchema, type AuditLogQueryDto } from './dto/audit-log.query.dto.js';
import { auditLogBody, auditLogResponseSchema } from './dto/audit-log.response.dto.js';

/**
 * The activity log (`UC-S23`).
 *
 * **One route, and it only reads.** `audit_log` is append-only — the table has `created_at` and
 * no `updated_at`, which says so in the schema — so there is no edit and no delete here, and
 * there is deliberately no `settings.audit.clear` permission for one to hang off: a log somebody
 * can tidy is worth less than no log at all.
 *
 * `settings.audit` at **full** is the narrowest permission in the product, which the seed grants
 * to the owner alone. The log names who did what, when and from which address, which is more
 * than the settings it sits beside disclose, and reading it means reading every change anybody
 * has ever made.
 *
 * **There is no export.** `Role.canExport` exists in the schema for that question and nothing
 * reads it yet; offering a download gated on `settings.audit` would answer it by accident, in
 * the one place where the answer is a file of everybody's activity.
 */
@ApiTags('audit-log')
@Controller('audit-log')
export class AuditLogController {
  constructor(private readonly auditLog: AuditLogQuery) {}

  @Get()
  @RequirePermission('settings.audit')
  @ApiOperation({
    summary: 'Read the activity log',
    description:
      'Newest first, filtered by who, what, which thing and when, and paged by a cursor. ' +
      'Every filter is an indexed column: there is none over `before` or `after`, because those ' +
      'are `jsonb` holding whole rows and searching them would be a sequential scan of the ' +
      'largest table in the database dressed as a feature.',
  })
  @ApiQueriesFrom(auditLogQuerySchema)
  @ApiOkResponse({
    description: 'One page of the log, newest first.',
    schema: jsonSchema(auditLogResponseSchema),
  })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Only a role granted `settings.audit` may read the log.',
  })
  async list(@Query(new ZodValidationPipe(auditLogQuerySchema)) query: AuditLogQueryDto) {
    // Written out rather than spread. `...query` plus three overrides type-checked as
    // `string | Date` and would have handed the query a string for `from` — the compiler caught
    // it, which is the argument for naming each field: a spread hides what it is passing on.
    return auditLogBody(
      await this.auditLog.run({
        actorType: query.actorType,
        actorId: query.actorId,
        action: query.action,
        entity: query.entity,
        entityId: query.entityId,
        // The pipe has checked these are real instants; the query compares `Date` against a
        // column, because a comparison against a column is not a comparison against a string.
        from: query.from === undefined ? undefined : new Date(query.from),
        to: query.to === undefined ? undefined : new Date(query.to),
        limit: query.limit,
        // Decoded here rather than in the schema: a cursor is the audit module's own shape, and
        // the refusal it throws is already `D51`'s one shape naming `cursor`.
        cursor: query.cursor === undefined ? undefined : decodeCursor(query.cursor),
      }),
    );
  }
}

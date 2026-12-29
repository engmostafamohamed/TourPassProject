import { Module } from '@nestjs/common';

import { RecordAuditCommand } from './application/commands/record-audit.command.js';
import { AuditLogQuery } from './application/queries/audit-log.query.js';
import { AuditInterceptor } from './infrastructure/audit.interceptor.js';

/**
 * Audit: the `audit_log` table — who changed what, when, and from which address.
 *
 * **It imports nothing**, which is what makes it safe for anything to import. Every module that
 * records something would otherwise have to be imported here, and the first one of those that
 * also wanted to read the log would be a cycle. The log takes what it is given and knows nothing
 * about the thing being logged.
 *
 * `AuditInterceptor` is **provided and not applied**, and still is after `TP-75`. Applying it
 * globally would record the website's and the client dashboard's writes as well, which is a
 * different thing from *"every admin write"* and a privacy problem besides. The admin portal's
 * writes each record their own row **inside the transaction that does the work**, which is the
 * only way to get a row that cannot disagree with the thing it describes, so there is nothing
 * for a net outside the handler to catch yet. `TP-55` is the first screen that saves something
 * big enough to want one.
 */
@Module({
  providers: [RecordAuditCommand, AuditLogQuery, AuditInterceptor],
  exports: [RecordAuditCommand, AuditLogQuery, AuditInterceptor],
})
export class AuditModule {}

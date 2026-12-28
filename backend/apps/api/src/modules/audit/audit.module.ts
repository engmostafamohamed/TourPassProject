import { Module } from '@nestjs/common';

import { RecordAuditCommand } from './application/commands/record-audit.command.js';
import { AuditInterceptor } from './infrastructure/audit.interceptor.js';

/**
 * Audit: the `audit_log` table — who changed what, when, and from which address.
 *
 * **It imports nothing**, which is what makes it safe for anything to import. Every module that
 * records something would otherwise have to be imported here, and the first one of those that
 * also wanted to read the log would be a cycle. The log takes what it is given and knows nothing
 * about the thing being logged.
 *
 * `AuditInterceptor` is **provided and not applied**. Applying it globally would record the
 * website's and the client dashboard's writes as well, which is a different thing from *"every
 * admin write"* and a privacy problem besides; the admin portal's own module applies it
 * (`TP-54`). Nothing applies it today, because that portal does not exist yet.
 *
 * `UC-S23`'s read side — the filters and the entity history — is `TP-75`, and it adds its
 * queries here. This task is the writer, which three stories were waiting on.
 */
@Module({
  providers: [RecordAuditCommand, AuditInterceptor],
  exports: [RecordAuditCommand, AuditInterceptor],
})
export class AuditModule {}

import { Module } from '@nestjs/common';

import { MailModule } from '../../platform/mail/index.js';
import { DispatchOutboxCommand } from './application/commands/dispatch-outbox.command.js';
import { NotifyCommand } from './application/commands/notify.command.js';
import { RecordBounceCommand } from './application/commands/record-bounce.command.js';
import { DispatchOutboxJob } from './jobs/dispatch-outbox.job.js';

/**
 * Notifications: the `outbox_messages` table, and every email the product sends.
 *
 * It imports nothing of the domain. A confirmation is about a booking, but booking does not ask
 * this module anything and this module does not read a booking's rows — the caller resolves the
 * facts and writes them into the payload, which is what makes a message renderable a day later
 * without re-reading rows that have since moved on.
 *
 * `MailModule` is the one import, because the transport is platform and not a rule.
 *
 * `DispatchOutboxJob` is a provider here and runs only in the worker, the split `JobRunner`
 * describes: the API holds the same decorated method and subscribes to nothing.
 */
@Module({
  imports: [MailModule],
  providers: [NotifyCommand, DispatchOutboxCommand, DispatchOutboxJob, RecordBounceCommand],
  exports: [NotifyCommand, RecordBounceCommand],
})
export class NotificationsModule {}

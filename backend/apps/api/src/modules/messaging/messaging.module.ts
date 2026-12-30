import { Module } from '@nestjs/common';

import { CatalogModule } from '../catalog/index.js';
import { NotificationsModule } from '../notifications/index.js';
import { SettingsModule } from '../settings/index.js';
import { SubmitEnquiryCommand } from './application/commands/submit-enquiry.command.js';

/**
 * Messaging: what a person said to us.
 *
 * It owns `enquiries` and nothing else at launch. The planned threads, replies, assignment and
 * inbox belong to `UC-G05`, which `docs/diagrams/USE-CASES.md` marks Post-MVP — so the module
 * exists with one table rather than with a thread/message pair nothing can read (`D71`).
 *
 * It imports three and is imported by the website portal alone. `catalog` so an enquiry can name
 * the trip it is about, `settings` for the address the form delivers to, and `notifications` to
 * write the team's copy in the same transaction as the row. None of the three imports it, so
 * there is no way round for a cycle to come.
 */
@Module({
  imports: [CatalogModule, NotificationsModule, SettingsModule],
  providers: [SubmitEnquiryCommand],
  exports: [SubmitEnquiryCommand],
})
export class MessagingModule {}

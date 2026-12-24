/** Everything outside this module may use, and nothing else. */
export { NotificationsModule } from './notifications.module.js';
export { NotifyCommand, type Notification, type NotifyInput } from './application/commands/notify.command.js';
export {
  RecordBounceCommand,
  type BounceOutcome,
  type DeliveryEvent,
} from './application/commands/record-bounce.command.js';
export { languageFor, type Recipient } from './domain/recipient.js';
export {
  OUTBOX_STATUSES,
  OUTBOX_SUBJECT_KINDS,
  OUTBOX_TEMPLATES,
  type OutboxStatus,
  type OutboxSubjectKind,
  type OutboxTemplateKey,
} from './domain/template-key.js';

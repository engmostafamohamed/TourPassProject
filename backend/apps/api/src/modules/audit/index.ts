/** Everything outside this module may use, and nothing else. */
export { AuditModule } from './audit.module.js';
export { RecordAuditCommand } from './application/commands/record-audit.command.js';
export {
  AUDIT_MAX_PAGE_SIZE,
  AUDIT_PAGE_SIZE,
  AuditLogQuery,
  type AuditFilter,
  type AuditLogPage,
  type AuditLogRow,
} from './application/queries/audit-log.query.js';
export { decodeCursor, encodeCursor, type AuditCursor } from './domain/audit-cursor.js';
export {
  AUDIT_ACTION,
  AUDIT_ACTOR_TYPES,
  AUDIT_ENTITY,
  assertAuditEntry,
  type AuditActor,
  type AuditActorType,
  type AuditEntry,
} from './domain/audit-entry.js';
export { REDACTED, REDACTED_KEY_PARTS, isSecretKey, redact } from './domain/redaction.js';
// Applied by the admin portal, which is the only portal whose writes belong in the log.
export {
  AUDIT_SKIPPED_SEGMENTS,
  AuditInterceptor,
  routeOf,
  shouldAudit,
} from './infrastructure/audit.interceptor.js';

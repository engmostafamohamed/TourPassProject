export { DatabaseModule } from './database.module.js';
export { isUniqueViolation, uniqueIndexOf, violatedIndexMentions } from './prisma-errors.js';
export { PrismaService } from './prisma.service.js';
export type { PrismaTransaction } from './transaction.js';
export { versionConflict, type VersionedRow } from './version-conflict.js';

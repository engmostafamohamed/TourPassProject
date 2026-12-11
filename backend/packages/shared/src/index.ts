/**
 * Code shared by the backend modules: no NestJS, no database, no business rules.
 *
 * What lands here and when (docs/structure/structure.txt):
 *   money/   integers in the smallest unit + currency + rounding   TP-88, TP-90
 *   time/    clock, fixed clock for tests, Cairo display, date-only  TP-91 (UTC everywhere, D12)
 *   errors/  DomainError and the stable error codes                 TP-91  ← here
 *   events/  the shape of every cross-module event                  TP-92
 *   crypto/  field encryption and HMAC                              TP-93, TP-95
 *   i18n/    locales and { en, ar } text                            TP-88
 */

/** Semantic version of the backend workspace, surfaced by the API. */
export const BACKEND_VERSION = '0.0.0';

export { MODULE_OF, PERMISSION_CATALOG, requirePermission } from './access/catalog.js';
export {
  allows,
  isSection,
  LEVEL_NAMES,
  LEVELS,
  levelName,
  SECTIONS,
  sectionOf,
  toPermissions,
  type Level,
  type LevelName,
  type Permission,
  type PermissionDeclaration,
  type Section,
} from './access/levels.js';
export { DomainError, isDomainError } from './errors/domain-error.js';
export { ERROR_CODES, statusFor, type ErrorCode } from './errors/error-codes.js';
export {
  CONTRACT_PORTALS,
  isPortal,
  PORTALS,
  portalOfPath,
  type ContractPortal,
  type Portal,
} from './portals.js';

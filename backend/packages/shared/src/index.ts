/**
 * Code shared by the backend modules: no NestJS, no database, no business rules.
 *
 * What lands here and when (docs/structure/structure.txt):
 *   money/   integers in the smallest unit + currency + rounding   TP-88, TP-90
 *   time/    the Cairo calendar day                                   TP-36  ← here (D12)
 *   errors/  DomainError and the stable error codes                 TP-91  ← here
 *   events/  the shape of every cross-module event                  TP-92  ← here
 *   crypto/  field encryption and HMAC                              TP-93, TP-95
 *   i18n/    locales and { en, ar } text                            TP-103 ← here (D50)
 */

/**
 * The deployed version, reported by `/health` and by `GET /api/v1`.
 *
 * Written by release-please when it cuts a release, which is why the annotation is there:
 * `x-release-please-version` is how it finds the line. Editing this by hand puts the number
 * the API reports out of step with the tag it was built from (TP-87).
 */
export const BACKEND_VERSION = '1.4.0'; // x-release-please-version

export { MODULE_OF, PERMISSION_CATALOG, requirePermission } from './access/catalog.js';
export { cairoDay, cairoDaysBetween, cairoDayStart, CAIRO_TIME_ZONE } from './time/cairo-time.js';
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
export {
  DOMAIN_EVENT_NAMES,
  eventQueue,
  type BookingCancelReason,
  type DomainEventName,
  type DomainEventPayloads,
} from './events/domain-event.js';
export { DomainError, isDomainError } from './errors/domain-error.js';
export { formatCount, formatDay, formatCairoMoment, formatMoney } from './i18n/format.js';
export {
  DEFAULT_LANGUAGE,
  directionOf,
  isLanguage,
  LANGUAGES,
  translatedOf,
  type Language,
  type Translated,
} from './i18n/language.js';
export { ERROR_CODES, statusFor, type ErrorCode } from './errors/error-codes.js';
export { fieldProblem, fieldProblems, type FieldProblem } from './errors/field-problem.js';
export {
  CONTRACT_PORTALS,
  isPortal,
  PORTALS,
  portalOfPath,
  type ContractPortal,
  type Portal,
} from './portals.js';

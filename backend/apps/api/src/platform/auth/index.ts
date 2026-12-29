export {
  ANONYMOUS,
  type Actor,
  type ActorKind,
  type AgentActor,
  type AnonymousActor,
  type CustomerActor,
  type StaffActor,
} from './current-actor.js';
export { AuthModule } from './auth.module.js';
export { CustomerId, StaffId } from './current-actor.decorator.js';
export { audienceForPath } from './portal-audience.js';
export { RequireActor, RequireActorGuard } from './require-actor.guard.js';
// One reduction of a role's grants into the grid, read by the guard and by the admin's menu.
export { levelsOf, type GrantedLevel, type RoleGrant } from './role-levels.js';
export { RequirePermission, RequirePermissionGuard } from './require-permission.guard.js';
export {
  clearSessionCookie,
  cookieName,
  hashSessionToken,
  newSessionToken,
  readSessionToken,
  type SessionAudience,
  sessionExpiry,
  setSessionCookie,
} from './session-cookie.js';
export { SessionMiddleware } from './session.middleware.js';
export { SessionService, type SessionSummary } from './session.service.js';

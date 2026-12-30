import { createBrowserRouter } from 'react-router';

import { SESSION_ROUTE_ID, sessionGuard } from '@/platform/routing/require-session';
import { HOME_PATH, SIGN_IN_PATH } from '@/platform/routing/return-to';

import { AdminShell, SETTINGS_PATH } from './core/layout';
import { AUDIT_PATH, AuditLogPage, loadAudit } from './features/audit-log';
import { SettingsPage } from './features/settings';
import { StaffSignInPage, TwoFactorPage, VERIFY_PATH, currentStaffSession } from './features/auth';
import { AdminNotFoundPage } from './features/not-found';
import { OverviewPage } from './features/overview';
import {
  NEW_PROGRAMME_PATH,
  NewProgrammePage,
  PROGRAMME_PATH,
  ProgrammePage,
  PROGRAMMES_PATH,
  ProgrammesPage,
  loadProgramme,
  loadProgrammes,
} from './features/programmes';
import {
  AcceptInvitePage,
  INVITE_PATH,
  ROLES_PATH,
  RolesPage,
  TEAM_PATH,
  TeamPage,
  loadInvite,
  loadRoles,
  loadTeam,
} from './features/team';

/**
 * Every route of the back office (`UC-S01`).
 *
 * **Three public routes now, and each is public for its own reason.** `/sign-in/verify` — it has to be, because a route
 * that is inside the guard cannot be reached by somebody who is half signed in, which is exactly
 * what a person between the password and the code is. The page refuses to render anything
 * without a challenge in the router's state, so being public costs nothing: there is no form to
 * fill in and no information to read. `/invite/:token` is public because the account it finishes
 * has no password yet — there is nobody to sign in as — and the token is what stands in for a
 * session (`TP-72`).
 *
 * **The catch-all is inside the guard.** This portal is private end to end, so an unknown address
 * is only ever answered to somebody signed in — whether a section exists here is not something to
 * tell an anonymous visitor, and the admin's paths are a map of the whole back office. It also
 * means the remembered destination works for every address, with no route list to keep in step —
 * `TP-55` added three and the catch-all needed no change.
 *
 * **`AdminShell` is this guard's `Component`, where the client portal's has none.** The
 * difference is the menu: every signed-in page of the back office wears the same frame, and
 * hanging it on the guard means it is drawn from the session the guard has already loaded —
 * no second request, and no chance of the menu disagreeing with what the server said a moment ago.
 */
/**
 * Built on demand, never at import time.
 *
 * `createBrowserRouter` ends with `.initialize()`, so the initial location's loaders run the
 * moment it is called — and a module that calls it at the top level runs them while `main.tsx`
 * is still on its import list, before `configureApi` has said where the API is. The guard then
 * asked the dashboard's own origin for `/auth/me`, the dev server answered its `index.html`, and
 * the page died on `Unexpected token '<'`. A factory puts the order in `main.tsx`, where it can
 * be read, instead of in the order of two import statements, where an editor that sorts imports
 * can silently change it.
 */
export function createAdminRouter() {
  return createBrowserRouter([
    { path: SIGN_IN_PATH, Component: StaffSignInPage },
    { path: VERIFY_PATH, Component: TwoFactorPage },
    { path: INVITE_PATH, Component: AcceptInvitePage, loader: loadInvite },
    {
      path: HOME_PATH,
      id: SESSION_ROUTE_ID,
      loader: sessionGuard(currentStaffSession),
      Component: AdminShell,
      children: [
        { index: true, Component: OverviewPage },
        // `/team/roles` before `/team`, so the more specific address wins.
        { path: ROLES_PATH.slice(1), Component: RolesPage, loader: loadRoles },
        { path: TEAM_PATH.slice(1), Component: TeamPage, loader: loadTeam },
        // `/programmes/new` before `/programmes/:id`, so the literal wins and the wizard is not
        // read as an id — then both before `/programmes`, which is the list.
        { path: NEW_PROGRAMME_PATH.slice(1), Component: NewProgrammePage, loader: loadProgrammes },
        { path: PROGRAMME_PATH.slice(1), Component: ProgrammePage, loader: loadProgramme },
        { path: PROGRAMMES_PATH.slice(1), Component: ProgrammesPage, loader: loadProgrammes },
        // `/settings/audit-log` before `/settings`, for the same reason as the two above it.
        { path: AUDIT_PATH.slice(1), Component: AuditLogPage, loader: loadAudit },
        { path: SETTINGS_PATH.slice(1), Component: SettingsPage },
        { path: '*', Component: AdminNotFoundPage },
      ],
    },
  ]);
}

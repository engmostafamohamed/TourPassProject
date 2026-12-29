import {
  inviteControllerAccept,
  inviteControllerOpen,
  rolesControllerList,
  rolesControllerReplacePermissions,
  staffControllerDisable,
  staffControllerInvite,
  staffControllerList,
  staffControllerUpdate,
} from '@tourpass/api-client/admin';
import type {
  AcceptInvite,
  InviteStaff,
  OpenInvite,
  Role,
  RoleList,
  SectionLevels,
  StaffList,
  StaffMember,
  UpdateStaff,
} from '@tourpass/api-client/admin/models';
import { InviteControllerAcceptBody, StaffControllerInviteBody } from '@tourpass/api-client/admin/zod';
import { ApiError } from '@tourpass/api-client';

/**
 * What the team screens ask of the API (`UC-S20`).
 *
 * Every call and every schema is generated from the contract; the only thing this file adds is a
 * name a reader of the screen recognises. Nothing here decides anything — the levels a section
 * can be granted, who may be disabled and what a role reaches are all the server's answers.
 */

export type { OpenInvite, Role, SectionLevels, StaffMember };

export const listStaff = async (): Promise<StaffList> => staffControllerList();

export const listRoles = async (): Promise<RoleList> => rolesControllerList();

/** Everything the staff page draws, read before it renders. */
export interface TeamData {
  staff: StaffMember[];
  roles: Role[];
  sections: SectionLevels[];
}

/**
 * The team and the roles, as a **loader**.
 *
 * The same shape as `requireSession` and `loadTrip`, and for the same reasons: the page never
 * renders before it knows, there is no spinner and no flash of an empty table, and what it was
 * given is a value a test reads rather than a tree it renders. Fetching in an effect would also
 * mean setting state inside one, which starts a second render before the first has finished —
 * React's own advice, and this repository's own router already has the better answer.
 *
 * Both calls together, because every row needs both: a person's role is a choice among the roles
 * that exist, and a role's name is data in two languages rather than a key in the catalogue.
 */
export async function loadTeam(): Promise<TeamData> {
  const [team, catalogue] = await Promise.all([listStaff(), listRoles()]);

  return { staff: team.staff, roles: catalogue.roles, sections: catalogue.sections };
}

/** The roles alone, for the grid editor. */
export async function loadRoles(): Promise<TeamData> {
  const catalogue = await listRoles();

  return { staff: [], roles: catalogue.roles, sections: catalogue.sections };
}

/** The invitation behind a token, or `null` for any token that does not open one. */
export async function loadInvite({ params }: { params: { token?: string } }): Promise<OpenInvite | null> {
  try {
    return await openInvite(params.token ?? '');
  } catch (error) {
    // Unknown, expired and already used are one answer by design, and so is a token the schema
    // refuses: all four are *this link no longer opens an invitation* to the person reading it.
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) return null;
    throw error;
  }
}

/** Asking somebody to join. The body is validated against the contract's own schema. */
export type InviteValues = InviteStaff;
export const inviteSchema = StaffControllerInviteBody;
export const inviteStaff = async (values: InviteValues): Promise<void> => {
  await staffControllerInvite(values);
};

/** A name, a role, or clearing a lock. Only what is sent is changed. */
export const updateStaff = async (id: string, values: UpdateStaff): Promise<void> => {
  await staffControllerUpdate(id, values);
};

/** Taking somebody off the team. The number that comes back is how many sessions ended. */
export const disableStaff = async (id: string): Promise<number> => {
  const { sessionsEnded } = await staffControllerDisable(id);

  return sessionsEnded;
};

/** The whole grid, because a section left out is hidden and that has to be sayable. */
export const replacePermissions = async (roleId: string, levels: Record<string, number>): Promise<void> => {
  await rolesControllerReplacePermissions(roleId, { levels });
};

/** What the acceptance page is given before anybody types. Public: there is no session yet. */
export const openInvite = async (token: string): Promise<OpenInvite> => inviteControllerOpen(token);

export type AcceptInviteValues = AcceptInvite;
export const acceptInviteSchema = InviteControllerAcceptBody;

export const acceptInvite = async (token: string, values: AcceptInviteValues): Promise<void> => {
  await inviteControllerAccept(token, values);
};

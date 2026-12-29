import type { PrismaTransaction } from '../../../../platform/database/index.js';
import { OWNER_ROLE_CODE } from '../../domain/role-grid.js';
import { countsAsActiveOwner } from '../../domain/team.js';

/**
 * How many owners could still get in, counted **inside the transaction that is about to change
 * one** (`TP-72`).
 *
 * It takes the transaction rather than a client of its own, and that is the whole reason it is a
 * function and not a query class: two requests each moving a different one of the last two owners
 * off the role would both pass a count taken beforehand, and the back office would end with
 * nobody who can administer it. There is no way back from that state — no role editor, no
 * settings, and nobody who can let anybody in.
 *
 * A **locked** owner counts: unlocking them is one click, so they are still a way in. A disabled
 * one is not, and neither is somebody who was invited and never accepted.
 */
export async function countActiveOwners(tx: PrismaTransaction): Promise<number> {
  const owners = await tx.staff.findMany({
    where: { role: { code: OWNER_ROLE_CODE } },
    select: { id: true, status: true, role: { select: { code: true } } },
  });

  return owners.filter((owner) =>
    countsAsActiveOwner({ id: owner.id, roleCode: owner.role.code, status: owner.status }),
  ).length;
}

import type { RoleType } from "@prisma/client";
import prisma from "../../../config/prisma.js";
import { httpError } from "../../httpError.js";
import { getDataAccess, type DataAccess } from "./dataAccess.js";

const RANK: Record<RoleType, number> = {
  STANDARD: 1,
  MANAGER: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

/** The user performing a role or user management action. */
export type Actor = {
  access: DataAccess;
  rank: number;
  permissionIds: Set<number>;
};

export const getActor = async (userId: number): Promise<Actor> => {
  const [access, userRoles] = await Promise.all([
    getDataAccess(userId),
    prisma.userRole.findMany({
      where: { userId, role: { status: "ACTIVE" } },
      select: {
        role: {
          select: {
            roleType: true,
            rolePermissions: { select: { permissionId: true } },
          },
        },
      },
    }),
  ]);

  return {
    access,
    rank: Math.max(0, ...userRoles.map(({ role }) => RANK[role.roleType])),
    permissionIds: new Set(
      userRoles.flatMap(({ role }) =>
        role.rolePermissions.map((item) => item.permissionId),
      ),
    ),
  };
};

/** Nobody can hand out, or manage, a level above their own. */
export const assertRankAllowed = (actor: Actor, roleType: RoleType): void => {
  if (!actor.access.isGlobal && RANK[roleType] > actor.rank) {
    throw httpError(403, `You cannot manage a ${roleType} role`);
  }
};

/** Nobody can grant a permission they do not hold themselves. */
export const assertPermissionsAllowed = (
  actor: Actor,
  permissionIds: number[],
): void => {
  if (actor.access.isGlobal) return;
  if (permissionIds.some((id) => !actor.permissionIds.has(id))) {
    throw httpError(403, "You cannot grant permissions you do not have");
  }
};

type Assignment = {
  organizationGroupId: number | null;
  organizationUnitId: number | null;
  role: { roleType: RoleType };
};

/** A user may only be changed by someone who covers all of their access. */
export const assertCanManageUser = (
  actor: Actor,
  assignments: Assignment[],
): void => {
  const { access } = actor;
  if (access.isGlobal) return;

  for (const { organizationGroupId, organizationUnitId, role } of assignments) {
    const covered =
      (organizationGroupId !== null &&
        access.groupIds.includes(organizationGroupId)) ||
      (organizationUnitId !== null &&
        access.unitIds.includes(organizationUnitId));
    if (!covered) throw httpError(403, "You cannot manage this user");
    assertRankAllowed(actor, role.roleType);
  }
};

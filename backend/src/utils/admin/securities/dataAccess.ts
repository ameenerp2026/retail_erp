import type { Prisma } from "@prisma/client";
import prisma from "../../../config/prisma.js";
import { httpError } from "../../httpError.js";
import { getUserScopes } from "./scope.helper.js";
import { hasGlobalScope } from "./scope.utils.js";

/**
 * What a user may see, derived from their active role assignments.
 * Services turn this into a Prisma `where` so that every list and lookup is
 * limited to the user's own organization.
 */
export type DataAccess = {
  isGlobal: boolean;
  /** Groups the user can access in full */
  groupIds: number[];
  /** Units the user can access when they only have unit-level access */
  unitIds: number[];
  /** Every group the user belongs to, at group or unit level */
  memberGroupIds: number[];
};

export const getDataAccess = async (userId: number): Promise<DataAccess> => {
  const scopes = await getUserScopes(userId);
  const groupIds = new Set<number>();
  const unitIds = new Set<number>();
  const memberGroupIds = new Set<number>();

  for (const { organizationGroupId, organizationUnitId } of scopes) {
    if (organizationGroupId === null) continue;
    memberGroupIds.add(organizationGroupId);
    if (organizationUnitId === null) groupIds.add(organizationGroupId);
    else unitIds.add(organizationUnitId);
  }

  return {
    isGlobal: scopes.some(hasGlobalScope),
    groupIds: [...groupIds],
    unitIds: [...unitIds],
    memberGroupIds: [...memberGroupIds],
  };
};

export const canAccessGroup = (access: DataAccess, groupId: number): boolean =>
  access.isGlobal || access.groupIds.includes(groupId);

export const unitWhere = (
  access: DataAccess,
): Prisma.OrganizationUnitWhereInput =>
  access.isGlobal
    ? {}
    : {
        OR: [
          { organizationGroupId: { in: access.groupIds } },
          { id: { in: access.unitIds } },
        ],
      };

export const userWhere = (access: DataAccess): Prisma.UserWhereInput =>
  access.isGlobal
    ? {}
    : {
        OR: [
          { organizationGroupId: { in: access.groupIds } },
          { organizationUnitId: { in: access.unitIds } },
          { userRoles: { some: { organizationUnitId: { in: access.unitIds } } } },
        ],
      };

/** Accounting years carry no organization, so they follow their creator's. */
export const accountingYearWhere = (
  access: DataAccess,
): Prisma.AccountingYearWhereInput =>
  access.isGlobal
    ? {}
    : { createdBy: { organizationGroupId: { in: access.memberGroupIds } } };

/**
 * A ledger belongs to its organization unit. A ledger without a unit follows
 * the organization of the user who created it. Deleted ledgers are left out.
 */
export const ledgerWhere = async (
  access: DataAccess,
): Promise<Prisma.LedgerWhereInput> => {
  if (access.isGlobal) return { deletedAt: null };

  const members = await prisma.user.findMany({
    where: { organizationGroupId: { in: access.memberGroupIds } },
    select: { id: true },
  });

  return {
    deletedAt: null,
    OR: [
      { organizationUnit: { is: unitWhere(access) } },
      {
        organizationUnitId: null,
        createdBy: { in: members.map((member) => member.id) },
      },
    ],
  };
};

export const assertGroupAccess = (access: DataAccess, groupId: number): void => {
  if (!canAccessGroup(access, groupId)) {
    throw httpError(403, "You do not have access to this organization group");
  }
};

export const assertUnitAccess = async (
  access: DataAccess,
  unitId: number,
): Promise<void> => {
  const unit = await prisma.organizationUnit.findFirst({
    where: { AND: [{ id: unitId }, unitWhere(access)] },
    select: { id: true },
  });
  if (!unit) {
    throw httpError(403, "You do not have access to this organization unit");
  }
};

export const findAccessibleGstin = (access: DataAccess, id: number) =>
  prisma.gSTIN.findFirst({
    where: { id, organizationUnit: { is: unitWhere(access) } },
  });

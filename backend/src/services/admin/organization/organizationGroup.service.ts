import prisma from "../../../config/prisma.js";
import type { OrganizationGroupInput } from "../../../validations/admin/organizationGroup.validation.js";
import { getDataAccess } from "../../../utils/admin/securities/dataAccess.js";

export const createOrganizationGroup = async (data: OrganizationGroupInput) =>
  prisma.organizationGroup.create({ data });

export const getOrganizationGroup = async (userId: number) => {
  const access = await getDataAccess(userId);

  return prisma.organizationGroup.findMany({
    where: access.isGlobal ? {} : { id: { in: access.memberGroupIds } },
  });
};

export const getOrganizationGroupById = async (id: number) => {
  return prisma.organizationGroup.findUnique({
    where: {
      id,
    },
  });
};

export const updateOrganizationGroup = async (id: number, data: OrganizationGroupInput) =>
  prisma.$transaction(async (tx) => {
    const saved = await tx.organizationGroup.findUniqueOrThrow({
      where: { id },
      select: { address: true },
    });
    // The POS keeps the address in separate lines, which a new address replaces
    const splitAddress =
      saved.address === data.address
        ? {}
        : { addressLine1: null, addressLine2: null, city: null };
    return tx.organizationGroup.update({ where: { id }, data: { ...data, ...splitAddress } });
  });

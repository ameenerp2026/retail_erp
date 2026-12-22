import prisma from "../../../config/prisma.js";
import { getDataAccess } from "../../../utils/admin/securities/dataAccess.js";

export const createOrganizationGroup = async (data: any) => {
  return prisma.organizationGroup.create({
    data: {
      shortName: data.shortName,
      financialYear: data.financialYear,
      currency: data.currency,

      companyName: data.companyName,
      cinNumber: data.cinNumber,
      panNumber: data.panNumber,
      email: data.email,
      phoneNumber: data.phoneNumber,
      website: data.website,
      address: data.address,

      state: data.state,
      country: data.country,
      pinCode: data.pinCode,
    },
  });
};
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

export const updateOrganizationGroup = async (
  id: number,
  data: any
) => {
  return prisma.organizationGroup.update({
    where: {
      id,
    },
    data: {
      shortName: data.shortName,
      logoUrl: data.logoUrl,
      financialYear: data.financialYear,
      currency: data.currency,

      companyName: data.companyName,
      cinNumber: data.cinNumber,
      panNumber: data.panNumber,
      email: data.email,
      phoneNumber: data.phoneNumber,
      website: data.website,
      address: data.address,

      state: data.state,
      country: data.country,
      pinCode: data.pinCode,
      status: data.status,
    },
  });
};
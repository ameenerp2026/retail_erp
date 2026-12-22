import prisma from '../../../config/prisma.js'
import { httpError } from '../../../utils/httpError.js'
import { assertUnitAccess, getDataAccess, unitWhere } from '../../../utils/admin/securities/dataAccess.js'

export const createGST=async(data:any)=>{
     // Only the id is taken from the request, never a nested Prisma write
     const organizationUnitId = Number(data.organizationUnit?.connect?.id)
     if (!Number.isInteger(organizationUnitId)) {
       throw httpError(400, 'Organization unit is required')
     }
     await assertUnitAccess(await getDataAccess(Number(data.createdById)), organizationUnitId)

     return prisma.gSTIN.create({
data: {
      gstin: data.gstin,
      state: data.state,
  organizationUnit: { connect: { id: organizationUnitId } },
      registrationType: data.registrationType,
      createdBy: {
        connect: {
          id: Number(data.createdById),
        },
      },
    },

    })
}



export const getGSTDetails = async (userId: number) => {
  return prisma.gSTIN.findMany({
    where: { organizationUnit: { is: unitWhere(await getDataAccess(userId)) } },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      organizationUnit: {
        select: {
          organizationUnit: true,
        },
      },

      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
};

import prisma from '../../../config/prisma.js';
import { Prisma } from '@prisma/client';
import { httpError } from '../../../utils/httpError.js';
import {
  assertUnitAccess,
  findAccessibleGstin,
  getDataAccess,
  unitWhere,
} from '../../../utils/admin/securities/dataAccess.js';
import type {
  CreateBusinessLocationInput,
  UpdateBusinessLocationInput,
} from '../../../types/businessLocation.types.js';

// Both the parent unit and the linked GSTIN must be within the user's access
async function assertLinksAllowed(
  data: { parentOrganizationUnitId: number; linkedGSTINId: number },
  userId: number,
) {
  const access = await getDataAccess(userId);
  await assertUnitAccess(access, Number(data.parentOrganizationUnitId));
  if (!(await findAccessibleGstin(access, Number(data.linkedGSTINId)))) {
    throw httpError(403, 'You do not have access to this GSTIN');
  }
}

export async function createBusinessLocation(data: CreateBusinessLocationInput, userId: number) {
    await assertLinksAllowed(data, userId);

    const businessLocation = await prisma.businessLocation.create({
        data: {
            locationName: data.locationName,    
        
      parentOrganizationUnit: {
        connect: {
          id: data.parentOrganizationUnitId,
        },
      },
        locationType: data.locationType,
        businessCategory: data.businessCategory,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        landmark: data.landmark,
        city: data.city,  
        state: data.state,
        country: data.country,
        pinCode: data.pinCode,
        contactPerson: data.contactPerson,  
        phoneNumber: data.phoneNumber,
        email: data.email,
        emergencyContact: data.emergencyContact, 
       linkedGSTIN: {
        connect: {
          id: data.linkedGSTINId,
        },
      },
        registrationType: data.registrationType,
        defaultBillingLocation: data.defaultBillingLocation,    
    defaultStockLocation: data.defaultStockLocation,
    allowSales: data.allowSales,
    allowPurchase: data.allowPurchase,      

    allowInventory: data.allowInventory,
    allowDispatch: data.allowDispatch,
    allowPOS: data.allowPOS,
        },
 include: {
      parentOrganizationUnit: {
        select: {
          id: true,
          organizationUnit: true,
        },
      },
      linkedGSTIN: {
        select: {
          id: true,
          gstin: true,
        },
      },
    },

    }); 

  }

  export const getBusinessLocationData = async (userId: number) => {
  return prisma.businessLocation.findMany({
    where: { parentOrganizationUnit: { is: unitWhere(await getDataAccess(userId)) } },
    orderBy: { updatedAt: "desc" },
  });
};
export const getBusinessLocationById = async (id: number) => {
  return prisma.businessLocation.findUnique({
    where: {
      id,
    },
  });
};


export const deleteBusinessLoaction = async (id: number) => {
  try {
    return await prisma.businessLocation.delete({
      where: { id },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      const notFoundError: any = new Error('Business location not found')
      notFoundError.statusCode = 404
      throw notFoundError
    }
    throw error
  }
}


export const updateBusinessLocation = async(
    id:number, 
    data:any,
    userId:number
)=>{
    await assertLinksAllowed(data, userId);
    return prisma.businessLocation.update({
        data: {
            locationName: data.locationName,    
        
      parentOrganizationUnit: {
        connect: {
          id: data.parentOrganizationUnitId,
        },
      },
        locationType: data.locationType,
        businessCategory: data.businessCategory,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        landmark: data.landmark,
        city: data.city,  
        state: data.state,
        country: data.country,
        pinCode: data.pinCode,
        contactPerson: data.contactPerson,  
        phoneNumber: data.phoneNumber,
        email: data.email,
        emergencyContact: data.emergencyContact, 
       linkedGSTIN: {
        connect: {
          id: data.linkedGSTINId,
        },
      },
        registrationType: data.registrationType,
        defaultBillingLocation: data.defaultBillingLocation,    
    defaultStockLocation: data.defaultStockLocation,
    allowSales: data.allowSales,
    allowPurchase: data.allowPurchase,      

    allowInventory: data.allowInventory,
    allowDispatch: data.allowDispatch,
    allowPOS: data.allowPOS,
        },
 include: {
      parentOrganizationUnit: {
        select: {
          id: true,
          organizationUnit: true,
        },
      },
      linkedGSTIN: {
        select: {
          id: true,
          gstin: true,
        },
      },
    },
        where:{
            id,
        }
       
    })
}


            


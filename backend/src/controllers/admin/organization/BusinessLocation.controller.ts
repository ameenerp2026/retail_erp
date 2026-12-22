import { Request, Response } from "express";
import {createBusinessLocation,getBusinessLocationData,getBusinessLocationById,deleteBusinessLoaction,updateBusinessLocation} from '../../../services/admin/organization/BusinessLocation.service.js'
import { createAuditLog } from "../../../services/admin/userLogs.service.js";
import { AuthRequest } from "../../../middleware/auth.middleware.js";
import { sendError, toAppError, parseInput } from "../../../utils/apiError.js";
import { businessLocationSchema } from "../../../validations/admin/businessLocation.validation.js";

const logOrgUnitAction = async (
  req: AuthRequest,
  action: string,
  description: string,
  level: "SUCCESS" | "ERROR" | "WARNING" | "INFO" = "SUCCESS"
): Promise<void> => {

  
  try {
    await createAuditLog({
      level,
      action,
      module: "Business Location",
      userId: req.user?.id ?? null,
      userName: req.user?.email ?? null,
      description,
      ipAddress: req.ip,
    });
  } catch (error) {
    console.error("Failed to create business location", error);
     
  }
};

const IN_USE = {
  P2003: { status: 409, message: "This business location is still in use and cannot be deleted" },
};

export const createBusinessLocationController = async (
  req: Request,
  res: Response
) => {
  try {
    const data = parseInput(businessLocationSchema, req.body);

    const location = await createBusinessLocation(data, req.user!.id);
      await logOrgUnitAction(
      req,
      "CREATED BUSINESS_LOCATION",
      `business_location: ${req.body.locationName }`
    );
    return res.status(201).json({
      success: true,
      message: 'Business location created successfully',
      data: location,
    });
  } catch (error) {
    if (toAppError(error).status) return sendError(res, error);
 await logOrgUnitAction(
      req,
      "FAILED_TO_CREATE_BUSINESS_LOCATION",
      `business_location: ${req.body?.locationName}`,
      "ERROR"
    );
    return sendError(res, error);
  }
}

export const getBusinessLocationController = async (
  req: Request,
  res: Response
) => {
   try {
     const location = await getBusinessLocationData(req.user!.id);

  if (!location) {
      return res.status(404).json({
        message: "Location not found",
      });
    }

    return res.status(200).json({
      message: "Business locations fetched successfully",
      data: location,
    });
  }
   catch (error) {
    return sendError(res, error);
  }
   
}

export const getBusinessLocationByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const result = await getBusinessLocationById(id);

    if (!result) {
      return res.status(404).json({
        message: "Business location not found",
      });
    }

    return res.status(200).json({
      message: "Business location fetched successfully",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
};


export const deleteBusinessLocationController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const result = await deleteBusinessLoaction(id);
  await logOrgUnitAction(
      req,
      "DELETED_BUSINESS_LOCATION",
      `business_location: ${result.locationName}`
    );
    return res.status(200).json({
      message: "Business location deleted successfully",
      data: result,
    });
  } catch (error) {
    await logOrgUnitAction(
      req,
      "FAILED_TO_DELETE_BUSINESS_LOCATION",
      `business_location id: ${req.params.id}`,
      "ERROR"
    );
    return sendError(res, error, IN_USE);
  }
}

export const updateBusinessLocationController = async (
  req: Request,
  res: Response
) => {
  try {
    
    const id = Number(req.params.id);

    const result = await updateBusinessLocation(
      id,
      parseInput(businessLocationSchema, req.body),
      req.user!.id
    );
      await logOrgUnitAction(
      req,
      "UPDATED_BUSINESS_LOCATION",
      `business_location: ${req.body.locationName }`
    );
    return res.status(200).json({
      message: "Business location updated successfully",
      data: result,
    });
  } catch (error) {
    if (toAppError(error).status) return sendError(res, error);
    await logOrgUnitAction(
      req,
      "FAILED_TO_UPDATE_BUSINESS_LOCATION",
      `business_location: ${req.body?.locationName}`,
      "ERROR"
    );
    return sendError(res, error);
  }
};

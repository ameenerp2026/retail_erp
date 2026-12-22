import { Request, Response } from "express";
import {
  createOrganizationUnit,
  getOrganizationUnit,
  getOrganizationUnitById,
  deleteOrganizationUnit,
  updateOrganizationUnit
} from "../../../services/admin/organization/OrganizationUnit.service.js";
import { AuthRequest } from "../../../middleware/auth.middleware.js";
import { createAuditLog } from "../../../services/admin/userLogs.service.js";

import { organizationUnitSchema } from "../../../validations/admin/organizationUnit.validation.js";
import { parseInput, sendError, toAppError } from "../../../utils/apiError.js";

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
      module: "Organization Unit",
      userId: req.user?.id ?? null,
      userName: req.user?.email ?? null,
      description,
      ipAddress: req.ip,
    });
  } catch (error) {
    console.error("Failed to create organization unit", error);
     
  }
};

export const createOrgUnitController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await createOrganizationUnit(parseInput(organizationUnitSchema, req.body), req.user!.id);


     await logOrgUnitAction(
      req,
      "CREATED ORG_UNIT",
      `org_unit: ${result.organizationUnit }`
    );

    return res.status(201).json({
      message: "Organization unit saved successfully",
      data: result,
    });
  } catch (error) {
    if (toAppError(error).status) return sendError(res, error);
      await logOrgUnitAction(
      req,
      "Organization Unit",
      `Failed to create organization unit: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      "ERROR"
    );

    return sendError(res, error);
  }
};


export const getOrgUnitController = async (req: Request, res: Response) => {
  try {
    const data = await getOrganizationUnit(req.user!.id);
    return res.status(200).json({ message: "Organization units fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};


export const getOrgUnitByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const result = await getOrganizationUnitById(id);

    if (!result) {
      return res.status(404).json({
        message: "Organization unit not found",
      });
    }

    return res.status(200).json({
      message: "Organization unit fetched successfully",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
};


export const updateOrgUnitController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const result = await updateOrganizationUnit(
      id,
      parseInput(organizationUnitSchema, req.body),
      req.user!.id
    );
    await logOrgUnitAction(
      req,
      "UPDATED ORG_UNIT",
      `org_unit: ${result.organizationUnit }`
    );

    return res.status(200).json({
      message: "Organization unit updated successfully",
      data: result,
    });
  } catch (error) {
    if (toAppError(error).status) return sendError(res, error);
 await logOrgUnitAction(
      req,
      "Organization Unit",
      `Failed to update organization unit: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      "ERROR"
    );

    return sendError(res, error);
  }
};


export const deleteOrgUnitController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const result = await deleteOrganizationUnit(id);

     await logOrgUnitAction(
      req,
      "DELETED ORG_UNIT",
      `org_unit: ${result.organizationUnit }`
    );


    return res.status(200).json({
      message: "Organization unit deleted successfully",
      data: result,
    });
  } catch (error) {
     await logOrgUnitAction(
      req,
      "Organization Unit",
      `Failed to delete organization unit: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
      "ERROR"
    );
    return sendError(res, error, {
      P2003: { status: 409, message: "This organization unit is still in use and cannot be deleted" },
    });
  }
};

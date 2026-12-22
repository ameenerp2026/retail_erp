import { Request, Response } from "express";
import {
  createOrganizationGroup,
  getOrganizationGroup,
  getOrganizationGroupById,
  updateOrganizationGroup
} from "../../../services/admin/organization/organizationGroup.service.js";
import { organizationGroupSchema } from "../../../validations/admin/organizationGroup.validation.js";
import { parseId, parseInput, sendError } from "../../../utils/apiError.js";

export const createOrgGroupController = async (
  req: Request,
  res: Response
) => {
  try {
    
    const result = await createOrganizationGroup(parseInput(organizationGroupSchema, req.body));

    return res.status(201).json({
      message: "Organization group saved successfully",
      data: result,
    });
  } catch (error) {

    return sendError(res, error);
  }
};
export const getOrgGroupController = async (
  req: Request,
  res: Response
) => {
   try {
     const groups = await getOrganizationGroup(req.user!.id);

  if (!groups) {
      return res.status(404).json({
        message: "Organization group not found",
      });
    }

    return res.status(200).json({
      message: "Organization group fetched successfully",
      data: groups,
    });
  }
   catch (error) {
    return sendError(res, error);
  }
   
}
export const getOrgGroupByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    
    const id = parseId(req.params.id);

    const result = await getOrganizationGroupById(id);

    if (!result) {
      return res.status(404).json({
        message: "Organization group not found",
      });
    }

    return res.status(200).json({
      message: "Organization group fetched successfully",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateOrgGroupController = async (
  req: Request,
  res: Response
) => {
  try {
    
    const id = parseId(req.params.id);

    const result = await updateOrganizationGroup(
      id,
      parseInput(organizationGroupSchema, req.body)
    );

    return res.status(200).json({
      message: "Organization group updated successfully",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

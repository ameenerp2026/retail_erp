import type { Request, Response } from "express";
import * as accountClassService from "../../../services/admin/finance/AccountClass.service.js";
import { activeAccountGroups } from "../../../services/admin/finance/AccountGroup.service.js";
import { parseId, parseInput, sendError } from "../../../utils/apiError.js";
import { accountClassSchema } from "../../../validations/admin/finance.validation.js";

const KNOWN_ERRORS = {
  P2002: {
    status: 409,
    field: "className",
    message: "This class already exists in the selected group",
  },
};

export const createAccountClassHandler = async (req: Request, res: Response) => {
  try {
    const input = parseInput(accountClassSchema, req.body);
    const data = await accountClassService.createAccountClass(input, req.user!.id);
    return res
      .status(201)
      .json({ success: true, message: "Account Class created successfully", data });
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS);
  }
};

/** Fills the group dropdown in the account class form */
export const getActiveAccountGroupsHandler = async (_req: Request, res: Response) => {
  try {
    return res.status(200).json({ data: await activeAccountGroups() });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAccountClassesHandler = async (_req: Request, res: Response) => {
  try {
    const data = await accountClassService.getAccountClasses();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAccountClassByIdHandler = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, "account class id");
    const data = await accountClassService.getAccountClassById(id);
    if (!data) return res.status(404).json({ success: false, message: "Account Class not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateAccountClassHandler = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, "account class id");
    const input = parseInput(accountClassSchema, req.body);
    const data = await accountClassService.updateAccountClass(id, input, req.user!.id);
    return res
      .status(200)
      .json({ success: true, message: "Account Class updated successfully", data });
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS);
  }
};

export const deleteAccountClassHandler = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, "account class id");
    await accountClassService.deleteAccountClass(id, req.user!.id);
    return res.status(200).json({ success: true, message: "Account Class deleted successfully" });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAccountClassesByGroupHandler = async (req: Request, res: Response) => {
  try {
    const groupId = parseId(req.params.accountGroupId, "account group id");
    const data = await accountClassService.getAccountClassesByGroup(groupId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

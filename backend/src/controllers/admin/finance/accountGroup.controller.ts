import type { Request, Response } from "express";
import * as accountGroupService from "../../../services/admin/finance/AccountGroup.service.js";
import { parseId, parseInput, sendError } from "../../../utils/apiError.js";
import { accountGroupSchema } from "../../../validations/admin/finance.validation.js";

const KNOWN_ERRORS = {
  P2002: {
    status: 409,
    field: "rootGroupName",
    message: "This account group already exists under the selected group and sub group",
  },
};

export const getGroups = async (_req: Request, res: Response) => {
  try {
    return res.status(200).json({ success: true, data: await accountGroupService.getGroups() });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getSubGroups = async (req: Request, res: Response) => {
  try {
    const data = await accountGroupService.getSubGroups(parseId(req.params.groupId, "group id"));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAccountGroups = async (_req: Request, res: Response) => {
  try {
    const data = await accountGroupService.getAccountGroups();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAccountGroupById = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, "account group id");
    const data = await accountGroupService.getAccountGroupById(id);
    if (!data) return res.status(404).json({ success: false, message: "Account Group not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createAccountGroup = async (req: Request, res: Response) => {
  try {
    const input = parseInput(accountGroupSchema, req.body);
    const data = await accountGroupService.createAccountGroup(input, req.user!.id);
    return res
      .status(201)
      .json({ success: true, message: "Account Group created successfully", data });
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS);
  }
};

export const updateAccountGroup = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, "account group id");
    const input = parseInput(accountGroupSchema, req.body);
    const data = await accountGroupService.updateAccountGroup(id, input, req.user!.id);
    return res
      .status(200)
      .json({ success: true, message: "Account Group updated successfully", data });
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS);
  }
};

export const deleteAccountGroup = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, "account group id");
    await accountGroupService.deleteAccountGroup(id, req.user!.id);
    return res.status(200).json({ success: true, message: "Account Group deleted successfully" });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getActiveAccountGroups = async (_req: Request, res: Response) => {
  try {
    const data = await accountGroupService.activeAccountGroups();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

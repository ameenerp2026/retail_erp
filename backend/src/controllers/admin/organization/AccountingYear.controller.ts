import type { Request, Response } from "express";
import {
  createAccountingYear,
  getAccountingYear,
  getAccountingYearById,
} from "../../../services/admin/organization/AccountingYear.service.js";
import { parseId, parseInput, sendError } from "../../../utils/apiError.js";
import { accountingYearSchema } from "../../../validations/admin/accountingYear.validation.js";

export const createAccountingYearController = async (req: Request, res: Response) => {
  try {
    const input = parseInput(accountingYearSchema, req.body);
    const data = await createAccountingYear(input, req.user!.id);
    return res.status(201).json({ message: "Accounting Year created successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAccountingYearController = async (req: Request, res: Response) => {
  try {
    const data = await getAccountingYear(req.user!.id);
    return res.status(200).json({ message: "Accounting years fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAccountingYearByIdController = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, "accounting year id");
    const data = await getAccountingYearById(id, req.user!.id);
    if (!data) return res.status(404).json({ message: "Accounting Year not found" });
    return res.status(200).json({ message: "Accounting Year fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

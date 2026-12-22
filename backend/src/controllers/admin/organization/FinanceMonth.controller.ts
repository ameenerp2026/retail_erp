import type { Request, Response } from "express";
import {
  getFinanceMonths,
  getFinanceMonthsByYear,
} from "../../../services/admin/organization/FinanceMonth.service.js";
import { parseId, sendError } from "../../../utils/apiError.js";

export const getFinanceMonthsController = async (req: Request, res: Response) => {
  try {
    const data = await getFinanceMonths(req.user!.id);
    return res.status(200).json({ message: "Finance months fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getFinanceMonthByIdController = async (req: Request, res: Response) => {
  try {
    const yearId = parseId(req.params.id, "accounting year id");
    const data = await getFinanceMonthsByYear(yearId, req.user!.id);
    if (data.length === 0) return res.status(404).json({ message: "Finance months not found" });
    return res.status(200).json({ message: "Finance months fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

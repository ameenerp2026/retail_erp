import type { Request, Response } from "express";
import { ewaybillService } from "../../../services/admin/utilities/EwayBill.service.js";
import { parseInput, sendError } from "../../../utils/apiError.js";
import { eWayBillSchema } from "../../../validations/admin/gstDocuments.validation.js";

const KNOWN_ERRORS = {
  P2002: {
    status: 409,
    field: "documentNumber",
    message: "A document with this number already exists for this seller",
  },
};

export const getFormOptionsHandler = async (req: Request, res: Response) => {
  try {
    const data = await ewaybillService.getFormOptions(req.user!.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createEWayBillHandler = async (req: Request, res: Response) => {
  try {
    const data = await ewaybillService.createEWayBill(parseInput(eWayBillSchema, req.body), req.user!.id);
    return res.status(201).json({ success: true, message: "E-Way Bill saved as draft", data });
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS);
  }
};

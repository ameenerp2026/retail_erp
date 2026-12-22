import type { Request, Response } from "express";
import {
  createGST,
  getGSTDetails,
} from "../../../services/admin/organization/GSTINManagement.service.js";
import { sendError } from "../../../utils/apiError.js";

export const creategstDetailsController = async (req: Request, res: Response) => {
  try {
    const data = await createGST(req.body, req.user!.id);
    return res.status(201).json({ message: "GST details saved successfully", data });
  } catch (error) {
    return sendError(res, error, {
      P2002: { status: 409, field: "gstin", message: "This GSTIN is already registered" },
    });
  }
};

export const getGSTDetailsController = async (req: Request, res: Response) => {
  try {
    const data = await getGSTDetails(req.user!.id);
    return res.status(200).json({ message: "GST details fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

import { Request, Response } from "express";
import { AuthRequest } from "../../../middleware/auth.middleware.js";
import {
  createGST,
  getGSTDetails,
} from "../../../services/admin/organization/GSTINManagement.service.js";

export const creategstDetailsController = async (
  req: AuthRequest,
  res: Response
) => {
  console.log('createGST', req.body)
  try {

    if (!req.user) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const result = await createGST({
      ...req.body,
      createdById: req.user.id,
    });

    return res.status(201).json({
      message: "GST details saved successfully",
      data: result,

    });
  } catch (error) {
    console.error(error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        message: "This GSTIN already exists.",
      });
    }

    return res.status(500).json({
      message: "Failed to save GST details",
      error: error instanceof Error ? error.message : error,
    });
  }
};
export const getGSTDetailsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const gstDetails = await getGSTDetails()

    if (!gstDetails) {
      res.status(404).json({
        message: 'GST details not found',
      })
      return
    }

    res.status(200).json({
      message: 'GST details fetched successfully',
      data: gstDetails,
    })
  } catch (error: any) {
    console.error('Get GST details error:', error)

    res.status(500).json({
      message: 'Failed to fetch GST details',
      error: error?.message,
    })
  }
}
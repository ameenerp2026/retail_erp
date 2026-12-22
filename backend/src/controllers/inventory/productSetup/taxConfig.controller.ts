import { Request, Response } from "express";
import { taxConfigService } from "../../../services/inventory/productSetup/taxConfig.services.js";
import { AuthRequest } from "../../../middleware/auth.middleware.js";
import { audit } from "../../../utils/admin/securities/audit.utils.js";
import { parseId, parseTaxConfigInput } from "../../../validations/Inventory/productSetup/taxConfig.validation.js";
import { isTaxGroup } from "../../../utils/inventory/productSetup/taxConfig.constants.js";
import { toAppError } from "../../../utils/apiError.js";

const handleError = (cause: unknown, res: Response) => {
  const error = toAppError(cause);
  if (error.code === "P2002") {
    return res.status(409).json({ message: "HSN code already exists" });
  }
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error(error);
  return res.status(500).json({ message: "Something went wrong" });
};

export const getTaxConfigs = async (req: Request, res: Response) => {
  try {
    const search =
      typeof req.query.search === "string" && req.query.search.trim()
        ? req.query.search.trim()
        : undefined;

    const status =
      req.query.status === "ACTIVE" || req.query.status === "INACTIVE"
        ? req.query.status
        : undefined;

    const taxGroup = isTaxGroup(req.query.taxGroup) ? req.query.taxGroup : undefined;

    const data = await taxConfigService.list({ search, status, taxGroup });
    return res.status(200).json({ message: "Tax configurations fetched successfully", data });
  } catch (error) {
    return handleError(error, res);
  }
};

export const createTaxConfig = async (req: Request, res: Response) => {
  try {
    const parsed = parseTaxConfigInput(req.body);
    if (!parsed.ok) return res.status(400).json({ message: parsed.error });

    const data = await taxConfigService.create(parsed.data, req.user!.id);

    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "TAX_CREATED",
      `Created tax ${data.taxId} (HSN ${data.hsnCode}, GST ${data.gstRate}%)`,
    );

    return res.status(201).json({ message: "Tax configuration created successfully", data });
  } catch (error) {
    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "TAX_CREATE_FAILED",
      error instanceof Error ? error.message : "Unknown error",
      "ERROR",
    );
    return handleError(error, res);
  }
};

export const updateTaxConfig = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid tax configuration id" });

    const parsed = parseTaxConfigInput(req.body);
    if (!parsed.ok) return res.status(400).json({ message: parsed.error });

    const data = await taxConfigService.update(id, parsed.data, req.user!.id);

    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "TAX_UPDATED",
      `Updated tax ${data.taxId} (HSN ${data.hsnCode}, GST ${data.gstRate}%)`,
    );

    return res.status(200).json({ message: "Tax configuration updated successfully", data });
  } catch (error) {
    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "TAX_UPDATE_FAILED",
      error instanceof Error ? error.message : "Unknown error",
      "ERROR",
    );
    return handleError(error, res);
  }
};

export const updateTaxConfigStatus = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid tax configuration id" });

    const { status } = req.body;
    if (status !== "ACTIVE" && status !== "INACTIVE") {
      return res.status(400).json({ message: "Status must be ACTIVE or INACTIVE" });
    }

    const data = await taxConfigService.updateStatus(id, status, req.user!.id);

    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "TAX_STATUS_UPDATED",
      `Set tax ${data.taxId} (HSN ${data.hsnCode}) to ${status}`,
    );

    return res.status(200).json({ message: "Tax status updated successfully", data });
  } catch (error) {
    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "TAX_STATUS_UPDATE_FAILED",
      error instanceof Error ? error.message : "Unknown error",
      "ERROR",
    );
    return handleError(error, res);
  }
};
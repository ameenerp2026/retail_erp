import type { Request, Response } from "express";
import { ProductAttributeService } from "../../../services/inventory/productSetup/attribute.services.js";
import { AuthRequest } from "../../../middleware/auth.middleware.js";
import { audit } from "../../../utils/admin/securities/audit.utils.js";
import type { RenameDefinitionsInput } from "../../../validations/Inventory/productSetup/attribute.validation.js";
import { toAppError } from "../../../utils/apiError.js";

const handleError = (cause: unknown, res: Response) => {
  const error = toAppError(cause);
  if (error.code === "P2002") {
    return res
      .status(409)
      .json({ message: "Attribute definition already exists" });
  }
  if (error.status)
    return res.status(error.status).json({ message: error.message });
  console.error(error);
  return res.status(500).json({ message: "Something went wrong" });
};

export const getAttributeDefinitions = async (req: Request, res: Response) => {
  try {
    const result = await ProductAttributeService.list();
    return res
      .status(200)
      .json({
        message: "Attribute definitions retrieved successfully",
        data: result,
      });
  } catch (error) {
    return handleError(error, res);
  }
};

export const createAttributeDefinition = async (
  req: Request,
  res: Response,
) => {
  try {
    const createdById = (req as AuthRequest).user?.id;
    if (!createdById) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const result = await ProductAttributeService.createDefinition(
      req.body,
      createdById,
    );
    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "ATTRIBUTE_DEFINITION_CREATED",
      `Created attribute definition ${result.name}`,
    );
    return res
      .status(201)
      .json({
        message: "Attribute definition created successfully",
        data: result,
      });
  } catch (error) {
    return handleError(error, res);
  }
};

export const createAttributeValue = async (req: Request, res: Response) => {
  try {
    const createdById = (req as AuthRequest).user?.id;
    if (!createdById) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const { id: definitionId } = res.locals.params as { id: number };

    const result = await ProductAttributeService.createValue(
      req.body,
      definitionId,
      createdById,
    );
    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "ATTRIBUTE_VALUE_CREATED",
      `Created attribute value ${result.value} for definition id ${result.attributeDefinitionId}`,
    );
    return res
      .status(201)
      .json({ message: "Attribute value created successfully", data: result });
  } catch (error) {
    return handleError(error, res);
  }
};

export const renameAttributeDefinition = async (
  req: Request,
  res: Response,
) => {
  try {
    const updatedById = (req as AuthRequest).user?.id;
    if (!updatedById) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const result = await ProductAttributeService.editDefinition(
      req.body,
      updatedById,
    );

    const items = (req.body as RenameDefinitionsInput).items;
    const changes = items.map((item) => `${item.id} → ${item.name}`).join(", ");

    await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "ATTRIBUTE_DEFINITION_RENAMED",
      `Renamed attributes: ${changes}`,
    );
    return res
      .status(200)
      .json({
        message: "Attribute definition renamed successfully",
        data: result,
      });
  } catch (error) {
    return handleError(error, res);
  }
};

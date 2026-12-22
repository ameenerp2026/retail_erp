import type { Request, Response } from "express";
import { productHierarchyService } from "../../../services/inventory/productSetup/productHierarchy.services.js";
import { AuthRequest } from "../../../middleware/auth.middleware.js";
import { audit } from "../../../utils/admin/securities/audit.utils.js";
import {httpError} from "../../../utils/httpError.js";
import { parseCreateInput, parseId, parseMoveInput, parseUpdateInput } from "../../../validations/Inventory/productSetup/productHierarchy.validation.js";
import {getUserOrganizationGroupId} from "../../../utils/admin/auth/organization.js";   
import { toAppError } from "../../../utils/apiError.js";

const handleError = (cause: unknown, res: Response) => {
  const error = toAppError(cause);
  if (error.code === "P2002") {
    return res.status(409).json({ message: "Code already exists at this level" });
  }
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error(error);
  return res.status(500).json({ message: "Something went wrong" });

};
const getOrganizationGroupId = async (req: Request): Promise<number> => {
    
  const userId = (req as AuthRequest).user?.id;
    if (userId == null) {
    throw httpError(401, "Not authenticated");
  }
  return  getUserOrganizationGroupId(userId);
};

export const getProductHierarchy = async (req: Request, res: Response) => {
    try{
          const organizationGroupId = await getOrganizationGroupId(req);
    const result = await productHierarchyService.getTree(organizationGroupId);
    return res.status(200).json({ message: "Product hierarchy retrieved successfully", data: result });
    }
    catch(error){
        return handleError(error, res);
    }
   

}; 

export const createProductHierarchy = async (req: Request, res: Response) => {
    try{
           const organizationGroupId = await getOrganizationGroupId(req); 
    const createdBy = (req as AuthRequest).user?.id;
const parsed = parseCreateInput(req.body);
if (!parsed.ok) {
   throw httpError(400, parsed.error);
}
const data = await productHierarchyService.create(parsed.data, organizationGroupId, createdBy!);
   await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "HIERARCHY_CREATED",
      `Created ${data.level} ${data.code} (${data.name})`,
    );

      return res.status(201).json({ message: "Product hierarchy created successfully", data });  
    }catch(error){
        return handleError(error, res);
    }
    

}

export const updateProductHierarchy = async (req: Request, res: Response) => {
    try{
        const id = parseId(req.params.id);  
        if (id === null) {                    
  throw httpError(400, "Invalid id");   
}    
        const organizationGroupId = await getOrganizationGroupId(req); 
        const updatedBy = (req as AuthRequest).user?.id;
        const parsed = parseUpdateInput(req.body);
        if (!parsed.ok) {
            throw httpError(400, parsed.error);
        }   
        const data = await productHierarchyService.update(id, parsed.data, organizationGroupId, updatedBy!);
        await audit(
            req as AuthRequest,
            "PRODUCT_SETUP",
            "HIERARCHY_UPDATED",
            `Updated product hierarchy ${data.code} (${data.name}) at ${data.level} level`,
        );
        return res.status(200).json({message:'Product hierarchy updated successfully', data: data});
    }
    catch(error){
        return handleError(error, res);
    }       
}

export const moveProductHierarchy = async (req: Request, res: Response) => {
    try{
      const organizationGroupId = await getOrganizationGroupId(req); 
        const updatedBy = (req as AuthRequest).user?.id;
        const parsed = parseMoveInput(req.body);
        if (!parsed.ok) {
            throw httpError(400, parsed.error);
        }       
          const id = parseId(req.params.id);
        if (id === null) {
  throw httpError(400, "Invalid id");
}
        const data = await productHierarchyService.moveParent( id,
      parsed.data.newParentId,
      organizationGroupId,
      updatedBy!);
      await audit(
      req as AuthRequest,
      "PRODUCT_SETUP",
      "HIERARCHY_MOVED",
      `Moved ${data.code} (${data.name}) to parent ${data.parentId}`,
    );
        return res.status(200).json({message:'Product hierarchy moved successfully', data: data});
    }catch(error){
        return handleError(error, res);
    }   
}
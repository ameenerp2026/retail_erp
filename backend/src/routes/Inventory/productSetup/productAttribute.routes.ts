import express from "express";
import {
getAttributeDefinitions,createAttributeDefinition,createAttributeValue,renameAttributeDefinition
} from "../../../controllers/inventory/productSetup/attribute.controller.js";
import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { authorize } from "../../../middleware/authorize.js";
import {validateBody, validateParams} from "../../../middleware/validate.middleware.js";
import {createDefinitionSchema,valueSchema,renameDefinitionsSchema,idParamSchema} from "../../../validations/Inventory/productSetup/attribute.validation.js";   
const router = express.Router();
router.use(authMiddleware);

router.get("/", authorize("ATTRIBUTE_VIEW"), getAttributeDefinitions);
router.post("/", authorize("ATTRIBUTE_CREATE"), validateBody(createDefinitionSchema), createAttributeDefinition);
router.post("/:id/values", authorize("ATTRIBUTE_CREATE"), validateParams(idParamSchema), validateBody(valueSchema), createAttributeValue);
router.put("/", authorize("ATTRIBUTE_EDIT"), validateBody(renameDefinitionsSchema), renameAttributeDefinition);

export default router;
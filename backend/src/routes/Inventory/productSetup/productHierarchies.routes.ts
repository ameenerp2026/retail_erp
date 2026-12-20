import express from "express";
import {
getProductHierarchy,createProductHierarchy,updateProductHierarchy,moveProductHierarchy    

} from "../../../controllers/inventory/productSetup/productHierarchy.controller.js";
import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { authorize } from "../../../middleware/authorize.js";

const router = express.Router();

router.use(authMiddleware);




router.get("/", authorize("HIERARCHY_VIEW"), getProductHierarchy);
router.post("/", authorize("HIERARCHY_CREATE"), createProductHierarchy);
router.put("/:id", authorize("HIERARCHY_EDIT"), updateProductHierarchy);
router.patch("/:id/move", authorize("HIERARCHY_EDIT"), moveProductHierarchy);

export default router;
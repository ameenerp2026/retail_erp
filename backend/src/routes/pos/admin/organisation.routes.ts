import express from "express";
import {
  getLogoController,
  getOrganisationController,
  saveLogoController,
  updateOrganisationController,
} from "../../../controllers/pos/admin/organisation.controller.js";
import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { authorize } from "../../../middleware/authorize.js";
import { MAX_LOGO_BYTES } from "../../../services/pos/admin/organisation.service.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", authorize("ORG_GROUP_VIEW"), getOrganisationController);
router.patch("/", authorize("ORG_GROUP_EDIT"), updateOrganisationController);
router.get("/logo", authorize("ORG_GROUP_VIEW"), getLogoController);
router.put(
  "/logo",
  authorize("ORG_GROUP_EDIT"),
  express.raw({ type: ["image/png", "image/jpeg"], limit: MAX_LOGO_BYTES }),
  saveLogoController,
);

export default router;

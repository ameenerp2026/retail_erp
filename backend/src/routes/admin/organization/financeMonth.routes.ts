import express from "express";
import { authorize } from "../../../middleware/authorize.js";
import {
  getFinanceMonthsController,
  getFinanceMonthByIdController,
  getFinanceActivityController,
  syncFinanceMonthsController,
  createFinanceAdjustmentController,
  exportFinanceMonthsController,
} from "../../../controllers/admin/organization/FinanceMonth.controller.js";
import { authMiddleware } from "../../../middleware/auth.middleware.js";

const router = express.Router();
router.use(authMiddleware);

router.get(
  "/finance-month",
  authorize("ACCOUNT_GROUP_VIEW"),
  getFinanceMonthsController,
);
router.get(
  "/finance-month/:id",
  authorize("ACCOUNT_GROUP_VIEW"),
  getFinanceMonthByIdController,
);
router.get(
  "/activity",
  authorize("ACCOUNT_GROUP_VIEW"),
  getFinanceActivityController,
);
router.get(
  "/export",
  authorize("ACCOUNT_GROUP_VIEW"),
  exportFinanceMonthsController,
);
router.post(
  "/sync-fy",
  authorize("ACCOUNT_GROUP_EDIT"),
  syncFinanceMonthsController,
);
router.post(
  "/adjustment",
  authorize("ACCOUNT_GROUP_EDIT"),
  createFinanceAdjustmentController,
);

export default router;

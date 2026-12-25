import express from "express";
import organisationRoutes from "./admin/organisation.routes.js";

/** Every POS API, mounted at /api/pos */
const router = express.Router();

router.use("/organisation", organisationRoutes);

export default router;

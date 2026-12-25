import express from "express";
import cors from "cors";
import helmet from "helmet";
import prisma from "./config/prisma.js";
import { getCorsOrigins, getTrustedProxyHops, isProduction } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

import authRoutes from './routes/auth/auth.routes.js'
import organizationRoutes from './routes/admin/organization/organization.routes.js'
import organizationUnit from './routes/admin/organization/organizationUnit.routes.js'
import financeMonth from './routes/admin/organization/financeMonth.routes.js'
import gstInManagement from './routes/admin/organization/GSTINManagement.routes.js'
import businessLocation from './routes/admin/organization/BusinessLocation.routes.js'
import accountingYear from './routes/admin/organization/accountingYear.routes.js'
import accountGroup from './routes/admin/finance/accountGroup.routes.js'
import accountClassRoutes from './routes/admin/finance/accountClass.routes.js'
import ledgerRoutes from './routes/admin/finance/ledger.route.js'
import subLedgerRoutes from './routes/admin/finance/subLedger.routes.js'
import currencyRoutes from "./routes/admin/finance/currency.routes.js";
import utilitiesRoutes from './routes/admin/utilities/utilities.routes.js';
import ledgerImportRoutes from './routes/admin/utilities/ledger.routes.js'
import subLedgerImportRoutes from './routes/admin/utilities/subledger.route.js'
import eInvoiceRoutes from './routes/admin/utilities/eInvoice.routes.js'
import eWayBillRoutes from './routes/admin/utilities/eWayBill.routes.js'
import gstStateRoutes from "./routes/admin/organization/gstState.routes.js";
import userLogsRoutes from "./routes/userLogs.routes.js";
import rolesRoutes from "./routes/admin/securities/roles.routes.js";
import usersRoutes from "./routes/admin/securities/users.routes.js";
import uomRoutes from "./routes/Inventory/productSetup/uom.routes.js"
import taxConfig from "./routes/Inventory/productSetup/taxConfig.routes.js"
import productHierarchyRoutes from "./routes/Inventory/productSetup/productHierarchies.routes.js"
import posRoutes from "./routes/pos/index.js"
import productAttributeRoutes from "./routes/Inventory/productSetup/productAttribute.routes.js"

const app = express();

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const corsOrigins: (string | RegExp)[] = getCorsOrigins();
if (!isProduction) corsOrigins.push(LOCAL_ORIGIN);

app.set("trust proxy", getTrustedProxyHops());
app.use(helmet());
app.use(cors({ origin: corsOrigins }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({
    message: "ERP backend running",
  });
});

// For load balancers and uptime checks
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed:", error);
    res.status(503).json({ status: "database unavailable" });
  }
});

app.use('/api/auth',authRoutes) 
app.use('/api/admin/user-logs', userLogsRoutes)
app.use("/api/organization", organizationRoutes);
app.use("/api/organizationUnit", organizationUnit);
app.use('/api/organization/businessLocation', businessLocation);
app.use('/api/financeMonth',financeMonth);
app.use("/api/gstManagement", gstInManagement);
app.use('/api/gst-states',gstStateRoutes);
app.use('/api/accountingYear',accountingYear)
app.use('/api/finance/account-groups',accountGroup)
app.use('/api/finance/account-class',accountClassRoutes);
app.use('/api/finance/ledgers',ledgerRoutes);
app.use('/api/finance/sub-ledgers',subLedgerRoutes); 
app.use('/api/finance/currencies',currencyRoutes);
app.use('/api/securities/users', usersRoutes);
app.use('/api/securities', rolesRoutes);
app.use('/api/utilities',utilitiesRoutes);
app.use('/api/utilities/ledgers', ledgerImportRoutes);
app.use('/api/utilities/subledgers', subLedgerImportRoutes);
app.use('/api/utilities/e-invoice', eInvoiceRoutes);
app.use('/api/utilities/e-way-bill', eWayBillRoutes);
app.use('/api/productSetup/uom',uomRoutes)
app.use('/api/productSetup/tax-config', taxConfig)

app.use("/api/productSetup/product-hierarchy", productHierarchyRoutes)
app.use("/api/productSetup/product-attribute", productAttributeRoutes)

app.use("/api/pos", posRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

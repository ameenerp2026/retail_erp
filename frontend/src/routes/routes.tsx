import { lazy } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import PreviewScreen from "@/components/shared/PreviewScreen"
import RequireAuth from "./RequireAuth"
import DashBoardLayout from "../layouts/DashBoardLayout"
import PosRoutes from "./PosRoutes"
import LoginForm from "../modules/auth/pages/LoginForm"
import Organization from '../modules/Organization/pages/Organization'
import Finance from '../modules/Finance/Finance'
import Securities from "@/modules/Securities/Securities"
import Utilities from "@/modules/Utilities/Utilities"
import Inventory from '../modules/Inventory/Inventory'
import ModulePlaceholder from '../modules/Inventory/pages/ModulePlaceholder'

// Each page is downloaded when it is first opened
const DashBoard = lazy(() => import("../modules/dashboard/pages/DashBoard"))
const OrganizationGroup = lazy(() => import("../modules/Organization/OrganizationGroup/OrganizationGroup"))
const OrganizationUnit = lazy(() => import("../modules/Organization/OrganizationUnit/OrganizationUnit"))
const BusinessLocationPage = lazy(() => import("../modules/Organization/businessLocation/BusinessLocationPage"))
const AccountGroup = lazy(() => import("../modules/Finance/pages/AccountGroup"))
const AccountClass = lazy(() => import("../modules/Finance/pages/AccountClass"))
const Ledger = lazy(() => import("../modules/Finance/pages/Ledger"))
const SubLedger = lazy(() => import("../modules/Finance/pages/SubLedger"))
const Currency = lazy(() => import("../modules/Finance/pages/Currency"))
const AccountingYearPage = lazy(() => import("../modules/Organization/AccountingYear/AccountingYearPage"))
const FinanceMonths = lazy(() => import("../modules/Organization/FinanceMonths/FinanceMonths"))
const InventoryMonths = lazy(() => import("../modules/Organization/pages/InventoryMonths"))
const RecalculateCOGS = lazy(() => import("../modules/Organization/components/InventoryMonths/RecalculateCOGS"))
const GSTINManagement = lazy(() => import("../modules/Organization/GSTINManagement/GSTINManagement"))
const GSTStateDetails = lazy(() => import("../modules/Organization/GSTStateDetails/GSTStateDetails"))
const Roles = lazy(() => import("../modules/Securities/pages/Roles"))
const RoleWizard = lazy(() => import("../modules/Securities/pages/RoleWizard"))
const Users = lazy(() => import("../modules/Securities/pages/Users"))
const UserLogs = lazy(() => import("../modules/Securities/pages/UserLogs"))
const DataImport = lazy(() => import("../modules/Utilities/pages/DataImport"))
const EInvoice = lazy(() => import("../modules/Utilities/pages/EInvoice"))
const EWayBill = lazy(() => import("../modules/Utilities/pages/EWayBill"))
const UserLicenses = lazy(() => import("../modules/Securities/pages/UserLicenses"))
const InventoryDashboard = lazy(() => import("../modules/Inventory/pages/InventoryDashboard"))
const ProductSetup = lazy(() => import("../modules/Inventory/pages/ProductSetup"))

export default function AppRoutes() {
  return (
  <Routes>
    <Route
      path="/login"
      element={<LoginForm />}
    />

    {/* App Layout */}
    <Route element={<RequireAuth />}>
    <Route
      element={<DashBoardLayout />}
    >
      <Route path="/dashboard" element={<DashBoard />} />

      <Route path="/organization" element={<Organization />}>
        <Route index element={<Navigate to="org-group" replace />} />
        <Route path="org-group" element={<OrganizationGroup />} />
        <Route path="org-unit" element={<OrganizationUnit />} />
        <Route path='businessLocation' element={<BusinessLocationPage />} />
        <Route path="accounting-year" element={<AccountingYearPage />} />
        <Route path="finance-month" element={<FinanceMonths />} />
        <Route path="inventory-month" element={<PreviewScreen title="Inventory Months"><InventoryMonths /></PreviewScreen>} />
        <Route path="recalculate-cogs" element={<PreviewScreen title="Recalculate COGS"><RecalculateCOGS /></PreviewScreen>} />
        <Route path="gstin" element={<GSTINManagement />} />
        <Route path="gst-state" element={<GSTStateDetails />} />
      </Route>

      <Route path="/finance" element={<Finance />}>
        <Route index element={<Navigate to="account-group" replace />} />
        <Route path="account-group" element={<AccountGroup />} />
        <Route path="account-class" element={<AccountClass />} />
        <Route path="ledger" element={<Ledger />} />
        <Route path="sub-ledger" element={<SubLedger />} />
        <Route path="currency" element={<Currency />} />
      </Route>
        <Route path="/securities" element={<Securities />}>
        <Route path="roles" element={<Roles />} />
          <Route path="role-wizard" element={<RoleWizard />} /> 
          <Route path="role-wizard/:id" element={<RoleWizard />} />
          <Route path="users" element={<Users />} />
          <Route path="user-logs" element={<UserLogs />} />
          <Route path="user-licenses" element={<PreviewScreen title="User Licenses"><UserLicenses /></PreviewScreen>} />
        </Route>
      <Route path="/utilities" element={<Utilities />}>
        <Route path="data-import" element={<DataImport />} />
        <Route path="e-invoice" element={<EInvoice />} />
        <Route path="e-way-bill" element={<EWayBill />} />
      </Route>

      <Route path="/inventory" element={<Inventory />}>
        <Route index element={<Navigate to="product-setup" replace />} />
        <Route path="dashboard" element={<PreviewScreen title="Inventory Dashboard"><InventoryDashboard /></PreviewScreen>} />
        <Route path="product-setup/*" element={<ProductSetup />} />
        <Route path="warehouse-management" element={<ModulePlaceholder title="Warehouse Management" description="Manage warehouses, zones, bins, and capacity." />} />
        <Route path="inventory-management" element={<ModulePlaceholder title="Inventory Management" description="Manage stock levels, valuations, and replenishment." />} />
        <Route path="inventory-operations" element={<ModulePlaceholder title="Inventory Operations" description="Manage goods receipts, issues, transfers, and adjustments." />} />
        <Route path="reports" element={<ModulePlaceholder title="Inventory Reports" description="Comprehensive stock, aging, movement, and discrepancy reports." />} />
        <Route path="configuration" element={<ModulePlaceholder title="Configuration" description="Inventory settings, policies, and system parameters." />} />
      </Route>
    </Route>

    <Route path="/pos/*" element={<PosRoutes />} />
    </Route>

    {/* Default Route */}
    <Route
      path="/"
      element={<Navigate to="/dashboard" replace />}
    />
    <Route
      path="*"
      element={<Navigate to="/dashboard" replace />}
    />
  </Routes>
);
}

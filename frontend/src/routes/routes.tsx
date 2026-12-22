import { Routes, Route, Navigate } from "react-router-dom"
import RequireAuth from "./RequireAuth"
import DashBoardLayout from "../layouts/DashBoardLayout"
import LoginForm from "../modules/auth/pages/LoginForm"
import DashBoard from "../modules/dashboard/pages/DashBoard"
import Organization from '../modules/Organization/pages/Organization'
import OrganizationGroup from '../modules/Organization/OrganizationGroup/OrganizationGroup'
import OrganizationUnit from '../modules/Organization/OrganizationUnit/OrganizationUnit';
import BusinessLocationPage from '../modules/Organization/businessLocation/BusinessLocationPage'
import AccountGroup from '../modules/Finance/pages/AccountGroup';
import AccountClass from '../modules/Finance/pages/AccountClass';
import Ledger from '../modules/Finance/pages/Ledger';
import SubLedger from '../modules/Finance/pages/SubLedger';
import Currency from '../modules/Finance/pages/Currency';
import Finance from '../modules/Finance/Finance'
import AccountingYearPage from "@/modules/Organization/AccountingYear/AccountingYearPage"
import FinanceMonths from "@/modules/Organization/FinanceMonths/FinanceMonths"
import InventoryMonths from "@/modules/Organization/pages/InventoryMonths"
import RecalculateCOGS from "@/modules/Organization/components/InventoryMonths/RecalculateCOGS"
import GSTINManagement from "@/modules/Organization/GSTINManagement/GSTINManagement"
import GSTStateDetails from "@/modules/Organization/GSTStateDetails/GSTStateDetails"
import Securities from "@/modules/Securities/Securities"
import Roles from "@/modules/Securities/pages/Roles"
import RoleWizard from "@/modules/Securities/pages/RoleWizard"
import Users from "@/modules/Securities/pages/Users"
import UserLogs from "@/modules/Securities/pages/UserLogs"
import Utilities from "@/modules/Utilities/Utilities"
import DataImport from "@/modules/Utilities/pages/DataImport"
import EInvoice from "@/modules/Utilities/pages/EInvoice"
import EWayBill from "@/modules/Utilities/pages/EWayBill"
import UserLicenses from "@/modules/Securities/pages/UserLicenses"
import Inventory from '../modules/Inventory/Inventory'
import InventoryDashboard from '../modules/Inventory/pages/InventoryDashboard'
import ProductSetup from '../modules/Inventory/pages/ProductSetup'
import ModulePlaceholder from '../modules/Inventory/pages/ModulePlaceholder'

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
        <Route path="inventory-month" element={<InventoryMonths />} />
        <Route path="recalculate-cogs" element={<RecalculateCOGS />} />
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
          <Route path="user-licenses" element={<UserLicenses />} />
        </Route>
      <Route path="/utilities" element={<Utilities />}>
        <Route path="data-import" element={<DataImport />} />
        <Route path="e-invoice" element={<EInvoice />} />
        <Route path="e-way-bill" element={<EWayBill />} />
      </Route>

      <Route path="/inventory" element={<Inventory />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<InventoryDashboard />} />
        <Route path="product-setup/*" element={<ProductSetup />} />
        <Route path="product-setup" element={<Navigate to="product-setup/products" replace />} />
        <Route path="warehouse-management" element={<ModulePlaceholder title="Warehouse Management" description="Manage warehouses, zones, bins, and capacity." />} />
        <Route path="inventory-management" element={<ModulePlaceholder title="Inventory Management" description="Manage stock levels, valuations, and replenishment." />} />
        <Route path="inventory-operations" element={<ModulePlaceholder title="Inventory Operations" description="Manage goods receipts, issues, transfers, and adjustments." />} />
        <Route path="reports" element={<ModulePlaceholder title="Inventory Reports" description="Comprehensive stock, aging, movement, and discrepancy reports." />} />
        <Route path="configuration" element={<ModulePlaceholder title="Configuration" description="Inventory settings, policies, and system parameters." />} />
      </Route>
    </Route>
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
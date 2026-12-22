import type { LucideIcon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import {
  LayoutDashboard,
  Building2,
  DollarSign,
  Settings,
  Boxes,
  Package,
  Warehouse,
  Layers,
  ArrowLeftRight,
  BarChart2,
} from "lucide-react";

import SecuritiesIcon from "@/components/shared/SecuritiesIcon";

export interface Tab {
  label: string;
  path: string;
  icon?: LucideIcon;
  /** The page exists in the menu but has no backend yet */
  comingSoon?: true;
}

export interface ModuleRoute {
  label: string;
  icon: LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;
  basePath: string;
  tabs?: Tab[];
}

export const MODULE_ROUTES: ModuleRoute[] = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    basePath: "/dashboard",
  },

  {
    label: "Organization",
    icon: Building2,
    basePath: "/organization",
    tabs: [
      { label: "Org Group", path: "org-group" },
      { label: "Org Unit", path: "org-unit" },
      { label: "Business Location", path: "businessLocation" },
      { label: "Accounting Year", path: "accounting-year" },
      { label: "Finance Month", path: "finance-month" },
      { label: "Inventory Month", path: "inventory-month", comingSoon: true },
      { label: "GSTIN Management", path: "gstin" },
      { label: "GST State Details", path: "gst-state" },
    ],
  },

  {
    label: "Finance",
    icon: DollarSign,
    basePath: "/finance",
    tabs: [
      { label: "Account Group", path: "account-group" },
      { label: "Account Class", path: "account-class" },
      { label: "Ledger", path: "ledger" },
      { label: "Sub Ledger", path: "sub-ledger" },
      { label: "Currency", path: "currency" },
    ],
  },

  {
    label: "Securities",
    icon: SecuritiesIcon,
    basePath: "/securities",
    tabs: [
      { label: "Roles", path: "roles" },
      { label: "Role Wizard", path: "role-wizard" },
      { label: "Users", path: "users" },
      { label: "User Logs", path: "user-logs" },
      { label: "User License", path: "user-licenses", comingSoon: true },
    ],
  },

  {
    label: "Utilities",
    icon: Settings,
    basePath: "/utilities",
    tabs: [
      { label: "Data Import", path: "data-import" },
      { label: "E-Invoice Drafts", path: "e-invoice" },
      { label: "E-Way Bill Drafts", path: "e-way-bill" },
    ],
  },

  {
    label: "Inventory",
    icon: Boxes,
    basePath: "/inventory",
    tabs: [
      {
        label: "Inventory Dashboard",
        path: "dashboard",
        icon: LayoutDashboard,
        comingSoon: true,
      },
      { label: "Product Setup", path: "product-setup", icon: Package },
      {
        label: "Warehouse Management",
        path: "warehouse-management",
        icon: Warehouse,
        comingSoon: true,
      },
      {
        label: "Inventory Management",
        path: "inventory-management",
        icon: Layers,
        comingSoon: true,
      },
      {
        label: "Inventory Operations",
        path: "inventory-operations",
        icon: ArrowLeftRight,
        comingSoon: true,
      },
      { label: "Reports", path: "reports", icon: BarChart2, comingSoon: true },
      { label: "Configuration", path: "configuration", icon: Settings, comingSoon: true },
    ],
  },
];

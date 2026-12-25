import type { LucideIcon } from "lucide-react";
import { ArrowLeftRight, BarChart3, Building2, Home, Package, Tag } from "lucide-react";

export type PosPage = {
  label: string;
  path: string;
  /** Hidden from users without this permission */
  permission?: string;
  /** In the menu, but not built yet */
  comingSoon?: true;
};

export type PosSection = { label: string; icon: LucideIcon; pages: PosPage[] };

const soon = (label: string, path: string): PosPage => ({ label, path, comingSoon: true });

export const POS_SECTIONS: PosSection[] = [
  { label: "Home", icon: Home, pages: [soon("Dashboard", "/pos/home")] },
  {
    label: "Admin",
    icon: Building2,
    pages: [
      { label: "Organisation", path: "/pos/admin/organisation", permission: "ORG_GROUP_VIEW" },
      soon("Locations", "/pos/admin/locations"),
      soon("Roles & permissions", "/pos/admin/roles"),
      soon("Users", "/pos/admin/users"),
      soon("Sales persons", "/pos/admin/sales-persons"),
      soon("GSTIN", "/pos/admin/gstin"),
      soon("Payment modes", "/pos/admin/payment-modes"),
    ],
  },
  { label: "Inventory", icon: Package, pages: [soon("Inventory", "/pos/inventory")] },
  {
    label: "Cash & settlement",
    icon: ArrowLeftRight,
    pages: [soon("Cash & settlement", "/pos/cash")],
  },
  { label: "Promotions", icon: Tag, pages: [soon("Promotions", "/pos/promotions")] },
  { label: "Reports", icon: BarChart3, pages: [soon("Reports", "/pos/reports")] },
];

export const findPosPage = (pathname: string) => {
  for (const section of POS_SECTIONS) {
    const page = section.pages.find(
      ({ path }) => pathname === path || pathname.startsWith(`${path}/`),
    );
    if (page) return { section, page };
  }
  return null;
};

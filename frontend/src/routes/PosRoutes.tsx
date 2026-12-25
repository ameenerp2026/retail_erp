import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import PosLayout from "@/layouts/PosLayout";
import PosComingSoon from "@/modules/pos/components/PosComingSoon";

const OrganisationView = lazy(() => import("@/modules/pos/admin/organisation/OrganisationView"));
const OrganisationEdit = lazy(() => import("@/modules/pos/admin/organisation/OrganisationEdit"));

/** Every POS page. Paths are relative to /pos; the menu is in config/posNavigation.ts */
export default function PosRoutes() {
  return (
    <Routes>
      <Route element={<PosLayout />}>
        <Route index element={<Navigate to="/pos/admin/organisation" replace />} />
        <Route path="admin/organisation" element={<OrganisationView />} />
        <Route path="admin/organisation/edit" element={<OrganisationEdit />} />
        <Route path="*" element={<PosComingSoon />} />
      </Route>
    </Routes>
  );
}

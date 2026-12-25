import { useLocation } from "react-router-dom";
import { findPosPage } from "@/config/posNavigation";

export default function PosComingSoon() {
  const current = findPosPage(useLocation().pathname);
  return (
    <div className="section-card py-16 text-center">
      <h1 className="page-title">{current?.page.label ?? "Page not found"}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {current ? "This screen is not built yet." : "Choose a page from the menu."}
      </p>
    </div>
  );
}

import { ChevronRight, LogOut, Menu } from "lucide-react";
import type { Ref } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { MODULE_ROUTES } from "@/config/navigationConfig";
import { PRODUCT_SETUP_TABS } from "@/config/productSetupTabs";
import { useAuth } from "@/context/useAuth";
import { initialsOf } from "@/utils/initials";

type TopbarProps = {
  menuButtonRef?: Ref<HTMLButtonElement>;
  onMenuClick?: () => void;
};

function Topbar({ menuButtonRef, onMenuClick }: TopbarProps) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const isInventory = location.pathname.startsWith("/inventory");
  const isProductSetup = location.pathname.startsWith(
    "/inventory/product-setup",
  );

  const activeModule = MODULE_ROUTES.find((module) =>
    location.pathname.startsWith(module.basePath),
  );

  // Determine current product setup tab label if applicable
  const currentSubTab = PRODUCT_SETUP_TABS.find((t) =>
    location.pathname.endsWith(`/${t.key}`),
  );
  const currentSubTabLabel = currentSubTab?.label ?? "Hierarchy";

  // Determine current inventory section title if on another inventory page
  const currentInventoryTab = activeModule?.tabs?.find((t) =>
    location.pathname.includes(t.path),
  );
  const currentInventorySectionTitle =
    currentInventoryTab?.label ?? "Dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="flex h-13 sm:h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Menu button & Breadcrumbs */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            ref={menuButtonRef}
            onClick={onMenuClick}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>

          <nav
            className="flex items-center gap-1.5 text-xs sm:text-[13px] font-medium"
            aria-label="Breadcrumb"
          >
            {isInventory ? (
              <>
                <Link
                  to="/inventory/dashboard"
                  className="text-[#155DFC] hover:underline"
                >
                  Inventory
                </Link>
                <ChevronRight size={13} className="text-slate-400 shrink-0" />
                {isProductSetup ? (
                  <>
                    <Link
                      to="/inventory/product-setup"
                      className="text-[#155DFC] hover:underline"
                    >
                      Product Setup
                    </Link>
                    <ChevronRight
                      size={13}
                      className="text-slate-400 shrink-0"
                    />
                    <span className="text-slate-800 font-semibold truncate">
                      {currentSubTabLabel}
                    </span>
                  </>
                ) : (
                  <span className="text-slate-800 font-semibold truncate">
                    {currentInventorySectionTitle}
                  </span>
                )}
              </>
            ) : (
              <span className="text-slate-800 font-semibold text-sm">
                {activeModule?.label ?? "Dashboard"}
              </span>
            )}
          </nav>
        </div>

        {/* Right: signed-in user */}
        <div className="flex shrink-0 items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B2A6B] text-[10px] font-bold text-white">
            {initialsOf(user?.name)}
          </span>
          <span className="hidden text-xs font-semibold text-slate-700 sm:inline">
            {user?.name}
          </span>
          <button
            type="button"
            onClick={logout}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>

      {/* Only render horizontal tabs for non-inventory modules */}
      {!isInventory && activeModule?.tabs && activeModule.tabs.length > 0 && (
        <div className="border-t border-slate-100 px-4 sm:px-6 lg:px-8">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 scrollbar-none sm:gap-6">
            {activeModule.tabs.map((tab) => (
              <NavLink
                key={tab.path}
                to={`${activeModule.basePath}/${tab.path}`}
                className={({ isActive }) =>
                  `shrink-0 whitespace-nowrap border-b-2 px-2 py-3 text-sm font-medium transition sm:px-0 ${
                    isActive
                      ? "border-[#043793] text-[#043793]"
                      : "border-transparent text-slate-500 hover:text-[#043793]"
                  }`
                }
              >
                {tab.label}
                {tab.comingSoon && (
                  <span className="ml-1.5 text-[10px] text-slate-400">Soon</span>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export default Topbar;

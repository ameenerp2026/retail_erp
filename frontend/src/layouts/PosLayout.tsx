import { Suspense, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { ChevronDown, ChevronRight, LogOut, Menu, X } from "lucide-react";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
import PageLoader from "@/components/shared/PageLoader";
import QueryErrorBanner from "@/components/shared/QueryErrorBanner";
import { findPosPage, POS_SECTIONS, type PosPage, type PosSection } from "@/config/posNavigation";
import { useAuth } from "@/context/useAuth";
import { initialsOf } from "@/utils/initials";

type SectionProps = {
  section: PosSection;
  pages: PosPage[];
  active: boolean;
  onNavigate: () => void;
};

function MenuSection({ section, pages, active, onNavigate }: SectionProps) {
  // The section of the current page is open until the user opens or closes it
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? active;
  const Icon = section.icon;

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setChosen(!open)}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          active ? "bg-[#155DFC] text-white" : "text-white/90 hover:bg-white/10"
        }`}
      >
        <Icon size={17} className="shrink-0" />
        <span className="flex-1 truncate text-left">{section.label}</span>
        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
      </button>
      {open && (
        <div className="space-y-0.5 py-1">
          {pages.map((page) => (
            <NavLink
              key={page.path}
              to={page.path}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center rounded-lg py-1.5 pl-11 pr-3 text-[13px] transition-colors ${
                  isActive
                    ? "bg-white/15 font-semibold text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <span className="truncate">{page.label}</span>
              {page.comingSoon && <span className="ml-auto text-[10px] text-white/60">Soon</span>}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PosLayout() {
  const { pathname } = useLocation();
  const { user, logout, hasPermission } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = findPosPage(pathname);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {menuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={closeMenu}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 flex-col bg-[#043793] text-white lg:flex ${
          menuOpen ? "flex" : "hidden"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/10 px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#155DFC] text-sm font-bold">
            S
          </span>
          <span className="text-sm font-bold tracking-wide">STREAMYS</span>
          <span className="ml-auto rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold">
            POS
          </span>
          <button type="button" aria-label="Close menu" onClick={closeMenu} className="lg:hidden">
            <X size={18} />
          </button>
        </div>
        <nav
          aria-label="POS"
          className="hide-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-3"
        >
          {POS_SECTIONS.map((section) => {
            const pages = section.pages.filter(
              ({ permission }) => !permission || hasPermission(permission),
            );
            return (
              <MenuSection
                key={section.label}
                section={section}
                pages={pages}
                active={current?.section === section}
                onNavigate={closeMenu}
              />
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2.5 border-t border-white/10 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#155DFC] text-xs font-bold">
            {initialsOf(user?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{user?.name}</p>
            <p className="truncate text-[11px] text-white/60">{user?.email}</p>
          </div>
          <button
            type="button"
            aria-label="Log out"
            title="Log out"
            onClick={logout}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="rounded-lg bg-slate-100 p-2 text-slate-700 lg:hidden"
          >
            <Menu size={18} />
          </button>
          {current && (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] font-medium">
              <span className="text-[#155DFC]">{current.section.label}</span>
              <ChevronRight size={13} className="text-slate-400" />
              <span className="text-slate-800">{current.page.label}</span>
            </nav>
          )}
        </header>
        <main className="flex-1 px-4 py-5 sm:px-6">
          <QueryErrorBanner />
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

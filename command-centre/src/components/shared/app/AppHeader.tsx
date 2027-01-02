import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Compass,
  Home,
  LayoutGrid,
  RefreshCw,
  Search,
  ShoppingCart,
  Star,
} from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import CommandSearchModal from "@/components/shared/app/CommandSearchModal";
import { prefetchApplication } from "@/features/applications/utils/prefetch-application";
import { bffApi, bffQueryKeys } from "@/features/bff/api/bff.api";
import { useBffDashboard } from "@/features/bff/hooks/useBffDashboard";
import { getBrandTheme, ORDERED_BRAND_IDS } from "@/lib/brand-theme.config";

interface NavItem {
  title: string;
  subtitle: string;
  path: string;
  icon: typeof Home;
  exact?: boolean;
  hasSubmenu?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    title: "Command Centre",
    subtitle: "Overview & Analytics",
    path: PATHS.COMMANDCENTRE,
    icon: Home,
    exact: true,
  },
  {
    title: "Applications",
    subtitle: "12 Ecosystem APIs",
    path: PATHS.APPLICATIONS,
    icon: LayoutGrid,
    hasSubmenu: true,
  },
  {
    title: "Orders",
    subtitle: "Customer Transactions",
    path: PATHS.ORDERS,
    icon: ShoppingCart,
  },
  {
    title: "Reviews",
    subtitle: "Customer Feedback",
    path: PATHS.REVIEWS,
    icon: Star,
  },
  {
    title: "Monitoring",
    subtitle: "System Health",
    path: PATHS.MONITORING,
    icon: Activity,
  },
  {
    title: "Ecosystem Map",
    subtitle: "Explore Architecture",
    path: PATHS.ECOSYSTEM_MAP,
    icon: Compass,
  },
];

export default function AppHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: dashboard } = useBffDashboard();

  const [menuOpen, setMenuOpen] = useState(false);
  const [appsSubmenuOpen, setAppsSubmenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenus = () => {
    setMenuOpen(false);
    setAppsSubmenuOpen(false);
  };

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
        setAppsSubmenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleRefreshSnapshots = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await bffApi.refreshSnapshots(undefined, true);
      window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: bffQueryKeys.dashboard });
        void queryClient.invalidateQueries({ queryKey: bffQueryKeys.monitoring });
      }, 1500);
    } catch {
      // Non-fatal: dashboard already displays error state if BFF is down
    } finally {
      window.setTimeout(() => setRefreshing(false), 1200);
    }
  };

  const onlineCount = dashboard?.summary.online ?? 0;
  const offlineCount = dashboard?.summary.offline ?? 0;
  const totalApps = dashboard?.summary.applications ?? ORDERED_BRAND_IDS.length;
  const deployedCount = dashboard?.summary.deployed ?? totalApps;
  const pendingCount = Math.max(0, totalApps - deployedCount);

  return (
    <>
      <header className="no-print sticky top-0 z-40 w-full pt-3">
        <div className="cc-container flex items-center justify-between gap-3">
          {/* LEFT: VSG GROUP Floating Navigation Menu */}
          <div ref={menuRef} className="relative flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              className="inline-flex h-11 items-center gap-2.5 whitespace-nowrap rounded-md bg-[#0F2D6B] px-4 text-sm font-bold tracking-wide text-white shadow-md shadow-[#0F2D6B]/20 transition-all hover:bg-[#0A204E]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs font-extrabold">
                V
              </span>
              <span>VSG GROUP</span>
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>

            {/* Active Page Quick Pill on larger screens */}
            <div className="hidden items-center gap-1.5 rounded-md border border-white/80 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-xs backdrop-blur-md lg:inline-flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>{onlineCount}/{deployedCount} APIs Online</span>
            </div>

            {/* Deep Navy Popover Menu (matches new design mockup) */}
            {menuOpen && (
              <div className="absolute left-0 top-13 z-50 flex flex-col gap-2 sm:flex-row">
                <div className="w-68 overflow-hidden rounded-md border border-[#1E3F85] bg-[#0B2151] p-2.5 text-white shadow-2xl">
                  <nav className="space-y-1">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.exact
                        ? location.pathname === item.path
                        : location.pathname.startsWith(item.path);

                      return (
                        <div key={item.path} className="relative">
                          <NavLink
                            to={item.path}
                            onClick={closeMenus}
                            onMouseEnter={() => {
                              if ("hasSubmenu" in item && item.hasSubmenu) {
                                setAppsSubmenuOpen(true);
                              }
                            }}
                            className={`flex items-center justify-between rounded-md px-3 py-2.5 transition-colors ${
                              isActive
                                ? "bg-[#2563EB]/35 text-white ring-1 ring-blue-400/40"
                                : "text-slate-200 hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                                  isActive
                                    ? "bg-[#2563EB] text-white"
                                    : "bg-white/10 text-blue-200"
                                }`}
                              >
                                <Icon size={16} />
                              </div>
                              <div>
                                <div className="text-sm font-semibold leading-tight">
                                  {item.title}
                                </div>
                                <div className="text-[11px] text-blue-200/75">
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>

                            {"hasSubmenu" in item && item.hasSubmenu && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setAppsSubmenuOpen((prev) => !prev);
                                }}
                                className="rounded-md p-1 hover:bg-white/10"
                              >
                                <ChevronRight size={15} />
                              </button>
                            )}
                          </NavLink>
                        </div>
                      );
                    })}
                  </nav>

                  {/* Popover Footer */}
                  <div className="mt-2.5 border-t border-white/10 px-2.5 pt-2.5">
                    <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-blue-200/80">
                      <span>VSG GROUP</span>
                      <span>v1.0</span>
                    </div>
                    <p className="mt-0.5 text-[10px] tracking-wide text-blue-200/60">
                      ONE GROUP · ONE VISION · ENDLESS IMPACT
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-200">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {onlineCount} Online
                      </span>
                      <span className="text-white/30">·</span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                        {offlineCount} Offline
                      </span>
                      <span className="text-white/30">·</span>
                      <span className="text-blue-200/70">
                        {pendingCount} Template
                      </span>
                    </div>
                  </div>
                </div>

                {/* Applications Flyout Submenu */}
                {appsSubmenuOpen && (
                  <div className="w-72 rounded-md border border-slate-200 bg-white p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        12 Applications
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          closeMenus();
                          navigate(PATHS.APPLICATIONS);
                        }}
                        className="text-xs font-semibold text-[#0F2D6B] hover:underline"
                      >
                        View All
                      </button>
                    </div>
                    <div className="grid max-h-80 grid-cols-1 gap-1 overflow-y-auto pr-1">
                      {ORDERED_BRAND_IDS.map((appId) => {
                        const brand = getBrandTheme(appId);
                        return (
                          <button
                            key={appId}
                            type="button"
                            onMouseEnter={() =>
                              prefetchApplication(queryClient, appId)
                            }
                            onClick={() => {
                              closeMenus();
                              navigate(`${PATHS.APPLICATIONS}/${appId}`);
                            }}
                            className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-slate-50"
                          >
                            <BrandTile appId={appId} size="xs" />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-slate-800">
                                {brand.name}
                              </div>
                              <div className="truncate text-[10px] text-slate-400">
                                {brand.category}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CENTER: Command Search Bar (⌘K) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-11 min-w-0 max-w-xl flex-1 items-center justify-between gap-3 rounded-full border border-white/90 bg-white/90 px-4 text-left text-sm text-slate-400 shadow-sm backdrop-blur-md transition-all hover:border-slate-300 hover:bg-white"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Search size={16} className="shrink-0 text-slate-400" />
              <span className="truncate">
                Search anything... (apps, orders, products, reviews, pages)
              </span>
            </span>
            <kbd className="hidden shrink-0 items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500 sm:inline-flex">
              ⌘ K
            </kbd>
          </button>

          {/* RIGHT: Live Sync & Admin Profile */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshSnapshots}
              title="Refresh BFF snapshots now"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/90 bg-white/90 px-3.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-md transition-all hover:bg-white hover:text-[#0F2D6B]"
            >
              <RefreshCw
                size={14}
                className={
                  refreshing || (dashboard?.summary.refreshing ?? 0) > 0
                    ? "animate-spin text-[#2563EB]"
                    : "text-slate-500"
                }
              />
              <span className="hidden md:inline">
                {refreshing || (dashboard?.summary.refreshing ?? 0) > 0
                  ? "Syncing..."
                  : "Sync Data"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate(PATHS.COMMANDCENTRE)}
              className="hidden items-center gap-2.5 rounded-md border border-white/90 bg-white/90 py-1 pl-1.5 pr-3.5 text-left shadow-sm backdrop-blur-md transition-colors hover:bg-white sm:flex"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#0F2D6B] to-[#2563EB] text-xs font-bold text-white">
                VG
              </div>
              <div className="leading-tight">
                <div className="text-xs font-bold text-slate-800">
                  Vincent Guizot
                </div>
                <div className="text-[10px] font-medium text-slate-500">
                  System Administrator
                </div>
              </div>
            </button>
          </div>
        </div>
      </header>

      {searchOpen && (
        <CommandSearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onRefreshSnapshots={handleRefreshSnapshots}
        />
      )}
    </>
  );
}

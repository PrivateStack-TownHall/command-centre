import { useMemo, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import { prefetchApplication } from "@/features/applications/utils/prefetch-application";
import { useBffDashboard } from "@/features/bff/hooks/useBffDashboard";
import { getBrandTheme, ORDERED_BRAND_IDS } from "@/lib/brand-theme.config";

export default function ApplicationsDock() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const { data: dashboard } = useBffDashboard();

  const statusByApp = useMemo(() => {
    const map = new Map<
      string,
      "online" | "offline" | "warning" | "not-deployed"
    >();
    for (const app of dashboard?.applications ?? []) {
      if (!app.deployed) {
        map.set(app.id, "not-deployed");
      } else if (app.health?.status === "UP") {
        const hasErrors = Object.keys(app.errors ?? {}).length > 0;
        map.set(app.id, hasErrors ? "warning" : "online");
      } else if (app.health?.status === "DOWN") {
        map.set(app.id, "offline");
      }
    }
    return map;
  }, [dashboard]);

  const activeAppId = useMemo(() => {
    const match = location.pathname.match(/^\/applications\/([^/]+)/);
    return match ? match[1] : null;
  }, [location.pathname]);

  const dockTagline = useMemo(() => {
    if (activeAppId) {
      const brand = getBrandTheme(activeAppId);
      return brand.dockTagline ?? brand.scriptTagline;
    }
    if (location.pathname.startsWith(PATHS.MONITORING)) {
      return "Real People\nReal Stories\nGreater Impact";
    }
    if (location.pathname.startsWith(PATHS.ORDERS)) {
      return "Good Orders\nBetter Business";
    }
    if (location.pathname.startsWith(PATHS.REVIEWS)) {
      return "Real People\nReal Stories\nGreater Impact";
    }
    return "Build\nConnect\nScale\nTogether";
  }, [activeAppId, location.pathname]);

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <footer className="no-print cc-container mt-6 pb-5">
      <div className="cc-glass flex items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-lg shadow-slate-900/5">
        {/* Left All Applications Anchor */}
        <button
          type="button"
          onClick={() => navigate(PATHS.APPLICATIONS)}
          className="flex shrink-0 items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-slate-100/80"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <LayoutGrid size={19} />
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-bold text-slate-900">Applications</div>
            <div className="text-[11px] font-medium text-slate-500">
              {ORDERED_BRAND_IDS.length} Applications
            </div>
          </div>
        </button>

        {/* Left Arrow */}
        <button
          type="button"
          onClick={() => scrollBy(-260)}
          aria-label="Scroll applications left"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <ChevronLeft size={16} />
        </button>

        {/* 12 Brand Tiles Strip */}
        <div
          ref={scrollRef}
          className="scrollbar-none flex min-w-0 flex-1 items-center justify-between gap-1.5 overflow-x-auto px-1 py-0.5"
        >
          {ORDERED_BRAND_IDS.map((appId) => {
            const brand = getBrandTheme(appId);
            const status = statusByApp.get(appId);

            return (
              <NavLink
                key={appId}
                to={`${PATHS.APPLICATIONS}/${appId}`}
                onMouseEnter={() => prefetchApplication(queryClient, appId)}
                onFocus={() => prefetchApplication(queryClient, appId)}
                className={({ isActive }) =>
                  `group flex min-w-[74px] shrink-0 flex-col items-center gap-1.5 rounded-xl px-2 py-1.5 text-center transition-all ${
                    isActive
                      ? "bg-white shadow-md ring-1 ring-slate-200/90 -translate-y-0.5"
                      : "hover:bg-white/70 hover:-translate-y-0.5"
                  }`
                }
              >
                <BrandTile
                  appId={appId}
                  size="md"
                  status={status}
                  className="group-hover:scale-105"
                />
                <span className="max-w-[76px] truncate text-[11px] font-semibold text-slate-700 group-hover:text-slate-950">
                  {brand.name}
                </span>
              </NavLink>
            );
          })}
        </div>

        {/* Right Arrow */}
        <button
          type="button"
          onClick={() => scrollBy(260)}
          aria-label="Scroll applications right"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <ChevronRight size={16} />
        </button>

        {/* Right Cursive Script Tagline */}
        <div className="hidden shrink-0 border-l border-slate-200/70 pl-4 pr-1 xl:block">
          <p className="font-script -rotate-3 whitespace-pre-line text-center text-base font-bold leading-[1.05] text-[#0F2D6B]">
            {dockTagline}
          </p>
        </div>
      </div>
    </footer>
  );
}

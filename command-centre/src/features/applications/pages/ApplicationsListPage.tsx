import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Compass,
  LayoutGrid,
  Package,
  Search,
  Server,
  ShoppingCart,
} from "lucide-react";

import EmptyState from "@/components/shared/state/EmptyState";
import BannerArt from "@/components/shared/BannerArt";
import BrandTile from "@/components/shared/brand/BrandTile";
import { getStatValue } from "@/features/applications/api/stats.api";
import { useBffDashboard } from "@/features/bff/hooks/useBffDashboard";
import {
  CORE_GROUP_THEMES,
  type CoreGroupKey,
  getBrandTheme,
  filterBrandIds,
} from "@/lib/brand-theme.config";

import {
  APPLICATION_CONFIG,
  type ApplicationId,
} from "../config/application.config";
import { prefetchApplication } from "../utils/prefetch-application";

function getPrimaryCountLabel(
  appId: string,
  stats: Record<string, unknown> | null | undefined,
): string | null {
  if (!stats) return null;
  const candidates: Array<[string, string]> = [
    ["products.total", "products"],
    ["properties.total", "properties"],
    ["threads.total", "threads"],
    ["employees.total", "employees"],
    ["posts.total", "posts"],
    ["books.total", "books"],
  ];
  for (const [path, unit] of candidates) {
    const val = getStatValue(stats, path);
    if (typeof val === "number") return `${val.toLocaleString()} ${unit}`;
  }
  return appId ? null : null;
}

export default function ApplicationsListPage() {
  const queryClient = useQueryClient();
  const { data: dashboard } = useBffDashboard();

  const [coreFilter, setCoreFilter] = useState<"ALL" | CoreGroupKey>("ALL");
  const [search, setSearch] = useState("");

  const bffById = useMemo(
    () => new Map((dashboard?.applications ?? []).map((a) => [a.id, a])),
    [dashboard],
  );

  const visibleApps = useMemo(
    () => filterBrandIds(coreFilter, search),
    [coreFilter, search],
  );

  return (
    <div className="space-y-5">
      {/* HEADER BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image="applications" />

        <div className="relative flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#0F2D6B] text-white shadow-md shadow-[#0F2D6B]/25">
              <LayoutGrid size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Applications
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Unified directory of all 12 ecosystem applications across Commerce Core, Operations Core, and Booking Core.
              </p>
            </div>
          </div>

          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-6 lg:flex">
            <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-none text-[#0F2D6B]">
              {"Stronger\nTogether"}
            </p>
            <div className="border-l border-white/30 pl-4 text-right text-[10px] font-bold tracking-wider text-white/95">
              <div>ONE GROUP</div>
              <div>ONE VISION</div>
              <div>ENDLESS IMPACT</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 CORE SUMMARY KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0F2D6B]">
            <LayoutGrid size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Total Ecosystem Brands
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {dashboard?.summary.applications ?? Object.keys(APPLICATION_CONFIG).length}{" "}
              <span className="text-xs font-semibold text-emerald-600">
                {dashboard?.summary.deployed ?? Object.values(APPLICATION_CONFIG).filter(({ app }) => app.url.trim()).length} Deployed
              </span>
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: CORE_GROUP_THEMES["commerce-core"].softBg,
              color: CORE_GROUP_THEMES["commerce-core"].color,
            }}
          >
            <ShoppingCart size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Commerce Core
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              5{" "}
              <span className="text-xs font-semibold text-slate-400">
                F&amp;B · Retail · B2B
              </span>
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: CORE_GROUP_THEMES["operations-core"].softBg,
              color: CORE_GROUP_THEMES["operations-core"].color,
            }}
          >
            <Server size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Operations Core
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              5{" "}
              <span className="text-xs font-semibold text-slate-400">
                HR · Social · Library · WMS
              </span>
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: CORE_GROUP_THEMES["booking-core"].softBg,
              color: CORE_GROUP_THEMES["booking-core"].color,
            }}
          >
            <Compass size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Booking &amp; Rental Core
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              2{" "}
              <span className="text-xs font-semibold text-slate-400">
                Hospitality & Outdoor Gear
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="cc-card flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "All Applications (12)", color: "#0F2D6B" },
              {
                key: "commerce-core",
                label: "Commerce Core (5)",
                color: CORE_GROUP_THEMES["commerce-core"].color,
              },
              {
                key: "operations-core",
                label: "Operations Core (5)",
                color: CORE_GROUP_THEMES["operations-core"].color,
              },
              {
                key: "booking-core",
                label: "Booking Core (2)",
                color: CORE_GROUP_THEMES["booking-core"].color,
              },
            ] as const
          ).map((pill) => {
            const active = coreFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                aria-pressed={active}
                onClick={() => setCoreFilter(pill.key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? "text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
                style={active ? { backgroundColor: pill.color } : undefined}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[220px]">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand or category..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none focus:border-[#0F2D6B]/40 focus:bg-white"
          />
        </div>
      </div>

      {visibleApps.length === 0 && (
        <EmptyState description="No applications match these filters." />
      )}
      {/* 12 APPLICATION CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleApps.map((appId) => {
          const brand = getBrandTheme(appId);
          const core = CORE_GROUP_THEMES[brand.coreGroup];
          const config = APPLICATION_CONFIG[appId as ApplicationId];
          const bff = bffById.get(appId);
          const isDeployed = Boolean(config.app.url?.trim());
          const isOnline = isDeployed && bff?.health?.status === "UP";
          const primaryCount = getPrimaryCountLabel(appId, bff?.stats);

          return (
            <Link
              key={appId}
              to={`/applications/${appId}`}
              onMouseEnter={() => prefetchApplication(queryClient, appId)}
              onFocus={() => prefetchApplication(queryClient, appId)}
              className="cc-card group flex flex-col justify-between overflow-hidden transition-all hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg"
            >
              <div>
                {/* Mini Brand Gradient Top Accent */}
                <div
                  className="h-2 w-full"
                  style={{ background: brand.bannerGradient }}
                />

                <div className="p-5 pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <BrandTile
                      appId={appId}
                      size="lg"
                      status={
                        !isDeployed
                          ? "not-deployed"
                          : isOnline
                            ? "online"
                            : "offline"
                      }
                    />

                    <div className="flex flex-col items-end gap-1">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: core.softBg,
                          color: core.color,
                        }}
                      >
                        {core.shortLabel}
                      </span>
                      {primaryCount && (
                        <span className="inline-flex items-center gap-1 font-data text-[11px] font-bold text-slate-600">
                          <Package size={11} className="text-slate-400" />
                          {primaryCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <h2 className="mt-3.5 text-base font-extrabold text-slate-900 group-hover:text-[#0F2D6B]">
                    {brand.name}
                  </h2>
                  <p
                    className="text-xs font-bold"
                    style={{ color: brand.accentDark }}
                  >
                    {brand.platformTitle}
                  </p>

                  <p className="mt-1.5 text-xs font-semibold text-slate-800">
                    {brand.headline}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                    {brand.subtitle}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {config.resources.slice(0, 4).map((res) => (
                      <span
                        key={res.key}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                      >
                        {res.label}
                      </span>
                    ))}
                    {config.resources.length > 4 && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                        +{config.resources.length - 4}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs font-bold">
                <span style={{ color: brand.color }}>
                  Open {brand.name} Workspace
                </span>
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-1"
                  style={{ color: brand.color }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

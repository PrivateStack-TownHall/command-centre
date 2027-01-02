import { useMemo, useState } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  Compass,
  Layers,
  Search,
} from "lucide-react";

import EmptyState from "@/components/shared/state/EmptyState";
import BannerArt from "@/components/shared/BannerArt";
import { useBffDashboard } from "@/features/bff/hooks/useBffDashboard";
import {
  CORE_GROUP_THEMES,
  type CoreGroupKey,
  filterBrandIds,
  ORDERED_BRAND_IDS,
} from "@/lib/brand-theme.config";
import { APPLICATIONS } from "@/lib/constants";

import BuildingInfoPanel from "../components/BuildingInfoPanel";
import CityMap from "../components/CityMap";

export default function EcosystemMapPage() {
  const { data: dashboard } = useBffDashboard();
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [coreFilter, setCoreFilter] = useState<"ALL" | CoreGroupKey>("ALL");
  const [search, setSearch] = useState("");

  const bffById = useMemo(
    () => new Map((dashboard?.applications ?? []).map((a) => [a.id, a])),
    [dashboard],
  );

  const orderedApps = useMemo(() => {
    const appById = new Map(APPLICATIONS.map((a) => [a.id, a]));
    return filterBrandIds(coreFilter, search).map((id) => appById.get(id)!);
  }, [coreFilter, search]);
  const visibleSelection = orderedApps.some((app) => app.id === selectedAppId)
    ? selectedAppId
    : null;

  const avgLatency = useMemo(() => {
    const vals = (dashboard?.applications ?? [])
      .map((a) => a.health?.latencyMs)
      .filter((v): v is number => typeof v === "number");
    return vals.length > 0
      ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length)
      : null;
  }, [dashboard]);

  const onlineCount = dashboard?.summary.online ?? 0;
  const deployedCount = dashboard?.summary.deployed ?? APPLICATIONS.filter((app) => app.url.trim()).length;

  return (
    <div className="space-y-5">
      {/* HEADER BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image="ecosystem" />

        <div className="relative flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#0F2D6B] text-white shadow-md shadow-[#0F2D6B]/25">
              <Compass size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Ecosystem Map
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Interactive architectural city map — click any district building to inspect live telemetry and open its workspace.
              </p>
            </div>
          </div>

          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-6 lg:flex">
            <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-none text-[#0F2D6B]">
              {"Build\nConnect\nScale\nTogether"}
            </p>
            <div className="border-l border-white/30 pl-4 text-right text-[10px] font-bold tracking-wider text-white/95">
              <div>ONE GROUP</div>
              <div>ONE VISION</div>
              <div>ENDLESS IMPACT</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 TOP KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <Building2 size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              District Buildings
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {ORDERED_BRAND_IDS.length}
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Live Services Online
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {onlineCount}{" "}
              <span className="text-sm font-semibold text-slate-400">
                / {deployedCount}
              </span>
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#8B5CF6]">
            <Layers size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Core Districts
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              3{" "}
              <span className="text-xs font-semibold text-slate-400">
                Commerce · Ops · Booking
              </span>
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Activity size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Avg. Probe Latency
            </div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {avgLatency !== null ? `${avgLatency} ms` : "Live"}
            </div>
          </div>
        </div>
      </div>

      {/* DISTRICT FILTER BAR */}
      <div className="cc-card flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "All Districts (12)", color: "#0F2D6B" },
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
            placeholder="Find building or brand..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none focus:border-[#0F2D6B]/40 focus:bg-white"
          />
        </div>
      </div>

      {/* CITY GRID + INSPECTOR DRAWER */}
      <div className="flex flex-col gap-5 xl:flex-row">
        <div className="@container min-w-0 flex-1 space-y-4">
          {orderedApps.length === 0 && (
            <EmptyState description="No buildings match these filters." />
          )}
          <CityMap
            applications={orderedApps}
            bffById={bffById}
            selectedAppId={visibleSelection}
            onSelectApp={(id) =>
              setSelectedAppId((prev) => (prev === id ? null : id))
            }
          />
        </div>

        <BuildingInfoPanel
          appId={visibleSelection}
          bffApp={visibleSelection ? bffById.get(visibleSelection) : undefined}
          onClose={() => setSelectedAppId(null)}
        />
      </div>
    </div>
  );
}

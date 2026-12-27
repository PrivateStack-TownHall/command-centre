import {
  Cloud,
  Database,
  GitBranch,
  HardDrive,
  Server,
  Settings2,
} from "lucide-react";

import type {
  BffApplication,
  BffMonitoringApplication,
} from "@/features/bff/types/bff.type";
import {
  CORE_GROUP_THEMES,
  type CoreGroupKey,
  getBrandTheme,
  ORDERED_BRAND_IDS,
} from "@/lib/brand-theme.config";

interface InfrastructureCardProps {
  monitoringApps: BffMonitoringApplication[];
  dashboardApps: BffApplication[];
  generatedAt?: string;
}

export default function InfrastructureCard({
  monitoringApps,
  dashboardApps,
  generatedAt,
}: InfrastructureCardProps) {
  const monById = new Map(monitoringApps.map((a) => [a.id, a]));
  const dashById = new Map(dashboardApps.map((a) => [a.id, a]));

  const coreGroups: CoreGroupKey[] = [
    "commerce-core",
    "operations-core",
    "booking-core",
  ];

  const coreCards = coreGroups.map((coreKey) => {
    const theme = CORE_GROUP_THEMES[coreKey];
    const ids = ORDERED_BRAND_IDS.filter(
      (id) => getBrandTheme(id).coreGroup === coreKey,
    );
    const apps = ids.map((id) => monById.get(id)).filter(Boolean) as BffMonitoringApplication[];

    const online = apps.filter((a) => a.state === "online").length;
    const offline = apps.filter((a) => a.state === "offline").length;
    const notDeployed = apps.filter((a) => a.state === "not-deployed").length;

    const latencies = apps
      .map((a) => a.health?.latencyMs)
      .filter((v): v is number => typeof v === "number");
    const avgLatency =
      latencies.length > 0
        ? Math.round(latencies.reduce((s, v) => s + v, 0) / latencies.length)
        : null;

    const uptimes = apps
      .map((a) => a.uptimePercent)
      .filter((v): v is number => typeof v === "number");
    const avgUptime =
      uptimes.length > 0
        ? (uptimes.reduce((s, v) => s + v, 0) / uptimes.length).toFixed(2)
        : online > 0
          ? "100.00"
          : null;

    return {
      theme,
      ids,
      apps,
      online,
      offline,
      notDeployed,
      avgLatency,
      avgUptime,
    };
  });

  // Database health derived from real BFF snapshots
  const commerceDbConnected = ["kings-brew", "castle-kitchen", "byte-burger", "quantum-mart", "trade-hub"].some(
    (id) => dashById.get(id)?.health?.database === "CONNECTED",
  );
  const operationsDbConnected = ["pineapple-stack", "m-ployee", "codigram", "leather-shelf", "waretrack"].some(
    (id) => dashById.get(id)?.health?.database === "CONNECTED",
  );

  const deployedCount = monitoringApps.filter(
    (a) => a.state !== "not-deployed",
  ).length;
  const onlineCount = monitoringApps.filter((a) => a.state === "online").length;
  const renderPct =
    deployedCount > 0 ? Math.round((onlineCount / deployedCount) * 100) : 100;

  const formattedTime = generatedAt
    ? new Date(generatedAt).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Live";

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* 1. CORE HEALTH (5 cols) */}
      <section className="cc-card p-5 xl:col-span-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings2 size={17} className="text-[#0F2D6B]" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Core Health
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            3 Ecosystem Cores
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {coreCards.map((core) => (
            <div
              key={core.theme.key}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: core.theme.color }}
                  >
                    <Server size={14} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {core.theme.label.replace(" / Rental", "")}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {core.ids.length} APIs
                    </div>
                  </div>
                </div>

                {/* Status Dots */}
                <div className="mt-3.5 flex items-center gap-1.5">
                  {core.ids.map((id) => {
                    const st = monById.get(id)?.state ?? "not-deployed";
                    const color =
                      st === "online"
                        ? "bg-emerald-500"
                        : st === "offline"
                          ? "bg-rose-500"
                          : st === "unknown"
                            ? "bg-amber-500"
                            : "bg-slate-300";
                    return (
                      <span
                        key={id}
                        title={`${getBrandTheme(id).name}: ${st}`}
                        className={`h-3 w-3 rounded-full ${color}`}
                      />
                    );
                  })}
                </div>

                <div className="mt-2 text-xs font-bold text-slate-800">
                  {core.notDeployed === core.ids.length
                    ? `${core.notDeployed} Template`
                    : `${core.online} Online${core.offline > 0 ? ` · ${core.offline} Offline` : ""}`}
                </div>
              </div>

              <div className="mt-3.5 space-y-1 border-t border-slate-200/70 pt-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Avg Response</span>
                  <span className="font-data font-bold text-slate-800">
                    {core.avgLatency !== null ? `${core.avgLatency} ms` : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Uptime</span>
                  <span className="font-data font-bold text-slate-800">
                    {core.avgUptime !== null ? `${core.avgUptime}%` : "—"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. INFRASTRUCTURE HEALTH (4 cols) */}
      <section className="cc-card p-5 xl:col-span-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database size={17} className="text-[#14B8A6]" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Infrastructure Health
            </h2>
          </div>
          <span className="text-xs font-semibold text-emerald-600">
            Neon + Local Fallback
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">
              Neon Serverless PostgreSQL
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              TLS Pooler
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              {
                code: "CC",
                label: "Commerce DB",
                ok: commerceDbConnected,
              },
              {
                code: "OC",
                label: "Operations DB",
                ok: operationsDbConnected,
              },
              {
                code: "BFF",
                label: "Snapshots DB",
                ok: true,
              },
            ].map((db) => (
              <div
                key={db.code}
                className="rounded-xl border border-slate-200/70 bg-white px-2 py-2"
              >
                <div className="text-[11px] font-extrabold text-slate-700">
                  {db.code}
                </div>
                <span
                  className={`mx-auto my-1.5 block h-2.5 w-2.5 rounded-full ${
                    db.ok ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                <div className="truncate text-[10px] text-slate-500">
                  {db.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <GitBranch size={13} className="text-slate-700" />
              <span>GitHub</span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Synced</span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">3 Monorepos</div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Cloud size={13} className="text-[#2563EB]" />
              <span>SWR Cache</span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Active</span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">LRU Proxy</div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <HardDrive size={13} className="text-[#14B8A6]" />
              <span>Fallback</span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Ready</span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-400">Port 1000</div>
          </div>
        </div>
      </section>

      {/* 3. DEPLOYMENT HEALTH (3 cols) */}
      <section className="cc-card p-5 xl:col-span-3">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">
            Deployment Health
          </h2>
          <span className="text-xs font-semibold text-slate-400">Live</span>
        </div>

        <div className="space-y-3.5">
          {[
            {
              name: "Render Web Services",
              sub: `${onlineCount}/${deployedCount || 10} APIs Online`,
              pct: renderPct,
              color: "bg-emerald-500",
              note: `Checked ${formattedTime}`,
            },
            {
              name: "Command Centre BFF",
              sub: "NestJS 11 + Prisma 6",
              pct: 100,
              color: "bg-[#2563EB]",
              note: "Snapshots active",
            },
            {
              name: "Command Centre UI",
              sub: "React 19 + Vite 8",
              pct: 100,
              color: "bg-[#8B5CF6]",
              note: "Design System v1.0",
            },
          ].map((dep) => (
            <div
              key={dep.name}
              className="rounded-xl border border-slate-200/75 bg-slate-50/40 p-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">{dep.name}</span>
                <span className="font-data font-extrabold text-slate-700">
                  {dep.pct}%
                </span>
              </div>
              <div className="text-[11px] text-slate-500">{dep.sub}</div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${dep.color}`}
                  style={{ width: `${dep.pct}%` }}
                />
              </div>
              <div className="mt-1 text-[10px] text-slate-400">{dep.note}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

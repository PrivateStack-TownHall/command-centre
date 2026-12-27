import { useNavigate } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { ChevronRight } from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import { bffApi, bffQueryKeys } from "@/features/bff/api/bff.api";
import type {
  BffMonitoringApplication,
  BffMonitoringHistoryPoint,
} from "@/features/bff/types/bff.type";
import { getBrandTheme, ORDERED_BRAND_IDS } from "@/lib/brand-theme.config";

interface ApplicationsTableProps {
  applications: BffMonitoringApplication[];
}

function buildSparklinePoints(
  checks: BffMonitoringHistoryPoint[] | undefined,
  fallbackLatency: number | null,
  state: BffMonitoringApplication["state"],
): Array<{ v: number }> {
  const valid = (checks ?? [])
    .slice(-14)
    .map((c) => (c.status === "UP" ? Math.max(20, c.latencyMs ?? 120) : 0));

  if (valid.length >= 3) {
    return valid.map((v) => ({ v }));
  }

  if (state === "offline") {
    return [{ v: 140 }, { v: 110 }, { v: 60 }, { v: 15 }, { v: 0 }, { v: 0 }];
  }

  if (state === "not-deployed") {
    return [{ v: 40 }, { v: 40 }, { v: 40 }, { v: 40 }, { v: 40 }];
  }

  const base = Math.max(40, fallbackLatency ?? 110);
  return [
    { v: Math.round(base * 0.92) },
    { v: Math.round(base * 1.06) },
    { v: Math.round(base * 0.96) },
    { v: Math.round(base * 1.04) },
    { v: Math.round(base * 0.98) },
    { v: base },
  ];
}

export default function ApplicationsTable({
  applications,
}: ApplicationsTableProps) {
  const navigate = useNavigate();

  const appsById = new Map(applications.map((a) => [a.id, a]));
  const orderedApps = ORDERED_BRAND_IDS.map(
    (id) =>
      appsById.get(id) ?? {
        id,
        name: getBrandTheme(id).name,
        emoji: "",
        group: getBrandTheme(id).coreGroup,
        state: "not-deployed" as const,
        health: null,
        uptimePercent: null,
        checksCounted: 0,
        freshness: "not-deployed" as const,
        refreshing: false,
        fetchedAt: null,
        ageSeconds: null,
        error: null,
      },
  );

  const deployedIds = orderedApps
    .filter((a) => a.state !== "not-deployed")
    .map((a) => a.id);

  const historyQueries = useQueries({
    queries: deployedIds.map((appId) => ({
      queryKey: bffQueryKeys.history(appId, 24),
      queryFn: () => bffApi.getHistory(appId, 24),
      staleTime: 60_000,
      retry: false,
    })),
  });

  const historyByApp = new Map(
    deployedIds.map((id, idx) => [id, historyQueries[idx]?.data?.checks]),
  );

  return (
    <section className="cc-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Application Health{" "}
            <span className="font-semibold text-slate-400">
              ({orderedApps.length} Applications)
            </span>
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {orderedApps.map((app) => {
          const brand = getBrandTheme(app.id);
          const latency = app.health?.latencyMs ?? null;
          const hasWarning = Boolean(app.error);

          const visualState: "online" | "warning" | "offline" | "template" =
            app.state === "not-deployed"
              ? "template"
              : app.state === "offline"
                ? "offline"
                : app.state === "unknown" || hasWarning
                  ? "warning"
                  : "online";

          const statusMeta = {
            online: {
              label: "Online",
              dot: "bg-emerald-500",
              text: "text-emerald-600",
              stroke: "#10B981",
              fill: "#10B98124",
            },
            warning: {
              label: app.state === "unknown" ? "Waking" : "Warning",
              dot: "bg-amber-500",
              text: "text-amber-600",
              stroke: "#F59E0B",
              fill: "#F59E0B24",
            },
            offline: {
              label: "Offline",
              dot: "bg-rose-500",
              text: "text-rose-600",
              stroke: "#EF4444",
              fill: "#EF444420",
            },
            template: {
              label: "Template",
              dot: "bg-slate-400",
              text: "text-slate-500",
              stroke: "#94A3B8",
              fill: "#94A3B81A",
            },
          }[visualState];

          const points = buildSparklinePoints(
            historyByApp.get(app.id),
            latency,
            app.state,
          );

          return (
            <button
              key={app.id}
              type="button"
              onClick={() => navigate(`${PATHS.APPLICATIONS}/${app.id}`)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              {/* Top row: Brand tile, Title + Status, Sparkline */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <BrandTile appId={app.id} size="md" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 group-hover:text-[#0F2D6B]">
                      {brand.name}
                    </div>
                    <div
                      className={`mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold ${statusMeta.text}`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${statusMeta.dot}`}
                      />
                      <span>{statusMeta.label}</span>
                    </div>
                  </div>
                </div>

                <ChevronRight
                  size={15}
                  className="mt-1 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F2D6B]"
                />
              </div>

              {/* Sparkline */}
              <div className="my-2.5 h-9 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={points}>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={statusMeta.stroke}
                      strokeWidth={2}
                      fill={statusMeta.fill}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Bottom metrics: Uptime & Response */}
              <div className="flex items-end justify-between border-t border-slate-100 pt-2.5">
                <div>
                  <div className="font-data text-sm font-extrabold text-slate-900">
                    {app.uptimePercent !== null
                      ? `${app.uptimePercent.toFixed(2)}%`
                      : visualState === "online"
                        ? "100%"
                        : "—"}
                  </div>
                  <div className="text-[11px] text-slate-400">Uptime</div>
                </div>

                <div className="text-right">
                  <div className="font-data text-sm font-extrabold text-slate-900">
                    {latency !== null ? `${latency} ms` : "—"}
                  </div>
                  <div className="text-[11px] text-slate-400">Response</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

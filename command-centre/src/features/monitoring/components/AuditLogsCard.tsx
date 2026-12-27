import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import type {
  BffActivity,
  BffMonitoringApplication,
  WithApp,
} from "@/features/bff/types/bff.type";
import { timeAgo } from "@/features/reviews/utils/timeAgo";
import { getBrandTheme } from "@/lib/brand-theme.config";

interface AuditLogsCardProps {
  applications: BffMonitoringApplication[];
  activities: WithApp<BffActivity>[];
}

interface MonitoringAlert {
  appId: string;
  name: string;
  severity: "critical" | "warning";
  title: string;
  detail: string;
  time: string | null;
}

export default function AuditLogsCard({
  applications,
  activities,
}: AuditLogsCardProps) {
  const navigate = useNavigate();

  const alerts: MonitoringAlert[] = applications
    .filter((app) => app.state !== "not-deployed")
    .flatMap<MonitoringAlert>((app) => {
      if (app.state === "offline") {
        return [
          {
            appId: app.id,
            name: app.name,
            severity: "critical" as const,
            title: "Health check failed",
            detail: app.error ?? "API not responding",
            time: app.fetchedAt,
          },
        ];
      }
      if (app.error) {
        return [
          {
            appId: app.id,
            name: app.name,
            severity: "warning" as const,
            title: "Partial probe warning",
            detail: app.error,
            time: app.fetchedAt,
          },
        ];
      }
      return [];
    });

  return (
    <div className="flex flex-col gap-5">
      {/* Attention Required */}
      <section className="cc-card p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-500" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Attention Required
            </h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
            {alerts.length}
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-900">
                No Active Incidents
              </div>
              <div className="text-[11px] text-emerald-700">
                All deployed backends answered health probes within normal thresholds.
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {alerts.map((alert) => (
              <button
                key={`${alert.appId}-${alert.title}`}
                type="button"
                onClick={() => navigate(`${PATHS.APPLICATIONS}/${alert.appId}`)}
                className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3 text-left transition-colors ${
                  alert.severity === "critical"
                    ? "border-rose-200/80 bg-rose-50/50 hover:bg-rose-50"
                    : "border-amber-200/80 bg-amber-50/50 hover:bg-amber-50"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      alert.severity === "critical"
                        ? "bg-rose-500 text-white"
                        : "bg-amber-500 text-white"
                    }`}
                  >
                    {alert.severity === "critical" ? (
                      <XCircle size={15} />
                    ) : (
                      <AlertTriangle size={15} />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">
                      {alert.name}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        alert.severity === "critical"
                          ? "text-rose-600"
                          : "text-amber-700"
                      }`}
                    >
                      {alert.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {alert.detail}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {alert.time ? timeAgo(alert.time) : "now"}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="cc-card p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#2563EB]" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Recent Activity
            </h2>
          </div>
        </div>

        <div className="space-y-2.5">
          {activities.length > 0
            ? activities.slice(0, 5).map((act, idx) => {
                const brand = getBrandTheme(act.appId);
                return (
                  <button
                    key={`${act.appId}-${act.id ?? idx}`}
                    type="button"
                    onClick={() =>
                      navigate(`${PATHS.APPLICATIONS}/${act.appId}`)
                    }
                    className="flex w-full items-start justify-between gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <BrandTile appId={act.appId} size="xs" className="mt-0.5" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {brand.name}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {act.title || act.description || "Health check passed"}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {act.createdAt ? timeAgo(act.createdAt) : "recent"}
                    </span>
                  </button>
                );
              })
            : applications
                .filter((a) => a.state !== "not-deployed")
                .slice(0, 5)
                .map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 rounded-xl p-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <BrandTile appId={app.id} size="xs" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">
                          {app.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {app.state === "online"
                            ? "Health check passed"
                            : "Health check failed"}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {app.fetchedAt ? timeAgo(app.fetchedAt) : "—"}
                    </span>
                  </div>
                ))}
        </div>
      </section>
    </div>
  );
}

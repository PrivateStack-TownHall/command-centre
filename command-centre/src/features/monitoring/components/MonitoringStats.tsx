import { Activity, AlertTriangle, CheckCircle2, Layers, RefreshCw, XCircle } from "lucide-react";

interface MonitoringStatsProps {
  total: number;
  deployed: number;
  online: number;
  warning: number;
  offline: number;
  generatedAt?: string;
  autoRefresh: boolean;
  isSyncing: boolean;
  onToggleAutoRefresh: () => void;
  onRefreshNow: () => void;
}

export default function MonitoringStats({
  total,
  deployed,
  online,
  warning,
  offline,
  generatedAt,
  autoRefresh,
  isSyncing,
  onToggleAutoRefresh,
  onRefreshNow,
}: MonitoringStatsProps) {
  const denom = deployed || 1;
  const onlinePct = Math.round((online / denom) * 100);
  const warningPct = Math.round((warning / denom) * 100);
  const offlinePct = Math.round((offline / denom) * 100);
  const allOperational = offline === 0;

  const formattedTime = generatedAt
    ? new Date(generatedAt).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {/* Total Applications */}
      <div className="cc-card flex items-center gap-3.5 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
          <Layers size={21} />
        </div>
        <div>
          <div className="font-data text-2xl font-extrabold text-slate-900">
            {total}
          </div>
          <div className="text-xs font-bold text-slate-700">
            Total Applications
          </div>
          <div className="text-[11px] text-slate-400">
            {deployed} deployed · {Math.max(0, total - deployed)} template
          </div>
        </div>
      </div>

      {/* Online */}
      <div className="cc-card flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {online}
            </div>
            <div className="text-xs font-bold text-slate-700">Online</div>
            <div className="text-[11px] text-slate-400">
              {onlinePct}% of deployed
            </div>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-600">
          Healthy
        </span>
      </div>

      {/* Warning */}
      <div className="cc-card flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle size={21} />
          </div>
          <div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {warning}
            </div>
            <div className="text-xs font-bold text-slate-700">Warning</div>
            <div className="text-[11px] text-slate-400">
              {warningPct}% of deployed
            </div>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
          &gt;5s
        </span>
      </div>

      {/* Offline */}
      <div className="cc-card flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <XCircle size={21} />
          </div>
          <div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {offline}
            </div>
            <div className="text-xs font-bold text-slate-700">Offline</div>
            <div className="text-[11px] text-slate-400">
              {offlinePct}% of deployed
            </div>
          </div>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
            offline === 0
              ? "bg-emerald-50 text-emerald-600"
              : "bg-rose-50 text-rose-600"
          }`}
        >
          {offline === 0 ? "0 Down" : "Alert"}
        </span>
      </div>

      {/* Live Operational Status Card */}
      <div className="cc-card flex flex-col justify-between border-emerald-200/70 bg-gradient-to-br from-white to-emerald-50/40 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                allOperational ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span className="text-xs font-extrabold text-slate-900">
              {allOperational
                ? "All Systems Operational"
                : `${offline} Service Offline`}
            </span>
          </div>
          <button
            type="button"
            onClick={onRefreshNow}
            title="Trigger snapshot check now"
            className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-white hover:text-[#0F2D6B]"
          >
            <RefreshCw
              size={14}
              className={isSyncing ? "animate-spin text-[#2563EB]" : ""}
            />
          </button>
        </div>

        <div className="mt-1.5 text-[11px] text-slate-500">
          Last checked: <span className="font-data font-semibold">{formattedTime}</span>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
              autoRefresh ? "text-emerald-700" : "text-slate-400"
            }`}
          >
            <Activity size={12} />
            <span>
              {autoRefresh ? "Auto-refresh (30s) ON" : "Auto-refresh OFF"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

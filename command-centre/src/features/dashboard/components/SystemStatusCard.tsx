import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Database } from "lucide-react";

import type { BffApplication } from "@/features/bff/types/bff.type";

interface SystemStatusCardProps {
  applications: BffApplication[];
}

export default function SystemStatusCard({
  applications,
}: SystemStatusCardProps) {
  const total = applications.length || 12;

  let online = 0;
  let warning = 0;
  let offline = 0;
  let pending = 0;

  for (const app of applications) {
    if (!app.deployed) {
      pending += 1;
    } else if (app.health?.status === "UP") {
      const hasSectionErrors = Object.keys(app.errors ?? {}).length > 0;
      if (hasSectionErrors) {
        warning += 1;
      } else {
        online += 1;
      }
    } else {
      offline += 1;
    }
  }

  const allOperational = offline === 0;

  const segments = [
    { name: "Online", value: online, color: "#10B981" },
    { name: "Warning", value: warning, color: "#F59E0B" },
    { name: "Offline", value: offline, color: "#EF4444" },
    { name: "Template", value: pending, color: "#94A3B8" },
  ];

  const chartData = segments.filter((s) => s.value > 0);

  return (
    <section className="cc-card flex flex-col justify-center p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database size={16} className="text-[#0F2D6B]" />
          <h2 className="text-sm font-bold text-slate-900">System Status</h2>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            allOperational
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              allOperational ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          {allOperational ? "All Systems Operational" : `${offline} Offline`}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Donut Chart */}
        <div className="relative h-32 w-32 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData.length > 0 ? chartData : [{ name: "Pending", value: 1, color: "#CBD5E1" }]}
                dataKey="value"
                innerRadius={42}
                outerRadius={58}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {(chartData.length > 0 ? chartData : [{ name: "Pending", value: 1, color: "#CBD5E1" }]).map(
                  (entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ),
                )}
              </Pie>
              <Tooltip
                formatter={(val) => [`${String(val)} apps`, "Count"]}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #E2E8F0",
                  fontSize: "12px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-data text-2xl font-extrabold leading-none text-slate-900">
              {total}
            </span>
            <span className="mt-1 text-[10px] font-medium text-slate-500">
              Applications
            </span>
          </div>
        </div>

        {/* Legend Breakdown */}
        <div className="min-w-[116px] flex-1 space-y-2">
          {segments.map((seg) => {
            const pct = Math.round((seg.value / total) * 100);
            return (
              <div
                key={seg.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-data font-bold text-slate-800">
                    {seg.value}
                  </span>
                  <span className="text-slate-500">{seg.name}</span>
                </div>
                <span className="font-data text-[11px] font-semibold text-slate-400">
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

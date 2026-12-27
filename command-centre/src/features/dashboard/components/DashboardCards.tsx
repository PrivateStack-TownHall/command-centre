import { useNavigate } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer } from "recharts";
import {
  Activity,
  ChevronRight,
  ShoppingCart,
  Star,
  Tag,
} from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import { getStatValue } from "@/features/applications/api/stats.api";
import type { BffDashboard } from "@/features/bff/types/bff.type";

interface DashboardCardsProps {
  dashboard: BffDashboard;
}

function sumPrimaryEntities(dashboard: BffDashboard): number {
  let total = 0;
  for (const app of dashboard.applications) {
    const s = app.stats ?? undefined;
    total +=
      getStatValue(s, "products.total") ??
      getStatValue(s, "threads.total") ??
      getStatValue(s, "employees.total") ??
      getStatValue(s, "posts.total") ??
      getStatValue(s, "books.total") ??
      0;
  }
  return total;
}

export default function DashboardCards({ dashboard }: DashboardCardsProps) {
  const navigate = useNavigate();

  const totalEntities = sumPrimaryEntities(dashboard);
  const totalOrders = dashboard.summary.orders.total;
  const totalReviews = dashboard.summary.reviews.total;
  const avgRating = dashboard.summary.reviews.averageRating;
  const deployed = dashboard.summary.deployed || 1;
  const healthPct = Math.round((dashboard.summary.online / deployed) * 100);

  // Per-app distribution bars give each sparkline real data shape
  const entityBars = dashboard.applications
    .filter((a) => a.deployed)
    .map((a) => ({
      v:
        getStatValue(a.stats ?? undefined, "products.total") ??
        getStatValue(a.stats ?? undefined, "threads.total") ??
        getStatValue(a.stats ?? undefined, "employees.total") ??
        getStatValue(a.stats ?? undefined, "posts.total") ??
        getStatValue(a.stats ?? undefined, "books.total") ??
        1,
    }));

  const orderBars = dashboard.applications
    .filter((a) => a.orders !== null)
    .map((a) => ({ v: Math.max(1, a.orders?.total ?? 0) }));

  const reviewBars = dashboard.applications
    .filter((a) => a.reviews !== null)
    .map((a) => ({ v: Math.max(1, a.reviews?.total ?? 0) }));

  const healthBars = dashboard.applications
    .filter((a) => a.deployed)
    .map((a) => ({
      v: a.health?.status === "UP" ? Math.max(20, 100 - Math.min(70, (a.health.latencyMs ?? 100) / 15)) : 12,
    }));

  const cards = [
    {
      label: "Products & Records",
      value: totalEntities.toLocaleString(),
      badge: `${dashboard.summary.deployed} Live APIs`,
      badgeColor: "text-emerald-600 bg-emerald-50",
      subtitle: "Across all connected cores",
      icon: Tag,
      iconBg: "bg-emerald-50 text-emerald-600",
      barColor: "#10B981",
      bars: entityBars.length > 0 ? entityBars : [{ v: 4 }, { v: 7 }, { v: 9 }],
      to: PATHS.APPLICATIONS,
    },
    {
      label: "Orders",
      value: totalOrders.toLocaleString(),
      badge: `${Object.values(dashboard.summary.orders.byStatus).reduce((a, b) => a + b, 0)} tracked`,
      badgeColor: "text-amber-700 bg-amber-50",
      subtitle: "Total customer orders",
      icon: ShoppingCart,
      iconBg: "bg-amber-50 text-amber-600",
      barColor: "#F59E0B",
      bars: orderBars.length > 0 ? orderBars : [{ v: 2 }, { v: 4 }, { v: 5 }],
      to: PATHS.ORDERS,
    },
    {
      label: "Reviews",
      value: totalReviews.toLocaleString(),
      badge: avgRating !== null ? `★ ${avgRating.toFixed(2)}` : "Live",
      badgeColor: "text-violet-700 bg-violet-50",
      subtitle:
        avgRating !== null
          ? `Average rating ${avgRating.toFixed(1)}/5`
          : "Customer feedback",
      icon: Star,
      iconBg: "bg-violet-50 text-violet-600",
      barColor: "#8B5CF6",
      bars: reviewBars.length > 0 ? reviewBars : [{ v: 3 }, { v: 6 }, { v: 8 }],
      to: PATHS.REVIEWS,
    },
    {
      label: "System Health",
      value: `${healthPct}%`,
      badge: `${dashboard.summary.online}/${dashboard.summary.deployed} Online`,
      badgeColor:
        healthPct >= 90
          ? "text-emerald-700 bg-emerald-50"
          : "text-amber-700 bg-amber-50",
      subtitle: "Overall ecosystem health",
      icon: Activity,
      iconBg: "bg-rose-50 text-rose-600",
      barColor: healthPct >= 90 ? "#10B981" : "#F43F5E",
      bars: healthBars.length > 0 ? healthBars : [{ v: 80 }, { v: 90 }, { v: 100 }],
      to: PATHS.MONITORING,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <button
            key={card.label}
            type="button"
            onClick={() => navigate(card.to)}
            className="cc-card group flex items-center justify-between gap-3 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.iconBg}`}
              >
                <Icon size={22} />
              </div>

              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-500">
                  {card.label}
                </span>

                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="font-data text-2xl font-extrabold tracking-tight text-slate-900">
                    {card.value}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${card.badgeColor}`}
                  >
                    {card.badge}
                  </span>
                </div>

                <p className="mt-1 truncate text-xs text-slate-400">
                  {card.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end justify-between self-stretch">
              <ChevronRight
                size={16}
                className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F2D6B]"
              />

              <div className="h-10 w-16">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={card.bars}>
                    <Bar
                      dataKey="v"
                      fill={card.barColor}
                      radius={[2, 2, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

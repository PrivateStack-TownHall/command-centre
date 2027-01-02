import { useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Boxes,
  Briefcase,
  Building,
  Building2,
  FolderKanban,
  Globe,
  Heart,
  Home,
  ImageIcon,
  MessageSquareText,
  MessagesSquare,
  Newspaper,
  Package,
  PenLine,
  Receipt,
  ShoppingCart,
  Star,
  Tags,
  UserCheck,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import { getStatValue } from "@/features/applications/api/stats.api";
import { CORE_GROUP_THEMES, getBrandTheme } from "@/lib/brand-theme.config";

import type { CommandCentreApplication } from "../types/command-centre.type";

interface ApplicationsOverviewProps {
  applications: CommandCentreApplication[];
}

interface MetricRow {
  label: string;
  icon: LucideIcon;
  colorClass: string;
  value: number;
}

const DOMAIN_METRICS: Record<
  string,
  Array<{ label: string; path: string; icon: LucideIcon; colorClass: string }>
> = {
  nomad: [
    { label: "Products", path: "products.total", icon: Package, colorClass: "text-emerald-600" },
  ],
  "medieval-airbnb": [
    { label: "Properties", path: "properties.total", icon: Home, colorClass: "text-amber-600" },
  ],
  "pineapple-stack": [
    { label: "Threads", path: "threads.total", icon: MessagesSquare, colorClass: "text-amber-600" },
    { label: "Comments", path: "comments.total", icon: MessageSquareText, colorClass: "text-violet-600" },
    { label: "Likes", path: "likes.total", icon: Heart, colorClass: "text-pink-600" },
    { label: "Stars", path: "stars.total", icon: Star, colorClass: "text-yellow-500" },
    { label: "Notifications", path: "notifications.total", icon: Bell, colorClass: "text-cyan-600" },
  ],
  codigram: [
    { label: "Posts", path: "posts.total", icon: Newspaper, colorClass: "text-pink-600" },
    { label: "Categories", path: "categories.total", icon: FolderKanban, colorClass: "text-violet-600" },
    { label: "Comments", path: "comments.total", icon: MessageSquareText, colorClass: "text-orange-600" },
    { label: "Likes", path: "likes.total", icon: Heart, colorClass: "text-rose-600" },
    { label: "Notifications", path: "notifications.total", icon: Bell, colorClass: "text-cyan-600" },
  ],
  "m-ployee": [
    { label: "Employees", path: "employees.total", icon: Users, colorClass: "text-indigo-600" },
    { label: "Dependents", path: "dependents.total", icon: UserCheck, colorClass: "text-emerald-600" },
    { label: "Departments", path: "departments.total", icon: Building, colorClass: "text-violet-600" },
    { label: "Jobs", path: "jobs.total", icon: Briefcase, colorClass: "text-orange-600" },
    { label: "Regions", path: "regions.total", icon: Globe, colorClass: "text-cyan-600" },
  ],
  "leather-shelf": [
    { label: "Books", path: "books.total", icon: BookOpen, colorClass: "text-amber-700" },
    { label: "Authors", path: "authors.total", icon: PenLine, colorClass: "text-violet-600" },
    { label: "Publishers", path: "publishers.total", icon: Building2, colorClass: "text-emerald-600" },
    { label: "Genres", path: "genres.total", icon: Tags, colorClass: "text-pink-600" },
    { label: "Reviews", path: "reviews.total", icon: MessageSquareText, colorClass: "text-orange-600" },
  ],
  waretrack: [
    { label: "Products", path: "products.total", icon: Package, colorClass: "text-emerald-600" },
    { label: "Warehouses", path: "warehouses.total", icon: Warehouse, colorClass: "text-violet-600" },
    { label: "Stocks", path: "stocks.total", icon: Boxes, colorClass: "text-cyan-600" },
    { label: "Purchases", path: "purchases.total", icon: Receipt, colorClass: "text-orange-600" },
    { label: "Transfers", path: "transfers.total", icon: ArrowLeftRight, colorClass: "text-pink-600" },
  ],
};

function getAppMetricRows(app: CommandCentreApplication): MetricRow[] {
  const domainRows = DOMAIN_METRICS[app.id];
  if (domainRows) {
    const raw = app.rawStats ?? undefined;
    return domainRows.map((row) => ({
      label: row.label,
      icon: row.icon,
      colorClass: row.colorClass,
      value: getStatValue(raw, row.path) ?? 0,
    }));
  }

  return [
    { label: "Products", icon: Package, colorClass: "text-emerald-600", value: app.stats.products.total },
    { label: "Categories", icon: FolderKanban, colorClass: "text-violet-600", value: app.stats.categories.total },
    { label: "Images", icon: ImageIcon, colorClass: "text-pink-600", value: app.stats.images.total },
    { label: "Reviews", icon: MessageSquareText, colorClass: "text-orange-600", value: app.stats.reviews.total },
    { label: "Orders", icon: ShoppingCart, colorClass: "text-cyan-600", value: app.stats.orders.total },
  ];
}

function ApplicationsOverview({ applications }: ApplicationsOverviewProps) {
  const navigate = useNavigate();
  const liveApps = applications.filter((app) => app.rawStats != null);

  return (
    <section className="cc-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Ecosystem Domain Metrics
          </h2>
          <p className="text-xs text-slate-500">
            Entity counts across {liveApps.length} applications.
          </p>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {liveApps.map((app) => {
          const metrics = getAppMetricRows(app);
          const brand = getBrandTheme(app.id);
          const core = CORE_GROUP_THEMES[brand.coreGroup];
          const isOnline = app.health.status === "UP";

          return (
            <button
              key={app.id}
              type="button"
              onClick={() => navigate(`${PATHS.APPLICATIONS}/${app.id}`)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md"
            >
              <div>
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrandTile
                      appId={app.id}
                      size="sm"
                      status={isOnline ? "online" : "offline"}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 group-hover:text-[#0F2D6B]">
                        {app.name}
                      </h3>
                      <span
                        className="inline-block rounded-full px-1.5 py-0.2 text-[10px] font-semibold"
                        style={{
                          backgroundColor: core.softBg,
                          color: core.color,
                        }}
                      >
                        {core.shortLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {metrics.map((metric) => {
                    const Icon = metric.icon;
                    return (
                      <div
                        key={metric.label}
                        className="flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 text-slate-600">
                          <Icon className={`h-3.5 w-3.5 ${metric.colorClass}`} />
                          <span>{metric.label}</span>
                        </div>

                        <span className="font-data font-bold text-slate-900">
                          {metric.value.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
                <span
                  className={
                    app.monitoring.database.status === "CONNECTED"
                      ? "font-semibold text-emerald-600"
                      : "font-semibold text-slate-400"
                  }
                >
                  DB {app.monitoring.database.status}
                </span>
                <span className="font-data">
                  {app.monitoring.database.latency > 0
                    ? `${app.monitoring.database.latency} ms`
                    : "—"}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default ApplicationsOverview;

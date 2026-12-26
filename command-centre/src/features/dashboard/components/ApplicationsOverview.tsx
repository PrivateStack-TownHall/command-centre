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

import { getStatValue } from "@/features/applications/api/stats.api";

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
  return (
    <div
      className="
        rounded-xl
        border
        border-slate-200
        bg-white
        p-6
        shadow-sm
      "
    >
      <div className="mb-6">
        <h2 className="text-lg font-semibold">Applications Overview</h2>

        <p className="text-sm text-slate-500">
          Current statistics across all connected applications.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {applications.map((app) => {
          const metrics = getAppMetricRows(app);

          return (
            <div
              key={app.id}
              className="
                rounded-xl
                border
                border-slate-200
                bg-white
                p-5
                transition-all
                hover:-translate-y-1
                hover:shadow-md
              "
            >
              <div className="mb-5 flex items-center gap-3">
                <div
                  className="
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-xl
                    bg-slate-100
                    text-2xl
                  "
                >
                  {app.emoji}
                </div>

                <div>
                  <h3 className="font-semibold">{app.name}</h3>

                  <p className="text-xs text-slate-500">{app.health.status}</p>
                </div>
              </div>

              <div className="space-y-3">
                {metrics.map((metric) => {
                  const Icon = metric.icon;
                  return (
                    <div
                      key={metric.label}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={`h-4 w-4 ${metric.colorClass}`} />
                        {metric.label}
                      </div>

                      <span className="font-semibold">{metric.value}</span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 border-t pt-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Database</span>

                  <span
                    className={
                      app.monitoring.database.status === "CONNECTED"
                        ? "font-medium text-emerald-600"
                        : "font-medium text-red-600"
                    }
                  >
                    {app.monitoring.database.status}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Latency</span>

                  <span>{app.monitoring.database.latency} ms</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ApplicationsOverview;

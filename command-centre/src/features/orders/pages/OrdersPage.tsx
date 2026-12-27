import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Kanban,
  List,
  Package,
  Search,
  ShoppingCart,
  XCircle,
} from "lucide-react";

import { buildOrderDetailPath } from "@/app/routes/paths";
import BannerArt from "@/components/shared/BannerArt";
import BrandTile from "@/components/shared/brand/BrandTile";
import Loading from "@/components/shared/Loading";
import EmptyState from "@/components/shared/state/EmptyState";
import ApplicationLoadStatus from "@/features/applications/components/ApplicationLoadStatus";
import { timeAgo } from "@/features/reviews/utils/timeAgo";
import { getBrandTheme } from "@/lib/brand-theme.config";
import { downloadCsv } from "@/lib/export-csv";

import { ORDER_APPLICATIONS } from "../config/order.config";
import { useOrders } from "../hooks/useOrders";
import { type AppOrder, orderKey } from "../types/order.type";

type OrdersViewMode = "overview" | "list" | "analytics";

const KANBAN_COLUMNS = [
  {
    status: "PENDING",
    label: "New / Pending",
    headerBg: "bg-blue-50/80 text-blue-700 border-blue-200/70",
    dot: "bg-blue-500",
    color: "#3B82F6",
  },
  {
    status: "PAID",
    label: "Paid",
    headerBg: "bg-emerald-50/80 text-emerald-700 border-emerald-200/70",
    dot: "bg-emerald-500",
    color: "#10B981",
  },
  {
    status: "PROCESSING",
    label: "Processing",
    headerBg: "bg-violet-50/80 text-violet-700 border-violet-200/70",
    dot: "bg-violet-500",
    color: "#8B5CF6",
  },
  {
    status: "COMPLETED",
    label: "Completed",
    headerBg: "bg-teal-50/80 text-teal-700 border-teal-200/70",
    dot: "bg-teal-500",
    color: "#14B8A6",
  },
  {
    status: "CANCELLED",
    label: "Cancelled",
    headerBg: "bg-rose-50/80 text-rose-700 border-rose-200/70",
    dot: "bg-rose-500",
    color: "#EF4444",
  },
] as const;

const STATUS_PILL: Record<string, string> = {
  PENDING: "bg-blue-50 text-blue-700 border-blue-200/80",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  PROCESSING: "bg-violet-50 text-violet-700 border-violet-200/80",
  COMPLETED: "bg-teal-50 text-teal-700 border-teal-200/80",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200/80",
};

function formatRupiah(amount: string | number | null | undefined): string {
  const num = Number(amount ?? 0);
  return `Rp ${ (Number.isFinite(num) ? num : 0).toLocaleString("id-ID") }`;
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const { data: orders, isLoading, statuses, retryFailed } = useOrders();

  const [viewMode, setViewMode] = useState<OrdersViewMode>("overview");
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [requestedPage, setPage] = useState(1);
  const pageSize = 10;

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (brandFilter !== "ALL" && order.appId !== brandFilter) return false;
        if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
        if (!q) return true;
        return [
          `#${order.orderNumber || order.id}`,
          order.user?.fullName,
          order.user?.email,
          order.appName,
          order.appId,
          ...(order.items ?? []).map((item) => item.productName || item.product?.name),
        ].some((value) => value?.toLowerCase().includes(q));
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }, [orders, brandFilter, statusFilter, search]);

  const metrics = useMemo(() => {
    const total = filteredOrders.length;
    const revenue = filteredOrders.reduce(
      (sum, o) => sum + (Number(o.totalAmount) || 0),
      0,
    );
    const avgValue = total > 0 ? Math.round(revenue / total) : 0;
    const paidOrCompleted = filteredOrders.filter(
      (o) => o.status === "PAID" || o.status === "COMPLETED",
    ).length;
    const paidRate = total > 0 ? Math.round((paidOrCompleted / total) * 100) : 0;
    const cancelled = filteredOrders.filter(
      (o) => o.status === "CANCELLED",
    ).length;

    return { total, revenue, avgValue, paidRate, cancelled };
  }, [filteredOrders]);

  const topProducts = useMemo(() => {
    const map = new Map<
      string,
      { name: string; appId: string; units: number; revenue: number }
    >();
    for (const order of filteredOrders) {
      for (const item of order.items ?? []) {
        const key = `${order.appId}:${item.productName}`;
        const existing = map.get(key) ?? {
          name: item.productName,
          appId: order.appId,
          units: 0,
          revenue: 0,
        };
        existing.units += Number(item.quantity) || 0;
        existing.revenue += Number(item.subtotal) || 0;
        map.set(key, existing);
      }
    }
    return [...map.values()]
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredOrders]);

  const revenueByBrand = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; count: number; color: string }>();
    for (const order of filteredOrders) {
      const brand = getBrandTheme(order.appId);
      const cur = map.get(order.appId) ?? {
        name: brand.name,
        revenue: 0,
        count: 0,
        color: brand.color,
      };
      cur.revenue += Number(order.totalAmount) || 0;
      cur.count += 1;
      map.set(order.appId, cur);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [filteredOrders]);

  const handleExportCsv = () => {
    downloadCsv(
      "command-centre-orders.csv",
      [
        "Order Number",
        "Brand",
        "Customer",
        "Email",
        "Items Count",
        "Total Amount (IDR)",
        "Status",
        "Payment Method",
        "Created At",
      ],
      filteredOrders.map((o) => [
        o.orderNumber,
        o.appName,
        o.user?.fullName ?? "",
        o.user?.email ?? "",
        o.items?.length ?? 0,
        Number(o.totalAmount) || 0,
        o.status,
        o.payments?.[0]?.method ?? "",
        o.createdAt,
      ]),
    );
  };

  const openDetail = (order: AppOrder) => {
    navigate(buildOrderDetailPath(order.appId, order.orderNumber || order.id));
  };

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  return (
    <div className="space-y-5">
      {/* HEADER BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image="orders" lightEdge />

        <div className="relative flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#6F4528] text-white shadow-md shadow-[#6F4528]/25">
              <ShoppingCart size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Orders
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Manage and track all customer transactions across your commerce brands.
              </p>
            </div>
          </div>

          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-6 lg:flex">
            <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-none text-[#6F4528]">
              {"Good Orders\nBetter Business"}
            </p>
            <div className="border-l border-[#6F4528]/20 pl-4 text-right text-[10px] font-extrabold tracking-wider text-slate-700">
              <div>ONE GROUP</div>
              <div>ONE VISION</div>
              <div>ENDLESS IMPACT</div>
            </div>
          </div>
        </div>
      </section>

      {/* 5 KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <ShoppingCart size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Orders</div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {metrics.total.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <DollarSign size={20} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-500">Total Revenue</div>
            <div className="font-data truncate text-xl font-extrabold text-slate-900">
              {formatRupiah(metrics.revenue)}
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#8B5CF6]">
            <Package size={20} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-500">Avg. Order Value</div>
            <div className="font-data truncate text-xl font-extrabold text-slate-900">
              {formatRupiah(metrics.avgValue)}
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Clock size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Paid &amp; Fulfilled</div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {metrics.paidRate}%
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <XCircle size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Cancelled Orders</div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {metrics.cancelled}
            </div>
          </div>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="cc-card flex flex-col justify-between gap-3 p-3.5 lg:flex-row lg:items-center">
        {/* View Switcher */}
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          {[
            { id: "overview" as const, label: "Overview", icon: Kanban },
            { id: "list" as const, label: "List", icon: List },
            { id: "analytics" as const, label: "Analytics", icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? "bg-[#6F4528] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Filters & Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[210px] flex-1 sm:flex-initial">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search orders, customer, item..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-[#0F2D6B]/40 focus:bg-white"
            />
          </div>

          <select
            aria-label="Brand"
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#0F2D6B]/40"
          >
            <option value="ALL">All Brands</option>
            {ORDER_APPLICATIONS.map((app) => (
              <option key={app.id} value={app.id} disabled={app.status !== "available"}>
                {app.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Order status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#0F2D6B]/40"
          >
            <option value="ALL">All Status</option>
            {KANBAN_COLUMNS.map((col) => (
              <option key={col.status} value={col.status}>
                {col.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <ApplicationLoadStatus statuses={statuses} onRetry={retryFailed} />

      {isLoading && orders.length === 0 ? (
        <Loading label="Fetching ecosystem orders..." />
      ) : filteredOrders.length === 0 ? (
        <EmptyState description="No orders match the active filters." />
      ) : (
        <>
          {/* VIEW 1: KANBAN OVERVIEW */}
          {viewMode === "overview" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
              {KANBAN_COLUMNS.map((col) => {
                const colOrders = filteredOrders.filter(
                  (o) => o.status === col.status,
                );
                return (
                  <div
                    key={col.status}
                    className="flex flex-col rounded-2xl border border-slate-200/85 bg-white/75 p-3"
                  >
                    <div
                      className={`mb-3 flex items-center justify-between rounded-xl border px-3 py-2 ${col.headerBg}`}
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                        <span>{col.label}</span>
                      </div>
                      <span className="rounded-md bg-white/90 px-2 py-0.5 font-data text-xs font-extrabold shadow-2xs">
                        {colOrders.length}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {colOrders.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                          No {col.label.toLowerCase()} orders
                        </div>
                      ) : (
                        colOrders.slice(0, 6).map((order) => {
                          const brand = getBrandTheme(order.appId);
                          const firstItem = order.items?.[0];
                          return (
                            <button
                              key={orderKey(order)}
                              type="button"
                              onClick={() => openDetail(order)}
                              className="group w-full rounded-xl border border-slate-200/90 bg-white p-3.5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-data text-xs font-extrabold text-slate-900 group-hover:text-[#0F2D6B]">
                                  #{order.orderNumber}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {timeAgo(order.createdAt)}
                                </span>
                              </div>

                              <div className="mt-1 text-xs font-semibold text-slate-700">
                                {order.user?.fullName ?? "Customer"}
                              </div>

                              {firstItem && (
                                <div className="mt-0.5 truncate text-[11px] text-slate-400">
                                  {firstItem.productName}
                                  {(order.items?.length ?? 0) > 1
                                    ? ` +${(order.items?.length ?? 1) - 1} more`
                                    : ` × ${firstItem.quantity}`}
                                </div>
                              )}

                              <div className="mt-2 font-data text-sm font-extrabold text-slate-900">
                                {formatRupiah(order.totalAmount)}
                              </div>

                              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                                <div className="flex items-center gap-1.5">
                                  <BrandTile appId={order.appId} size="xs" />
                                  <span className="text-[11px] font-semibold text-slate-600">
                                    {brand.name}
                                  </span>
                                </div>
                                <ArrowRight
                                  size={13}
                                  className="text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F2D6B]"
                                />
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* VIEW 2: FULL LIST TABLE */}
          {viewMode === "list" && (
            <section className="cc-card overflow-hidden p-5">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pr-3">Order ID</th>
                      <th className="pb-3 pr-3">Customer</th>
                      <th className="pb-3 pr-3">Brand</th>
                      <th className="pb-3 pr-3">Items</th>
                      <th className="pb-3 pr-3">Total</th>
                      <th className="pb-3 pr-3">Payment</th>
                      <th className="pb-3 pr-3">Status</th>
                      <th className="pb-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedOrders.map((order) => {
                      const brand = getBrandTheme(order.appId);
                      const pill =
                        STATUS_PILL[order.status] ??
                        "bg-slate-100 text-slate-700 border-slate-200";
                      return (
                        <tr
                          key={orderKey(order)}
                          onClick={() => openDetail(order)}
                          className="cursor-pointer transition-colors hover:bg-slate-50"
                        >
                          <td className="py-3 pr-3 font-data text-xs font-extrabold text-[#0F2D6B]">
                            #{order.orderNumber}
                          </td>
                          <td className="py-3 pr-3">
                            <div className="text-xs font-bold text-slate-800">
                              {order.user?.fullName ?? "Customer"}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {order.user?.email ?? ""}
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2">
                              <BrandTile appId={order.appId} size="xs" />
                              <span className="text-xs font-semibold text-slate-700">
                                {brand.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-600">
                            {order.items?.length ?? 0} item(s)
                          </td>
                          <td className="py-3 pr-3 font-data text-xs font-extrabold text-slate-900">
                            {formatRupiah(order.totalAmount)}
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-600">
                            {order.payments?.[0]?.method ?? "—"}
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${pill}`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="py-3 text-xs text-slate-500">
                            {new Date(order.createdAt).toLocaleString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>
                    Page {page} of {totalPages} ({filteredOrders.length} orders)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage(page - 1)}
                      className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage(page + 1)}
                      className="rounded-lg border border-slate-200 px-3 py-1 font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* VIEW 3: ANALYTICS CHARTS */}
          {viewMode === "analytics" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section className="cc-card p-5 lg:col-span-8">
                <h2 className="mb-4 text-sm font-extrabold text-slate-900">
                  Revenue by Brand (IDR)
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueByBrand}>
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis
                        tickFormatter={(v: number) =>
                          `${Math.round(v / 1000).toLocaleString()}k`
                        }
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(v) => [formatRupiah(Number(v)), "Revenue"]}
                      />
                      <Bar dataKey="revenue" radius={[8, 8, 0, 0]}>
                        {revenueByBrand.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="cc-card p-5 lg:col-span-4">
                <h2 className="mb-4 text-sm font-extrabold text-slate-900">
                  Orders by Status
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={KANBAN_COLUMNS.map((c) => ({
                          name: c.label,
                          value: filteredOrders.filter((o) => o.status === c.status).length,
                          color: c.color,
                        })).filter((d) => d.value > 0)}
                        dataKey="value"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {KANBAN_COLUMNS.map((c) => ({
                          name: c.label,
                          value: filteredOrders.filter((o) => o.status === c.status).length,
                          color: c.color,
                        }))
                          .filter((d) => d.value > 0)
                          .map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          )}

          {/* BOTTOM SPLIT: RECENT ORDERS + TOP PRODUCTS */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <section className="cc-card p-5 xl:col-span-8">
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Recent Orders
                </h2>
                {viewMode !== "list" && (
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    <span>Open Full List</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-2.5 pr-3">Order ID</th>
                      <th className="pb-2.5 pr-3">Customer</th>
                      <th className="pb-2.5 pr-3">Brand</th>
                      <th className="pb-2.5 pr-3">Items</th>
                      <th className="pb-2.5 pr-3">Total</th>
                      <th className="pb-2.5 pr-3">Status</th>
                      <th className="pb-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/80">
                    {filteredOrders.slice(0, 5).map((order) => {
                      const brand = getBrandTheme(order.appId);
                      const pill =
                        STATUS_PILL[order.status] ??
                        "bg-slate-100 text-slate-700 border-slate-200";
                      return (
                        <tr
                          key={`recent-${orderKey(order)}`}
                          onClick={() => openDetail(order)}
                          className="cursor-pointer transition-colors hover:bg-slate-50"
                        >
                          <td className="py-2.5 pr-3 font-data text-xs font-bold text-[#0F2D6B]">
                            #{order.orderNumber}
                          </td>
                          <td className="py-2.5 pr-3 text-xs font-semibold text-slate-700">
                            {order.user?.fullName ?? "Customer"}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2">
                              <BrandTile appId={order.appId} size="xs" />
                              <span className="text-xs font-semibold text-slate-700">
                                {brand.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 text-xs text-slate-500">
                            {order.items?.length ?? 0} items
                          </td>
                          <td className="py-2.5 pr-3 font-data text-xs font-extrabold text-slate-900">
                            {formatRupiah(order.totalAmount)}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${pill}`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="py-2.5 text-xs text-slate-400">
                            {new Date(order.createdAt).toLocaleDateString(
                              "en-GB",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Top Products by Orders */}
            <section className="cc-card p-5 xl:col-span-4">
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Top Products by Orders
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                  <CheckCircle2 size={12} />
                  Live Items
                </span>
              </div>

              {topProducts.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  No line items available.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {topProducts.map((prod, idx) => {
                    const brand = getBrandTheme(prod.appId);
                    return (
                      <div
                        key={`${prod.appId}-${prod.name}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F2D6B]/10 font-data text-xs font-extrabold text-[#0F2D6B]">
                            {idx + 1}
                          </span>
                          <BrandTile appId={prod.appId} size="xs" />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-slate-900">
                              {prod.name}
                            </div>
                            <div className="truncate text-[11px] text-slate-400">
                              {brand.name} · {formatRupiah(prod.revenue)}
                            </div>
                          </div>
                        </div>

                        <span className="shrink-0 font-data text-xs font-extrabold text-[#2563EB]">
                          {prod.units} sold
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ChevronRight, ShoppingCart } from "lucide-react";

import { buildOrderDetailPath, PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import type { BffOrder, WithApp } from "@/features/bff/types/bff.type";
import { getBrandTheme } from "@/lib/brand-theme.config";

import FeedPagination from "./FeedPagination";
import { useFeedPage } from "./useFeedPage";

interface RecentOrdersProps {
  orders: WithApp<BffOrder>[];
}

const STATUS_BADGE: Record<string, { bg: string; dot: string; label: string }> = {
  PAID: {
    bg: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    dot: "bg-emerald-500",
    label: "Paid",
  },
  COMPLETED: {
    bg: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    dot: "bg-emerald-500",
    label: "Completed",
  },
  PROCESSING: {
    bg: "bg-blue-50 text-blue-700 border-blue-200/70",
    dot: "bg-blue-500",
    label: "Processing",
  },
  PENDING: {
    bg: "bg-amber-50 text-amber-700 border-amber-200/70",
    dot: "bg-amber-500",
    label: "Pending",
  },
  CANCELLED: {
    bg: "bg-rose-50 text-rose-700 border-rose-200/70",
    dot: "bg-rose-500",
    label: "Cancelled",
  },
};

function formatShortTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export default function RecentOrders({ orders }: RecentOrdersProps) {
  const navigate = useNavigate();
  const { rows, pagination } = useFeedPage(orders, 5);

  return (
    <section className="cc-card flex h-full min-w-0 flex-col p-3 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
            <ShoppingCart size={16} />
          </div>
          <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
        </div>

        <Link
          to={PATHS.ORDERS}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
        >
          <span>View All</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-12 text-sm text-slate-400">
          No customer orders recorded yet.
        </div>
      ) : (
        <div className="@container mb-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-2.5 pr-1.5 @min-[430px]:pr-3">Order</th>
                <th className="hidden pb-2.5 pr-1.5 @min-[430px]:pr-3 @min-[560px]:table-cell">Customer</th>
                <th className="pb-2.5 pr-1.5 @min-[430px]:pr-3"><span className="@min-[475px]:hidden">App</span><span className="hidden @min-[475px]:inline">Application</span></th>
                <th className="pb-2.5 pr-1.5 @min-[430px]:pr-3">Total</th>
                <th className="pb-2.5 pr-1.5 @min-[430px]:pr-3">Status</th>
                <th className="hidden pb-2.5 pr-2 @min-[430px]:table-cell">Date</th>
                <th className="hidden pb-2.5 @min-[430px]:table-cell" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/80">
              {rows.map((order) => {
                const brand = getBrandTheme(order.appId);
                const statusKey = (order.status ?? "PENDING").toUpperCase();
                const badge = STATUS_BADGE[statusKey] ?? {
                  bg: "bg-slate-100 text-slate-700 border-slate-200",
                  dot: "bg-slate-400",
                  label: order.status ?? "Unknown",
                };
                const customer = order.customerName ?? "Walk-in Customer";
                const date = formatShortTime(order.createdAt);
                const targetId = order.orderNumber ?? order.id ?? "";

                return (
                  <tr
                    key={`${order.appId}-${order.id ?? order.orderNumber}`}
                    onClick={() =>
                      targetId &&
                      navigate(buildOrderDetailPath(order.appId, targetId))
                    }
                    className="group h-16 cursor-pointer transition-colors hover:bg-slate-50/90"
                  >
                    <td className="py-2 pr-1.5 @min-[430px]:pr-3 font-data text-xs font-bold whitespace-nowrap text-slate-800">
                      #{order.orderNumber ?? order.id}
                      <div className="mt-0.5 max-w-28 truncate font-sans text-[11px] font-medium text-slate-500 @min-[560px]:hidden" title={customer}>
                        {customer}
                      </div>
                    </td>
                    <td className="hidden py-2 pr-1.5 @min-[430px]:pr-3 text-xs font-medium whitespace-nowrap text-slate-700 @min-[560px]:table-cell">
                      {customer}
                    </td>
                    <td className="py-2 pr-1.5 @min-[430px]:pr-3">
                      <div title={brand.name} className="flex items-center gap-2 whitespace-nowrap">
                        <BrandTile appId={order.appId} size="xs" />
                        <span className="sr-only text-xs font-semibold text-slate-700 @min-[475px]:not-sr-only">
                          {brand.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 pr-1.5 @min-[430px]:pr-3 font-data text-xs font-bold whitespace-nowrap text-slate-900">
                      Rp {Number(order.totalAmount ?? 0).toLocaleString("id-ID")}
                      <div className="mt-0.5 text-[11px] font-normal text-slate-500 @min-[430px]:hidden">{date}</div>
                    </td>
                    <td className="py-2 pr-1.5 @min-[430px]:pr-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-1.5 @min-[430px]:px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                    </td>
                    <td className="hidden py-2 pr-2 text-xs whitespace-nowrap text-slate-400 @min-[430px]:table-cell">
                      {date}
                    </td>
                    <td className="hidden py-2 text-right @min-[430px]:table-cell">
                      <ChevronRight
                        size={14}
                        className="inline text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F2D6B]"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <FeedPagination label="Recent Orders" {...pagination} />
    </section>
  );
}

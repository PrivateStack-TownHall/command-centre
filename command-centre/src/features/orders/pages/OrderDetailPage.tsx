import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Mail,
  Package,
  Printer,
  ShoppingCart,
  Store,
  User,
  Zap,
} from "lucide-react";

import { PATHS } from "@/app/routes/paths";
import BannerArt from "@/components/shared/BannerArt";
import BrandTile from "@/components/shared/brand/BrandTile";
import Loading from "@/components/shared/Loading";
import EmptyState from "@/components/shared/state/EmptyState";
import { getBrandTheme } from "@/lib/brand-theme.config";
import { APPLICATIONS } from "@/lib/constants";
import { downloadCsv } from "@/lib/export-csv";

import { useOrders } from "../hooks/useOrders";

const FLOW_STEPS = ["PENDING", "PAID", "PROCESSING", "COMPLETED"] as const;

function formatRupiah(amount: string | number | null | undefined): string {
  const num = Number(amount ?? 0);
  return `Rp ${(Number.isFinite(num) ? num : 0).toLocaleString("id-ID")}`;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function OrderDetailPage() {
  const { appId = "", orderId = "" } = useParams();
  const navigate = useNavigate();
  const { data: orders, isLoading } = useOrders();
  const [copied, setCopied] = useState(false);

  const decodedOrderId = decodeURIComponent(orderId);

  const order = useMemo(
    () =>
      orders.find(
        (item) =>
          item.appId === appId &&
          (String(item.orderNumber) === decodedOrderId ||
            String(item.id) === decodedOrderId),
      ),
    [orders, appId, decodedOrderId],
  );

  const customerStats = useMemo(() => {
    if (!order?.user?.email) return { count: 1, spent: Number(order?.totalAmount ?? 0) };
    const matching = orders.filter((o) => o.user?.email === order.user.email);
    return {
      count: matching.length || 1,
      spent: matching.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0),
    };
  }, [orders, order]);

  if (isLoading && !order) {
    return <Loading label="Loading order details..." />;
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(PATHS.ORDERS)}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={14} />
          <span>Back to Orders</span>
        </button>
        <EmptyState
          description={`Order "${decodedOrderId}" was not found in ${appId || "the ecosystem"}.`}
        />
      </div>
    );
  }

  const brand = getBrandTheme(order.appId);
  const appMeta = APPLICATIONS.find((a) => a.id === order.appId);
  const payment = order.payments?.[0];
  const histories = [...(order.histories ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const subtotal = (order.items ?? []).reduce(
    (s, it) => s + (Number(it.subtotal) || 0),
    0,
  );
  const totalAmount = Number(order.totalAmount) || subtotal;
  const activeStepIdx = FLOW_STEPS.indexOf(
    order.status as (typeof FLOW_STEPS)[number],
  );

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleExportOrder = () => {
    downloadCsv(
      `order-${order.orderNumber}.csv`,
      ["#", "Product Name", "Unit Price (IDR)", "Quantity", "Subtotal (IDR)"],
      (order.items ?? []).map((item, idx) => [
        idx + 1,
        item.productName,
        Number(item.price) || 0,
        item.quantity,
        Number(item.subtotal) || 0,
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* BREADCRUMB */}
      <nav className="no-print flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link to={PATHS.ORDERS} className="hover:text-[#0F2D6B] hover:underline">
          Orders
        </Link>
        <span>&gt;</span>
        <span className="text-slate-900">Order Detail</span>
      </nav>

      {/* BRANDED ORDER HERO HEADER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image={brand.id} />

        <div className="relative flex flex-col justify-between gap-4 px-6 py-5 sm:px-8 lg:flex-row lg:items-center">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(PATHS.ORDERS)}
                className="no-print inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
              >
                <ArrowLeft size={13} />
                <span>Back to Orders</span>
              </button>

              <h1 className="font-data text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                #{order.orderNumber}
              </h1>

              <button
                type="button"
                onClick={handleCopyId}
                title="Copy Order Number"
                className="no-print inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-emerald-600" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${
                  order.status === "CANCELLED"
                    ? "bg-rose-100 text-rose-700"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    order.status === "CANCELLED"
                      ? "bg-rose-500"
                      : "bg-emerald-500"
                  }`}
                />
                {order.status}
              </span>

              <Link
                to={`${PATHS.APPLICATIONS}/${order.appId}`}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1 font-bold text-slate-800 hover:bg-slate-50"
              >
                <BrandTile appId={order.appId} size="xs" />
                <span>{brand.name}</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/90 px-3 py-1 font-medium text-slate-600">
                <Calendar size={13} className="text-slate-400" />
                {new Date(order.createdAt).toLocaleString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          </div>

          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-5 lg:flex">
            <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-none text-[#0F2D6B]">
              {brand.scriptTagline}
            </p>
            <div className="flex items-center gap-2.5 rounded-2xl bg-black/25 px-4 py-2.5 text-white backdrop-blur-xs">
              <BrandTile appId={order.appId} size="sm" />
              <div>
                <div className="text-sm font-extrabold">{brand.name}</div>
                <div className="text-[11px] text-white/80">{brand.category}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT 9 COLS */}
        <div className="space-y-5 xl:col-span-9">
          {/* 3 INFO CARDS */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Customer Information */}
            <section className="cc-card flex flex-col justify-between p-5">
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <User size={16} className="text-[#0F2D6B]" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Customer Information
                  </h2>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-extrabold text-[#0F2D6B]">
                    {initialsOf(order.user?.fullName ?? "Customer")}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-slate-900">
                      {order.user?.fullName ?? "Walk-in Customer"}
                    </div>
                    <span className="mt-0.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      {order.user?.role ?? "CUSTOMER"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="shrink-0 text-slate-400" />
                    <span className="truncate">
                      {order.user?.email ?? "No email provided"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <div className="font-data text-sm font-extrabold text-slate-900">
                    {customerStats.count}
                  </div>
                  <div className="text-[10px] text-slate-500">Loaded Orders</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <div className="font-data truncate text-sm font-extrabold text-slate-900">
                    {formatRupiah(customerStats.spent)}
                  </div>
                  <div className="text-[10px] text-slate-500">Total Spent</div>
                </div>
              </div>
            </section>

            {/* Brand & Order Overview */}
            <section className="cc-card flex flex-col justify-between p-5">
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <Store size={16} className="text-[#0F2D6B]" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Fulfillment &amp; Brand
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <BrandTile appId={order.appId} size="md" />
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {brand.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {brand.platformTitle}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Line Items</span>
                    <span className="font-data font-bold text-slate-800">
                      {order.items?.length ?? 0} product(s)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Total Quantity</span>
                    <span className="font-data font-bold text-slate-800">
                      {(order.items ?? []).reduce(
                        (s, it) => s + (Number(it.quantity) || 0),
                        0,
                      )}{" "}
                      unit(s)
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-2.5 text-xs">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                <div>
                  <div className="font-bold text-emerald-900">
                    Verified Ecosystem Record
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    Synced from {brand.name} Neon DB
                  </div>
                </div>
              </div>
            </section>

            {/* Payment Information */}
            <section className="cc-card flex flex-col justify-between p-5">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard size={16} className="text-[#0F2D6B]" />
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Payment Information
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      payment?.status === "SUCCESS"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {payment?.status ?? order.status}
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Payment Method</span>
                    <span className="font-bold text-slate-900">
                      {payment?.method?.replace(/_/g, " ") ?? "Direct Checkout"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Payment ID</span>
                    <span className="font-data font-semibold text-slate-700">
                      {payment ? `PAY-${payment.id}` : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Paid At</span>
                    <span className="text-slate-700">
                      {payment?.paidAt
                        ? new Date(payment.paidAt).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Total Paid</div>
                <div className="font-data text-lg font-extrabold text-slate-950">
                  {formatRupiah(payment?.amount ?? order.totalAmount)}
                </div>
              </div>
            </section>
          </div>

          {/* ORDER ITEMS + ORDER TIMELINE */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Order Items Table */}
            <section className="cc-card p-5 lg:col-span-7">
              <div className="mb-4 flex items-center gap-2">
                <ShoppingCart size={16} className="text-[#0F2D6B]" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  Order Items
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-2.5 pr-3">#</th>
                      <th className="pb-2.5 pr-3">Product</th>
                      <th className="pb-2.5 pr-3">Price</th>
                      <th className="pb-2.5 pr-3 text-center">Qty</th>
                      <th className="pb-2.5 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(order.items ?? []).map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td className="py-3 pr-3 font-data text-xs text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                              style={{ backgroundColor: brand.color }}
                            >
                              <Package size={16} />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                {item.productName}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Product #{item.productId}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-data text-xs text-slate-600">
                          {formatRupiah(item.price)}
                        </td>
                        <td className="py-3 pr-3 text-center font-data text-xs font-bold text-slate-800">
                          {item.quantity}
                        </td>
                        <td className="py-3 text-right font-data text-xs font-extrabold text-slate-900">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                <div className="flex items-center justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-data font-semibold text-slate-800">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-xl bg-blue-50/70 px-4 py-3 text-sm">
                  <span className="font-extrabold text-slate-900">Total</span>
                  <span className="font-data text-base font-extrabold text-[#0F2D6B]">
                    {formatRupiah(totalAmount)}
                  </span>
                </div>
              </div>
            </section>

            {/* Order Status Timeline */}
            <section className="cc-card flex flex-col justify-between p-5 lg:col-span-5">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Order Status Timeline
                  </h2>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {histories.length} event(s)
                  </span>
                </div>

                {histories.length === 0 ? (
                  <p className="py-6 text-xs text-slate-400">
                    Order status is currently {order.status}.
                  </p>
                ) : (
                  <div className="relative space-y-4 pl-2">
                    {histories.map((h, index) => (
                      <div
                        key={h.id ?? index}
                        className="relative flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                            <Check size={13} />
                          </div>
                          <div>
                            <div className="text-xs font-extrabold text-slate-900">
                              {h.status}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {h.notes || `Status updated to ${h.status}`}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right font-data text-[11px] text-slate-400">
                          {new Date(h.createdAt).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Horizontal Step Bar */}
              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="grid grid-cols-4 gap-1 text-center">
                  {FLOW_STEPS.map((step, idx) => {
                    const reached =
                      order.status !== "CANCELLED" && idx <= activeStepIdx;
                    return (
                      <div key={step} className="flex flex-col items-center">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                            reached
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-200 text-slate-500"
                          }`}
                        >
                          {reached ? <Check size={12} /> : idx + 1}
                        </div>
                        <span className="mt-1 text-[10px] font-bold text-slate-600">
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* RIGHT RAIL: READ-ONLY ORDER ACTIONS */}
        <div className="no-print space-y-5 xl:col-span-3">
          <section className="cc-card p-5">
            <div className="mb-3.5 flex items-center gap-2">
              <Zap size={16} className="text-[#FF6B00]" />
              <h2 className="text-sm font-extrabold text-slate-900">
                Order Actions
              </h2>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F2D6B]"
              >
                <Printer size={15} className="text-[#2563EB]" />
                <span>Print Invoice</span>
              </button>

              <button
                type="button"
                onClick={handleExportOrder}
                className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F2D6B]"
              >
                <Download size={15} className="text-emerald-600" />
                <span>Export Items CSV</span>
              </button>

              <button
                type="button"
                onClick={handleCopyId}
                className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F2D6B]"
              >
                <Copy size={15} className="text-violet-600" />
                <span>
                  {copied ? "Copied Reference!" : "Copy Order Reference"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate(`${PATHS.APPLICATIONS}/${order.appId}`)}
                className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F2D6B]"
              >
                <Store size={15} style={{ color: brand.color }} />
                <span>Open {brand.name} Workspace</span>
              </button>

              {appMeta?.url && (
                <a
                  href={`${appMeta.url.replace(/\/+$/, "")}/api`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  <span>Open API Swagger</span>
                  <ExternalLink size={14} className="text-slate-400" />
                </a>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

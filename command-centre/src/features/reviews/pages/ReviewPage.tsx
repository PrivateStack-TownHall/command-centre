import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  AlertCircle,
  Download,
  LayoutGrid,
  List,
  MessageSquareHeart,
  PackageCheck,
  Search,
  Star,
  ThumbsUp,
} from "lucide-react";

import { buildReviewDetailPath } from "@/app/routes/paths";
import BannerArt from "@/components/shared/BannerArt";
import BrandTile from "@/components/shared/brand/BrandTile";
import Loading from "@/components/shared/Loading";
import EmptyState from "@/components/shared/state/EmptyState";
import ApplicationLoadStatus from "@/features/applications/components/ApplicationLoadStatus";
import { getBrandTheme } from "@/lib/brand-theme.config";
import { downloadCsv } from "@/lib/export-csv";

import { REVIEW_APPLICATIONS } from "../config/review.config";
import { useProductReviews } from "../hooks/useProductReviews";
import type { AppReview } from "../types/review.type";
import { extractTags } from "../utils/extractTags";
import { filterReviews } from "../utils/filter-reviews";
import { averageRatingOf } from "../utils/group-reviews";
import { timeAgo } from "../utils/timeAgo";

type SentimentTab = "all" | "positive" | "neutral" | "critical";
type ViewMode = "list" | "card";

const PAGE_SIZE = 8;

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function sentimentOf(rating: number) {
  if (rating >= 4) {
    return {
      id: "positive",
      label: "Positive",
      pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      dot: "bg-emerald-500",
    };
  }
  if (rating === 3) {
    return {
      id: "neutral",
      label: "Neutral",
      pill: "bg-amber-50 text-amber-700 border-amber-200/80",
      dot: "bg-amber-500",
    };
  }
  return {
    id: "critical",
    label: "Critical",
    pill: "bg-rose-50 text-rose-700 border-rose-200/80",
    dot: "bg-rose-500",
  };
}

export default function ReviewPage() {
  const navigate = useNavigate();
  const {
    data: reviews,
    isLoading,
    statuses,
    retryFailed,
  } = useProductReviews();

  const [params, setParams] = useSearchParams();
  const brandFilter = REVIEW_APPLICATIONS.find(
    (app) => app.status === "available" && app.id === params.get("brand"),
  )?.id ?? "ALL";
  const setBrandFilter = (id: string) => {
    const next = new URLSearchParams(params);
    if (id === "ALL") next.delete("brand");
    else next.set("brand", id);
    setParams(next, { replace: true });
  };
  const [selectedRatings, setSelectedRatings] = useState<number[]>([]);
  const [tab, setTab] = useState<SentimentTab>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"latest" | "highest" | "lowest">("latest");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [page, setPage] = useState(1);

  const searchResults = useMemo(
    () => filterReviews(reviews, brandFilter, search),
    [reviews, brandFilter, search],
  );
  const ratedReviews = useMemo(
    () => selectedRatings.length
      ? searchResults.filter((r) => selectedRatings.includes(Math.round(r.rating)))
      : searchResults,
    [searchResults, selectedRatings],
  );

  const kpis = useMemo(() => {
    const total = ratedReviews.length;
    const avg = averageRatingOf(ratedReviews);
    const positive = ratedReviews.filter((r) => r.rating >= 4).length;
    const neutral = ratedReviews.filter((r) => r.rating === 3).length;
    const critical = ratedReviews.filter((r) => r.rating <= 2).length;
    const distinctItems = new Set(
      ratedReviews.map((r) => `${r.appId}:${r.productId}`),
    ).size;

    return {
      total,
      avg,
      positive,
      neutral,
      critical,
      positivePct: total > 0 ? Math.round((positive / total) * 100) : 0,
      criticalPct: total > 0 ? Math.round((critical / total) * 100) : 0,
      distinctItems,
    };
  }, [ratedReviews]);

  const ratingDistribution = useMemo(() => {
    const total = searchResults.length;
    return [5, 4, 3, 2, 1].map((star) => {
      const count = searchResults.filter((r) => Math.round(r.rating) === star).length;
      return { star, count, pct: total ? Math.round((count / total) * 100) : 0 };
    });
  }, [searchResults]);

  const matchingReviews = useMemo(
    () => tab === "all"
      ? ratedReviews
      : ratedReviews.filter((r) => sentimentOf(r.rating).id === tab),
    [ratedReviews, tab],
  );

  const trendData = useMemo(() => REVIEW_APPLICATIONS.map((app) => ({
    name: getBrandTheme(app.id).shortName,
    reviews: matchingReviews.filter((r) => r.appId === app.id).length,
  })), [matchingReviews]);

  const recentReviews = useMemo(
    () => [...matchingReviews].sort((a, b) =>
      new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
    ),
    [matchingReviews],
  );

  const filteredReviews = useMemo(() => {
    if (sort === "latest") return recentReviews;
    return [...recentReviews].sort((a, b) =>
      sort === "highest" ? b.rating - a.rating : a.rating - b.rating,
    );
  }, [recentReviews, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredReviews.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const toggleRating = (star: number) => {
    setSelectedRatings((prev) =>
      prev.includes(star) ? prev.filter((s) => s !== star) : [...prev, star],
    );
    setPage(1);
  };

  const resetFilters = () => {
    setBrandFilter("ALL");
    setSelectedRatings([]);
    setTab("all");
    setSearch("");
    setSort("latest");
    setPage(1);
  };

  const handleExportCsv = () => {
    downloadCsv(
      "command-centre-reviews.csv",
      ["ID", "Brand", "Product / Item", "Customer", "Rating", "Comment", "Created At"],
      filteredReviews.map((r) => [
        r.id,
        r.appName,
        r.product?.name ?? `Item #${r.productId}`,
        r.user?.fullName ?? "Verified Customer",
        r.rating,
        r.comment ?? "",
        r.createdAt ?? "",
      ]),
    );
  };

  const openDetail = (review: AppReview) => {
    navigate(buildReviewDetailPath(review.appId, review.id));
  };

  return (
    <div className="space-y-5">
      {/* HEADER BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image="reviews" />

        <div className="relative flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#78350F] text-white shadow-md shadow-[#78350F]/25">
              <Star size={24} className="fill-white" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Reviews
              </h1>
              <p className="text-xs font-semibold text-[#78350F]">
                Listen. Learn. Improve.
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Manage customer &amp; reader reviews across all brands. Turn feedback into better experiences.
              </p>
            </div>
          </div>

          <div className="hidden w-[52%] shrink-0 items-center justify-between gap-6 lg:flex">
            <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-none text-[#78350F]">
              {"Every Review\nBuilds a Better\nTomorrow"}
            </p>
            <div className="border-l border-white/30 pl-4 text-right text-[10px] font-bold tracking-wider text-white/95">
              <div>&ldquo;REAL PEOPLE</div>
              <div>REAL STORIES</div>
              <div>GREATER IMPACT&rdquo;</div>
            </div>
          </div>
        </div>
      </section>

      {/* HORIZONTAL BRAND FILTER STRIP */}
      <div className="cc-card scrollbar-none flex items-center gap-2 overflow-x-auto p-2.5">
        <button
          type="button"
          onClick={() => {
            setBrandFilter("ALL");
            setPage(1);
          }}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
            brandFilter === "ALL"
              ? "bg-[#0F2D6B] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <LayoutGrid size={14} />
          <span>All Brands</span>
        </button>

        {REVIEW_APPLICATIONS.map((app) => {
          const brand = getBrandTheme(app.id);
          const active = brandFilter === app.id;
          return (
            <button
              key={app.id}
              disabled={app.status !== "available"}
              title={app.status === "coming-soon" ? "Coming soon" : undefined}
              type="button"
              onClick={() => {
                setBrandFilter(app.id);
                setPage(1);
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                  ? "border-slate-300 bg-slate-900 text-white shadow-xs"
                  : "border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <BrandTile appId={app.id} size="xs" />
              <span>{brand.name}</span>
            </button>
          );
        })}
      </div>

      {/* 5 KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Star size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Reviews</div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {kpis.total.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ThumbsUp size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Average Rating</div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {kpis.avg.toFixed(1)}{" "}
              <span className="text-sm font-semibold text-slate-400">/ 5</span>
            </div>
          </div>
        </div>

        <div className="cc-card flex items-center justify-between gap-2 p-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <MessageSquareHeart size={20} />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Positive (4-5★)</div>
              <div className="font-data text-2xl font-extrabold text-slate-900">
                {kpis.positive.toLocaleString()}
              </div>
            </div>
          </div>
          <span className="font-data text-xs font-extrabold text-emerald-600">
            {kpis.positivePct}%
          </span>
        </div>

        <div className="cc-card flex items-center justify-between gap-2 p-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertCircle size={20} />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Critical (1-2★)</div>
              <div className="font-data text-2xl font-extrabold text-slate-900">
                {kpis.critical.toLocaleString()}
              </div>
            </div>
          </div>
          <span className="font-data text-xs font-extrabold text-rose-600">
            {kpis.criticalPct}%
          </span>
        </div>

        <div className="cc-card flex items-center gap-3.5 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <PackageCheck size={20} />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Reviewed Items</div>
            <div className="font-data text-2xl font-extrabold text-slate-900">
              {kpis.distinctItems.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      <ApplicationLoadStatus statuses={statuses} onRetry={retryFailed} />

      {/* 3-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT FILTERS SIDEBAR */}
        <aside className="cc-card h-fit space-y-4 p-4 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Filters</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              Reset
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Search Reviews
            </label>
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Keyword, customer..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs outline-none focus:border-[#0F2D6B]/40 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Brand
            </label>
            <select
              aria-label="Brand"
              value={brandFilter}
              onChange={(e) => {
                setBrandFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="ALL">All Brands</option>
              {REVIEW_APPLICATIONS.map((app) => (
                <option key={app.id} value={app.id} disabled={app.status !== "available"}>
                  {app.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">
              Rating
            </label>
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const checked = selectedRatings.includes(star);
                const count =
                  ratingDistribution.find((d) => d.star === star)?.count ?? 0;
                return (
                  <label
                    key={star}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-1.5 py-1 text-xs hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleRating(star)}
                        className="rounded border-slate-300 accent-[#0F2D6B]"
                      />
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Star size={12} className="fill-amber-400 text-amber-400" />
                        {star} {star === 1 ? "star" : "stars"}
                      </span>
                    </span>
                    <span className="font-data text-[11px] text-slate-400">
                      {count}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Sort Order
            </label>
            <select
              aria-label="Sort order"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as "latest" | "highest" | "lowest");
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="latest">Newest First</option>
              <option value="highest">Highest Rating</option>
              <option value="lowest">Lowest Rating</option>
            </select>
          </div>
        </aside>

        {/* CENTER MAIN FEED */}
        <section className="cc-card flex flex-col justify-between p-5 xl:col-span-7">
          <div>
            {/* Tabs + Actions */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                {[
                  { id: "all" as const, label: `All Reviews (${kpis.total})` },
                  {
                    id: "positive" as const,
                    label: `Positive (${kpis.positive})`,
                  },
                  {
                    id: "neutral" as const,
                    label: `Neutral (${kpis.neutral})`,
                  },
                  {
                    id: "critical" as const,
                    label: `Critical (${kpis.critical})`,
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTab(t.id);
                      setPage(1);
                    }}
                    className={`border-b-2 pb-1.5 transition-colors ${
                      tab === t.id
                        ? "border-[#0F2D6B] text-[#0F2D6B]"
                        : "border-transparent text-slate-400 hover:text-slate-700"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredReviews.length === 0}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Download size={13} />
                  <span>Export</span>
                </button>

                <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                      viewMode === "list"
                        ? "bg-[#0F2D6B] text-white"
                        : "text-slate-600"
                    }`}
                  >
                    <List size={13} />
                    <span>List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("card")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                      viewMode === "card"
                        ? "bg-[#0F2D6B] text-white"
                        : "text-slate-600"
                    }`}
                  >
                    <LayoutGrid size={13} />
                    <span>Card</span>
                  </button>
                </div>
              </div>
            </div>

            {isLoading && reviews.length === 0 ? (
              <Loading label="Fetching ecosystem reviews..." />
            ) : paginated.length === 0 ? (
              <EmptyState description="No reviews match the selected filters." />
            ) : viewMode === "list" ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-2.5 pr-3">Rating</th>
                      <th className="pb-2.5 pr-3">Reviewer &amp; Item</th>
                      <th className="pb-2.5 pr-3">Brand</th>
                      <th className="pb-2.5 pr-3">Review</th>
                      <th className="pb-2.5 pr-3">Date</th>
                      <th className="pb-2.5">Sentiment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/80">
                    {paginated.map((rev) => {
                      const brand = getBrandTheme(rev.appId);
                      const sentiment = sentimentOf(rev.rating);
                      const reviewer = rev.user?.fullName ?? "Verified Customer";
                      return (
                        <tr
                          key={`${rev.appId}-${rev.id}`}
                          onClick={() => openDetail(rev)}
                          className="cursor-pointer transition-colors hover:bg-slate-50/90"
                        >
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  size={12}
                                  className={
                                    i < Math.round(rev.rating)
                                      ? "fill-amber-400 text-amber-400"
                                      : "fill-slate-200 text-slate-200"
                                  }
                                />
                              ))}
                            </div>
                          </td>

                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[11px] font-extrabold text-[#0F2D6B]">
                                {initialsOf(reviewer)}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-slate-900">
                                  {reviewer}
                                </div>
                                <div className="max-w-[150px] truncate text-[11px] text-slate-400">
                                  {rev.product?.name ?? `Item #${rev.productId}`}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2">
                              <BrandTile appId={rev.appId} size="xs" />
                              <span className="text-xs font-semibold text-slate-700">
                                {brand.name}
                              </span>
                            </div>
                          </td>

                          <td className="max-w-[230px] py-3 pr-3">
                            <p className="line-clamp-2 text-xs text-slate-600">
                              {rev.comment || "Rated without written comment."}
                            </p>
                          </td>

                          <td className="py-3 pr-3 text-xs whitespace-nowrap text-slate-400">
                            {rev.createdAt
                              ? new Date(rev.createdAt).toLocaleDateString(
                                  "en-GB",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  },
                                )
                              : "—"}
                          </td>

                          <td className="py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${sentiment.pill}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${sentiment.dot}`}
                              />
                              {sentiment.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {paginated.map((rev) => {
                  const brand = getBrandTheme(rev.appId);
                  const sentiment = sentimentOf(rev.rating);
                  const tags = extractTags(rev.comment ?? "", 3);
                  return (
                    <button
                      key={`${rev.appId}-${rev.id}`}
                      type="button"
                      onClick={() => openDetail(rev)}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <BrandTile appId={rev.appId} size="xs" />
                            <span className="text-xs font-bold text-slate-800">
                              {brand.name}
                            </span>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${sentiment.pill}`}
                          >
                            {sentiment.label}
                          </span>
                        </div>

                        <div className="mt-2.5 text-sm font-extrabold text-slate-900">
                          {rev.product?.name ?? `Item #${rev.productId}`}
                        </div>

                        <div className="mt-1 flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={13}
                              className={
                                i < Math.round(rev.rating)
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-slate-200 text-slate-200"
                              }
                            />
                          ))}
                          <span className="ml-1 font-data text-xs font-bold text-slate-700">
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                          {rev.comment || "Rated without written comment."}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-600">
                          {rev.user?.fullName ?? "Verified Customer"}
                        </span>
                        {tags.length > 0 ? (
                          <div className="flex gap-1">
                            {tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span>
                            {rev.createdAt ? timeAgo(rev.createdAt) : ""}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pagination */}
          {filteredReviews.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1} to{" "}
                {Math.min(safePage * PAGE_SIZE, filteredReviews.length)} of{" "}
                {filteredReviews.length} reviews
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage(safePage - 1)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                >
                  &lt;
                </button>
                {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                  const p = Math.max(1, Math.min(safePage - 2, totalPages - 4)) + i;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`h-7 w-7 rounded-lg font-data font-bold ${
                        safePage === p
                          ? "bg-[#0F2D6B] text-white"
                          : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(safePage + 1)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
                >
                  &gt;
                </button>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT ANALYTICS RAIL */}
        <div className="space-y-5 xl:col-span-3">
          {/* Rating Distribution */}
          <section className="cc-card p-5">
            <h2 className="mb-3.5 text-sm font-extrabold text-slate-900">
              Rating Distribution
            </h2>
            <div className="space-y-2.5">
              {ratingDistribution.map((row) => {
                const barColor =
                  row.star === 5
                    ? "bg-emerald-500"
                    : row.star === 4
                      ? "bg-teal-500"
                      : row.star === 3
                        ? "bg-amber-400"
                        : row.star === 2
                          ? "bg-orange-500"
                          : "bg-rose-500";
                return (
                  <div
                    key={row.star}
                    className="flex items-center gap-2.5 text-xs"
                  >
                    <span className="w-12 shrink-0 font-semibold text-slate-600">
                      {row.star} stars
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className="w-9 shrink-0 text-right font-data font-bold text-slate-600">
                      {row.pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Reviews Volume by Brand Chart */}
          <section className="cc-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">
                Reviews by Brand
              </h2>
              <span className="text-[11px] font-semibold text-slate-400">
                Live Distribution
              </span>
            </div>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="reviews"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="#2563EB24"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Recent Feedback */}
          <section className="cc-card p-5">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              Recent Feedback
            </h2>
            <div className="space-y-2.5">
              {recentReviews.slice(0, 4).map((rev) => {
                const brand = getBrandTheme(rev.appId);
                return (
                  <button
                    key={`recent-${rev.appId}-${rev.id}`}
                    type="button"
                    onClick={() => openDetail(rev)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl p-2 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <BrandTile appId={rev.appId} size="xs" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {rev.user?.fullName ?? "Verified Customer"}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {brand.name}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={10}
                            className={
                              i < Math.round(rev.rating)
                                ? "fill-amber-400 text-amber-400"
                                : "fill-slate-200 text-slate-200"
                            }
                          />
                        ))}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {rev.createdAt ? timeAgo(rev.createdAt) : ""}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

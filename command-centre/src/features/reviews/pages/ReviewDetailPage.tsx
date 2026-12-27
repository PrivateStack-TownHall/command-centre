import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Package,
  Smile,
  Star,
  Store,
} from "lucide-react";

import { buildReviewDetailPath, PATHS } from "@/app/routes/paths";
import BannerArt from "@/components/shared/BannerArt";
import BrandTile from "@/components/shared/brand/BrandTile";
import Loading from "@/components/shared/Loading";
import EmptyState from "@/components/shared/state/EmptyState";
import { getBrandTheme } from "@/lib/brand-theme.config";

import { REVIEW_APPLICATIONS } from "../config/review.config";
import { useProductReviews } from "../hooks/useProductReviews";
import { extractTags } from "../utils/extractTags";

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default function ReviewDetailPage() {
  const { appId = "", reviewId = "" } = useParams();
  const navigate = useNavigate();
  const { data: reviews, isLoading } = useProductReviews();
  const [copied, setCopied] = useState(false);

  const decodedId = decodeURIComponent(reviewId);

  const review = useMemo(
    () =>
      reviews.find(
        (item) => item.appId === appId && String(item.id) === decodedId,
      ),
    [reviews, appId, decodedId],
  );

  const reviewerStats = useMemo(() => {
    if (!review) return { count: 1, avg: 5 };
    const email = review.user?.email;
    const name = review.user?.fullName;
    const matching = reviews.filter((r) =>
      email ? r.user?.email === email : name ? r.user?.fullName === name : false,
    );
    const list = matching.length > 0 ? matching : [review];
    const avg =
      list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length;
    return { count: list.length, avg };
  }, [reviews, review]);

  const relatedReviews = useMemo(() => {
    if (!review) return [];
    return reviews
      .filter(
        (r) =>
          r.appId === review.appId && String(r.id) !== String(review.id),
      )
      .slice(0, 3);
  }, [reviews, review]);

  if (isLoading && !review) {
    return <Loading label="Loading review detail..." />;
  }

  if (!review) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(PATHS.REVIEWS)}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={14} />
          <span>Back to Reviews</span>
        </button>
        <EmptyState
          description={`Review "${decodedId}" was not found in ${appId || "the ecosystem"}.`}
        />
      </div>
    );
  }

  const brand = getBrandTheme(review.appId);
  const reviewerName = review.user?.fullName ?? "Verified Customer";
  const rating = Math.max(1, Math.min(5, Number(review.rating || 0)));
  const keywords = extractTags(review.comment ?? "", 6);
  const productImg =
    review.product?.imageUrl ?? review.product?.images?.[0]?.imageUrl;
  const sentiment =
    rating >= 4
      ? {
          label: "Positive",
          desc: "Overall customer sentiment is positive",
          color: "text-emerald-600",
          bg: "bg-emerald-50",
        }
      : rating === 3
        ? {
            label: "Neutral",
            desc: "Balanced customer experience",
            color: "text-amber-600",
            bg: "bg-amber-50",
          }
        : {
            label: "Needs Attention",
            desc: "Below-average rating flagged for quality review",
            color: "text-rose-600",
            bg: "bg-rose-50",
          };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `${reviewerName} (${rating}/5) on ${review.product?.name ?? brand.name}: "${review.comment ?? ""}"`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER BANNER */}
      <section className="relative overflow-hidden rounded-3xl border border-white/90 bg-white shadow-sm">
        <BannerArt image="reviews" />

        <div className="relative flex items-center justify-between gap-4 px-6 py-5 sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#78350F] text-white shadow-md">
              <Star size={22} className="fill-white" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Review Detail
              </h1>
              <p className="text-xs text-slate-600">
                Detailed customer feedback and product context from {brand.name}.
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-5 lg:flex">
            <p className="font-script -rotate-3 whitespace-pre-line text-center text-2xl font-bold leading-none text-white drop-shadow">
              {"Every Review\nBuilds a Better\nTomorrow"}
            </p>
          </div>
        </div>
      </section>

      {/* BRAND STRIP */}
      <div className="cc-card scrollbar-none flex items-center gap-2 overflow-x-auto p-2.5">
        <Link
          to={PATHS.REVIEWS}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0F2D6B] px-3.5 py-2 text-xs font-bold text-white"
        >
          <span>All Brands</span>
        </Link>
        {REVIEW_APPLICATIONS.filter((app) => app.status === "available").map((app) => {
          const b = getBrandTheme(app.id);
          const active = app.id === review.appId;
          return (
            <Link
              key={app.id}
              to={`${PATHS.REVIEWS}?brand=${encodeURIComponent(app.id)}`}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? "border-slate-300 bg-slate-100 text-slate-900"
                  : "border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <BrandTile appId={app.id} size="xs" />
              <span>{b.name}</span>
            </Link>
          );
        })}
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT 8 COLS */}
        <div className="space-y-5 xl:col-span-8">
          <section className="cc-card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => navigate(PATHS.REVIEWS)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft size={13} />
                <span>Back to Reviews</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-emerald-600" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Review</span>
                  </>
                )}
              </button>
            </div>

            {/* Reviewer Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-blue-100 text-base font-extrabold text-[#0F2D6B]">
                  {initialsOf(reviewerName)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-slate-950">
                      {reviewerName}
                    </h2>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                      Verified Reviewer
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {reviewerStats.count} ecosystem review(s)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={18}
                      className={
                        i < Math.round(rating)
                          ? "fill-amber-400 text-amber-400"
                          : "fill-slate-200 text-slate-200"
                      }
                    />
                  ))}
                  <span className="ml-1.5 font-data text-base font-extrabold text-slate-900">
                    {rating.toFixed(1)}
                  </span>
                  <span className="text-xs text-slate-400">/ 5</span>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${sentiment.bg} ${sentiment.color}`}
                >
                  ● {sentiment.label}
                </span>
              </div>
            </div>

            {/* Comment Body */}
            <div className="mt-5">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="font-data font-bold text-[#0F2D6B]">
                  #REV-{brand.shortName}-{review.id}
                </span>
                {review.createdAt && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} />
                    {new Date(review.createdAt).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <BrandTile appId={review.appId} size="xs" />
                  {brand.name}
                </span>
              </div>

              <h3 className="mt-3 text-lg font-extrabold text-slate-900">
                {review.product?.name ?? `Item #${review.productId}`}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {review.comment ||
                  "Customer submitted a star rating without an additional written comment."}
              </p>

              {rating >= 4 && (
                <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  <span>High satisfaction rating ({rating}/5 stars).</span>
                </div>
              )}
            </div>
          </section>

          {/* BOTTOM 2 CARDS: REVIEWER INFO + REVIEW TIMELINE */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <section className="cc-card p-5">
              <h3 className="mb-4 text-sm font-extrabold text-slate-900">
                Reviewer Information
              </h3>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-xs font-extrabold text-[#0F2D6B]">
                  {initialsOf(reviewerName)}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    {reviewerName}
                  </div>
                  <div className="flex items-center gap-1.5 truncate text-xs text-slate-500">
                    <Mail size={12} />
                    <span>{review.user?.email ?? "Customer Account"}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <div className="font-data text-base font-extrabold text-slate-900">
                    {reviewerStats.count}
                  </div>
                  <div className="text-[11px] text-slate-500">Total Reviews</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <div className="font-data text-base font-extrabold text-slate-900">
                    {reviewerStats.avg.toFixed(1)} / 5
                  </div>
                  <div className="text-[11px] text-slate-500">Average Given</div>
                </div>
              </div>
            </section>

            <section className="cc-card p-5">
              <h3 className="mb-4 text-sm font-extrabold text-slate-900">
                Review Verification
              </h3>
              <div className="space-y-3.5">
                {[
                  {
                    title: "Review Submitted",
                    sub: review.createdAt
                      ? new Date(review.createdAt).toLocaleString("en-GB")
                      : "Recorded in database",
                  },
                  {
                    title: "Synced via BFF Upstream Cache",
                    sub: `Source: ${brand.name} public reviews endpoint`,
                  },
                  {
                    title: "Published to Command Centre",
                    sub: `Indexed under ${brand.category}`,
                  },
                ].map((step) => (
                  <div key={step.title} className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check size={12} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {step.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {step.sub}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* RIGHT 4 COLS */}
        <div className="space-y-5 xl:col-span-4">
          {/* Product / Item Info */}
          <section className="cc-card p-5">
            <div className="mb-3.5 flex items-center gap-2">
              <Package size={16} className="text-[#0F2D6B]" />
              <h2 className="text-sm font-extrabold text-slate-900">
                Reviewed Item
              </h2>
            </div>

            <div className="flex items-start gap-3.5">
              {productImg ? (
                <img
                  src={productImg}
                  alt={review.product?.name ?? "Item"}
                  className="h-18 w-18 shrink-0 rounded-2xl border border-slate-200 object-cover"
                />
              ) : (
                <BrandTile appId={review.appId} size="xl" />
              )}

              <div className="min-w-0 flex-1">
                <div className="text-sm font-extrabold text-slate-900">
                  {review.product?.name ?? `Item #${review.productId}`}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  {brand.name}
                </div>
                <span
                  className="mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: `${brand.color}18`,
                    color: brand.color,
                  }}
                >
                  {brand.category}
                </span>
              </div>
            </div>

            {review.product?.description && (
              <p className="mt-3 line-clamp-3 text-xs text-slate-500">
                {review.product.description}
              </p>
            )}

            <button
              type="button"
              onClick={() =>
                navigate(`${PATHS.APPLICATIONS}/${review.appId}`)
              }
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100"
            >
              <Store size={14} style={{ color: brand.color }} />
              <span>Open {brand.name} Workspace</span>
            </button>
          </section>

          {/* Sentiment & Keywords */}
          <section className="cc-card p-5">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              Review Sentiment &amp; Keywords
            </h2>

            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${sentiment.bg} ${sentiment.color}`}
              >
                <Smile size={20} />
              </div>
              <div>
                <div className={`text-sm font-extrabold ${sentiment.color}`}>
                  {sentiment.label}
                </div>
                <div className="text-[11px] text-slate-500">
                  {sentiment.desc}
                </div>
              </div>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-500">Satisfaction Score</span>
                <span className="font-data font-bold text-slate-800">
                  {rating * 20}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${rating * 20}%` }}
                />
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-xs font-bold text-slate-700">
                Extracted Keywords
              </div>
              <div className="flex flex-wrap gap-1.5">
                {keywords.length > 0 ? (
                  keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563EB]"
                    >
                      {kw}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">
                    No specific keywords detected in comment.
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Related Reviews from Brand */}
          {relatedReviews.length > 0 && (
            <section className="cc-card p-5">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">
                More from {brand.name}
              </h2>
              <div className="space-y-2.5">
                {relatedReviews.map((rel) => (
                  <button
                    key={String(rel.id)}
                    type="button"
                    onClick={() =>
                      navigate(buildReviewDetailPath(rel.appId, rel.id))
                    }
                    className="flex w-full items-center justify-between gap-2 rounded-xl p-2 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-800">
                        {rel.product?.name ?? `Item #${rel.productId}`}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {rel.user?.fullName ?? "Verified Customer"}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={11}
                          className={
                            i < Math.round(rel.rating)
                              ? "fill-amber-400 text-amber-400"
                              : "fill-slate-200 text-slate-200"
                          }
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

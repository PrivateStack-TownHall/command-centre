import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Star } from "lucide-react";

import { buildReviewDetailPath, PATHS } from "@/app/routes/paths";
import BrandTile from "@/components/shared/brand/BrandTile";
import type { BffReview, WithApp } from "@/features/bff/types/bff.type";
import { timeAgo } from "@/features/reviews/utils/timeAgo";
import { getBrandTheme } from "@/lib/brand-theme.config";

import FeedPagination from "./FeedPagination";
import { useFeedPage } from "./useFeedPage";

interface RecentReviewsProps {
  reviews: WithApp<BffReview>[];
}

export default function RecentReviews({ reviews }: RecentReviewsProps) {
  const navigate = useNavigate();
  const { rows, pagination } = useFeedPage(reviews, 5);

  return (
    <section className="cc-card flex h-full min-w-0 flex-col p-3 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-[#8B5CF6]">
            <Star size={16} />
          </div>
          <h2 className="text-base font-bold text-slate-900">Recent Reviews</h2>
        </div>

        <Link
          to={PATHS.REVIEWS}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
        >
          <span>View All</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      {reviews.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-12 text-sm text-slate-400">
          No customer reviews recorded yet.
        </div>
      ) : (
        <div className="@container mb-2 min-h-[348px] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-2.5 pr-1.5 @min-[470px]:pr-3">Product / Item</th>
                <th className="pb-2.5 pr-1.5 @min-[470px]:pr-3"><span className="@min-[420px]:hidden">App</span><span className="hidden @min-[420px]:inline">Application</span></th>
                <th className="pb-2.5 pr-1.5 @min-[470px]:pr-3">Rating</th>
                <th className="pb-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/80">
              {rows.map((review, index) => {
                const brand = getBrandTheme(review.appId);
                const rating = Math.max(0, Math.min(5, Number(review.rating ?? 0)));
                const reviewId = review.id ?? index;

                return (
                  <tr
                    key={`${review.appId}-${reviewId}`}
                    onClick={() =>
                      review.id !== null &&
                      navigate(buildReviewDetailPath(review.appId, review.id))
                    }
                    className="group h-16 cursor-pointer transition-colors hover:bg-slate-50/90"
                  >
                    <td className="py-2 pr-1.5 @min-[470px]:pr-3">
                      <div className="max-w-[35cqw] @min-[420px]:max-w-[min(30cqw,170px)] truncate text-xs font-bold text-slate-800 group-hover:text-[#0F2D6B]">
                        {review.productName ?? `Item #${review.productId ?? reviewId}`}
                      </div>
                      <div className="max-w-[35cqw] @min-[420px]:max-w-[min(30cqw,170px)] truncate text-[11px] text-slate-400">
                        {review.customerName ?? "Verified Customer"}
                      </div>
                    </td>

                    <td className="py-2 pr-1.5 @min-[470px]:pr-3">
                      <div title={brand.name} className="flex items-center gap-2">
                        <BrandTile appId={review.appId} size="xs" />
                        <span className="sr-only text-xs font-semibold text-slate-700 @min-[420px]:not-sr-only">
                          {brand.name}
                        </span>
                      </div>
                    </td>

                    <td className="py-2 pr-1.5 @min-[470px]:pr-3">
                      <div className="flex items-center gap-1.5">
                        <div className="hidden items-center @min-[435px]:flex @max-[470px]:[&_svg]:size-2.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={12}
                              className={
                                i < Math.round(rating)
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-slate-200 text-slate-200"
                              }
                            />
                          ))}
                        </div>
                        <Star size={12} className="fill-amber-400 text-amber-400 @min-[435px]:hidden" />
                        <span className="font-data text-xs font-bold text-slate-700">
                          {rating.toFixed(1)}
                        </span>
                      </div>
                    </td>

                    <td className="py-2 text-xs whitespace-nowrap text-slate-400">
                      {review.createdAt ? timeAgo(review.createdAt) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <FeedPagination label="Recent Reviews" {...pagination} />
    </section>
  );
}

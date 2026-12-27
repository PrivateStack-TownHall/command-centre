import type { AppReview } from "../types/review.type";

export function filterReviews(
  reviews: AppReview[],
  brand: string,
  search: string,
) {
  const query = search.trim().toLowerCase();
  return reviews.filter((review) => {
    if (brand !== "ALL" && review.appId !== brand) return false;
    if (!query) return true;
    return [
      review.comment,
      review.user?.fullName,
      review.user?.email,
      review.product?.name ?? `Item #${review.productId}`,
      review.appName,
      review.appId,
      `#${review.id}`,
    ].some((value) => value?.toLowerCase().includes(query));
  });
}

import { unwrapList } from "@/lib/api-response";
import { fetchUpstreamGet } from "@/lib/upstream-client";

import type { PublicFeatureApplication } from "@/features/applications/utils/public-endpoints";

import type { AppReview, Review } from "../types/review.type";

type RawReview = Review & {
  bookId?: string;
  book?: {
    id: string;
    title: string;
    description?: string;
    coverUrl?: string;
  };
};

/** Reviews of one application, tagged with where they came from.
 *  Normalizes book reviews (Leather Shelf) to the shared product review shape. */
export async function fetchApplicationReviews(
  app: PublicFeatureApplication,
): Promise<AppReview[]> {
  const response = await fetchUpstreamGet(app.baseUrl, app.endpoint as string, {
    appId: app.id,
  });

  return unwrapList<RawReview>(response.data).map((review) => {
    const product =
      review.product ??
      (review.book
        ? {
            id: review.book.id,
            name: review.book.title,
            description: review.book.description,
            imageUrl: review.book.coverUrl,
          }
        : undefined);

    return {
      ...review,
      productId: review.productId ?? review.bookId ?? "",
      product,
      appId: app.id,
      appName: app.name,
      appEmoji: app.emoji,
    };
  });
}

import type { QueryClient } from "@tanstack/react-query";

import { fetchApplicationOrders } from "@/features/orders/api/orders.api";
import { ORDER_APPLICATIONS } from "@/features/orders/config/order.config";
import { fetchApplicationReviews } from "@/features/reviews/api/reviews.api";
import { REVIEW_APPLICATIONS } from "@/features/reviews/config/review.config";

import { resourceApi } from "../api/resource.api";
import { statsApi } from "../api/stats.api";
import { APPLICATION_CONFIG, type ApplicationId } from "../config/application.config";
import { publicFeatureQueryKey } from "../hooks/usePublicFeatureData";

import { buildResourceParams } from "./resource-query";

const DEFAULT_PREFETCH_FILTERS = {
  search: "",
  categoryId: "",
  sort: "createdAt",
  order: "desc",
  page: 1,
  limit: 10,
};

/**
 * Prefetches an application's /stats and its default first tab on hover/focus,
 * so clicking the application opens instantaneously from React Query cache.
 */
export function prefetchApplication(queryClient: QueryClient, appId: string): void {
  if (!(appId in APPLICATION_CONFIG)) return;

  const config = APPLICATION_CONFIG[appId as ApplicationId];
  const baseUrl = config.app.url;
  if (!baseUrl) return;

  if (config.statsEndpoint) {
    void queryClient.prefetchQuery({
      queryKey: ["stats", appId, config.statsEndpoint],
      queryFn: () => statsApi.get(baseUrl, config.statsEndpoint as string, appId),
      staleTime: 1000 * 60 * 5,
    });
  }

  const firstOpen =
    config.resources.find((r) => !r.requiresAuth) ?? config.resources[0];

  if (firstOpen) {
    const params = buildResourceParams(firstOpen, DEFAULT_PREFETCH_FILTERS);
    void queryClient.prefetchQuery({
      queryKey: ["resource", appId, firstOpen.endpoint, params],
      queryFn: () =>
        resourceApi.getAll(baseUrl, firstOpen.endpoint, params, appId),
      staleTime: 1000 * 60 * 5,
    });
  }
}

/**
 * Warms cross-app Orders and Reviews caches during browser idle time after the
 * Dashboard loads, so opening /orders or /reviews renders immediately.
 */
export function prefetchCrossAppFeeds(queryClient: QueryClient): void {
  for (const app of ORDER_APPLICATIONS) {
    if (app.status !== "available" || !app.endpoint) continue;
    void queryClient.prefetchQuery({
      queryKey: publicFeatureQueryKey("orders", app.id),
      queryFn: () => fetchApplicationOrders(app),
      staleTime: 1000 * 60 * 5,
    });
  }

  for (const app of REVIEW_APPLICATIONS) {
    if (app.status !== "available" || !app.endpoint) continue;
    void queryClient.prefetchQuery({
      queryKey: publicFeatureQueryKey("reviews", app.id),
      queryFn: () => fetchApplicationReviews(app),
      staleTime: 1000 * 60 * 5,
    });
  }
}

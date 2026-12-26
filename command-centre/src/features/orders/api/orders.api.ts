import { unwrapList } from "@/lib/api-response";
import { fetchUpstreamGet } from "@/lib/upstream-client";

import type { PublicFeatureApplication } from "@/features/applications/utils/public-endpoints";

import type { AppOrder, Order } from "../types/order.type";

/** Public orders of one application, tagged with where they came from. */
export async function fetchApplicationOrders(
  app: PublicFeatureApplication,
): Promise<AppOrder[]> {
  const response = await fetchUpstreamGet(app.baseUrl, app.endpoint as string, {
    appId: app.id,
  });

  return unwrapList<Order>(response.data).map((order) => ({
    ...order,
    appId: app.id,
    appName: app.name,
    appEmoji: app.emoji,
  }));
}

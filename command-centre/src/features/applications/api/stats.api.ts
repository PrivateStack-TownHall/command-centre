import { fetchUpstreamGet } from "@/lib/upstream-client";

export type StatsResponse = Record<string, unknown>;

/**
 * Stats responses look like:
 *   { success: true, application: {...}, products: { total: 42 }, ... }
 * — the counts sit directly on the body, not under a `data` key like
 * every other endpoint. So this doesn't go through unwrapList/unwrapItem.
 */
export const statsApi = {
  /**
   * @param endpoint The app's stats path from `statsEndpoint` in
   *   application.config.ts (usually "/stats").
   */
  async get(baseUrl: string, endpoint: string, appId?: string): Promise<StatsResponse> {
    const response = await fetchUpstreamGet(baseUrl, endpoint, { appId });

    const body: unknown = response.data;

    if (body && typeof body === "object") {
      const record = body as StatsResponse;
      return record.data && typeof record.data === "object" && !Array.isArray(record.data)
        ? (record.data as StatsResponse)
        : record;
    }

    return {};
  },
};

/** Reads a dot-path like "products.total" out of a stats object. */
export function getStatValue(
  stats: StatsResponse | undefined,
  path: string,
): number | undefined {
  if (!stats) return undefined;

  const value = path.split(".").reduce<unknown>((acc, key) => {
    if (acc === null || typeof acc !== "object") return undefined;
    return (acc as Record<string, unknown>)[key];
  }, stats);

  return typeof value === "number" ? value : undefined;
}

import { unwrapItem, unwrapList, unwrapMeta } from "@/lib/api-response";
import { fetchUpstreamGet } from "@/lib/upstream-client";

export interface ResourceParams {
  search?: string;
  page?: number;
  limit?: number;
  categoryId?: string;
  sort?: string;
  order?: string;
  [key: string]: unknown;
}

/**
 * Generic REST resource client. Every tab of every application (Products,
 * Categories, Posts, Comments, Departments, Warehouses, ...) is fetched
 * through this one implementation instead of a dedicated *.api.ts file
 * per resource — routed via BFF SWR cache when available.
 */
export const resourceApi = {
  async getAll<T = unknown>(
    baseUrl: string,
    endpoint: string,
    params?: ResourceParams,
    appId?: string,
  ) {
    const response = await fetchUpstreamGet(baseUrl, endpoint, { appId, params });

    return {
      data: unwrapList<T>(response.data),
      meta: unwrapMeta(response.data),
    };
  },

  async getById<T = unknown>(
    baseUrl: string,
    endpoint: string,
    id: number | string,
    appId?: string,
  ) {
    const response = await fetchUpstreamGet(baseUrl, `${endpoint}/${id}`, { appId });

    return unwrapItem<T>(response.data);
  },
};

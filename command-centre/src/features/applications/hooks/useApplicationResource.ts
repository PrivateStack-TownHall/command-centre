import { useQuery } from "@tanstack/react-query";

import { resourceApi, type ResourceParams } from "../api/resource.api";

interface UseApplicationResourceOptions {
  enabled?: boolean;
}

/**
 * Fetches one resource (tab) of one application. Never show prior results for a different tab or filter.
 */
export function useApplicationResource<T = unknown>(
  appId: string,
  baseUrl: string,
  endpoint: string,
  params?: ResourceParams,
  { enabled = true }: UseApplicationResourceOptions = {},
) {
  return useQuery({
    queryKey: ["resource", appId, endpoint, params],

    queryFn: () => resourceApi.getAll<T>(baseUrl, endpoint, params, appId),

    enabled: enabled && !!baseUrl && !!endpoint,

    staleTime: 1000 * 60 * 5,
  });
}

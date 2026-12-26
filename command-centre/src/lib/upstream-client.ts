import type { AxiosResponse } from "axios";

import createApiClient from "./axios";

let configuredBffBaseUrl = "";

export function configureUpstreamBffUrl(url: string | undefined): void {
  configuredBffBaseUrl = (url ?? "").trim().replace(/\/+$/, "");
}

export function getUpstreamBffUrl(): string {
  return configuredBffBaseUrl;
}

export interface UpstreamGetOptions {
  appId?: string;
  params?: Record<string, unknown>;
}

function isNetworkUnreachable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { response?: unknown };
  // No HTTP response at all means the BFF process is offline/unreachable.
  return !err.response;
}

/**
 * Fetches an application's GET endpoint through the BFF's Stale-While-Revalidate
 * cache (`/upstream/:appId/...`) when VITE_BFF_URL is configured, falling back
 * directly to the application's baseUrl if the BFF is offline.
 */
export async function fetchUpstreamGet<T = unknown>(
  directBaseUrl: string,
  endpoint: string,
  { appId, params }: UpstreamGetOptions = {},
): Promise<AxiosResponse<T>> {
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  if (configuredBffBaseUrl && appId) {
    try {
      const bffClient = createApiClient(configuredBffBaseUrl);
      return await bffClient.get<T>(
        `/upstream/${encodeURIComponent(appId)}${normalizedEndpoint}`,
        { params },
      );
    } catch (error) {
      if (!isNetworkUnreachable(error)) {
        throw error;
      }
      // BFF is not running locally — fall through to the direct backend URL.
    }
  }

  const directClient = createApiClient(directBaseUrl);
  return directClient.get<T>(normalizedEndpoint, { params });
}

import type { ResolvedApplication } from "../config/applications.config";
import type { UpstreamHttpClient } from "../common/http/upstream-http.client";
import { emptySnapshotData } from "../snapshots/snapshot.types";
import type { UpstreamCacheService } from "../upstream-cache/upstream-cache.service";

import { ApplicationSourceService } from "./application-source.service";

const makeApp = (overrides: Partial<ResolvedApplication> = {}): ResolvedApplication => ({
  id: "kings-brew",
  name: "Kings Brew",
  emoji: "☕",
  group: "commerce-core",
  urlEnv: "KINGS_BREW_URL",
  baseUrl: "https://kings-brew.test",
  deployed: true,
  healthEndpoint: "/health",
  statsEndpoint: "/stats",
  monitoringEndpoint: "/monitoring",
  activitiesEndpoint: "/activities",
  reviewsEndpoint: "/reviews",
  ordersEndpoint: "/public/orders",
  ...overrides,
});

describe("ApplicationSourceService", () => {
  it("reads booking health and totals from the public API envelopes", async () => {
    const http = {
      get: jest.fn(async (_url: string, path: string) => ({
        body: path === "/health"
          ? { success: true, data: { status: "UP", database: "CONNECTED" } }
          : { success: true, data: [], meta: { pagination: { total: 15 } } },
        latencyMs: 10,
      })),
    } as unknown as UpstreamHttpClient;
    const service = new ApplicationSourceService(http);
    const result = await service.collect(makeApp({
      catalog: { endpoint: "/public/properties", key: "properties" },
      monitoringEndpoint: undefined,
      activitiesEndpoint: undefined,
      reviewsEndpoint: undefined,
      ordersEndpoint: undefined,
    }), emptySnapshotData(), 5);
    expect(result.data.health).toMatchObject({ status: "UP", database: "CONNECTED" });
    expect(result.data.stats).toEqual({ properties: { total: 15 } });
    expect(result.errors).toEqual({});
  });

  it("probes /health first, then fetches secondary sections and seeds upstream cache", async () => {
    const order: string[] = [];
    const http = {
      get: jest.fn(async (_baseUrl: string, path: string) => {
        order.push(path);
        if (path === "/health") {
          return {
            body: { success: true, status: "UP", database: "CONNECTED", uptime: 42 },
            latencyMs: 55,
            retries: 0,
          };
        }
        if (path === "/stats") {
          return { body: { success: true, products: { total: 10 } }, latencyMs: 12, retries: 0 };
        }
        return { body: { success: true, data: [] }, latencyMs: 10, retries: 0 };
      }),
    } as unknown as UpstreamHttpClient;

    const upstreamCache = { seed: jest.fn() } as unknown as UpstreamCacheService;
    const service = new ApplicationSourceService(http, upstreamCache);

    const result = await service.collect(makeApp(), emptySnapshotData(), 5);

    expect(order[0]).toBe("/health");
    expect(result.errors).toEqual({});
    expect(result.data.health).toMatchObject({ status: "UP", reachable: true, latencyMs: 55 });
    expect(result.data.stats).toEqual({ products: { total: 10 } });
    expect(upstreamCache.seed).toHaveBeenCalledTimes(6);
  });

  it("short-circuits secondary endpoints when /health fails with a retryable error (503 / unreachable)", async () => {
    const axiosLike503 = Object.assign(new Error("Request failed with status code 503"), {
      isAxiosError: true,
      response: { status: 503 },
    });

    const http = {
      get: jest.fn().mockRejectedValue(axiosLike503),
    } as unknown as UpstreamHttpClient;

    const service = new ApplicationSourceService(http);
    const previous = {
      ...emptySnapshotData(),
      stats: { products: { total: 99 } },
    };

    const result = await service.collect(makeApp(), previous, 5);

    // Only /health was called — secondary endpoints were short-circuited!
    expect(http.get).toHaveBeenCalledTimes(1);
    expect(http.get).toHaveBeenCalledWith("https://kings-brew.test", "/health", undefined);

    expect(result.data.health).toMatchObject({ status: "DOWN", reachable: false });
    // Previous stats preserved despite upstream outage.
    expect(result.data.stats).toEqual({ products: { total: 99 } });
    expect(result.errors).toMatchObject({
      health: "HTTP 503",
      stats: "HTTP 503",
      reviews: "HTTP 503",
      orders: "HTTP 503",
    });
  });

  it("continues fetching secondary sections if /health fails with a non-retryable 404", async () => {
    const axiosLike404 = Object.assign(new Error("Not Found"), {
      isAxiosError: true,
      response: { status: 404 },
    });

    const http = {
      get: jest.fn(async (_baseUrl: string, path: string) => {
        if (path === "/health") throw axiosLike404;
        if (path === "/stats") {
          return { body: { success: true, products: { total: 7 } }, latencyMs: 10, retries: 0 };
        }
        return { body: { success: true, data: [] }, latencyMs: 10, retries: 0 };
      }),
    } as unknown as UpstreamHttpClient;

    const service = new ApplicationSourceService(http);
    const result = await service.collect(
      makeApp({ monitoringEndpoint: undefined, activitiesEndpoint: undefined, ordersEndpoint: undefined }),
      emptySnapshotData(),
      5,
    );

    expect(http.get).toHaveBeenCalledTimes(3); // /health, /stats, /reviews
    expect(result.data.health).toMatchObject({ status: "DOWN", reachable: false });
    expect(result.data.stats).toEqual({ products: { total: 7 } });
    expect(result.errors).toEqual({ health: "HTTP 404" });
  });
});

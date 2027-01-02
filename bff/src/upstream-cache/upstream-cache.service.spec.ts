import {
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";

import type { ResolvedApplication } from "../config/applications.config";

import {
  buildCanonicalEndpoint,
  UPSTREAM_FRESH_TTL_MS,
  UpstreamCacheService,
} from "./upstream-cache.service";

describe("UpstreamCacheService", () => {
  const apps: ResolvedApplication[] = [
    {
      id: "kings-brew",
      name: "Kings Brew",
      emoji: "☕",
      group: "commerce-core",
      urlEnv: "KINGS_BREW_URL",
      baseUrl: "https://kings-brew.example.com",
      deployed: true,
    },
    {
      id: "nomad",
      name: "Nomad",
      emoji: "🧭",
      group: "booking-core",
      urlEnv: "NOMAD_URL",
      baseUrl: "",
      deployed: false,
    },
  ];

  let nowMs = 1_000_000;
  let http: { get: jest.Mock };
  let service: UpstreamCacheService;

  beforeEach(() => {
    nowMs = 1_000_000;
    http = { get: jest.fn() };
    service = new UpstreamCacheService(
      http as any,
      apps,
      () => new Date(nowMs),
    );
  });

  it("normalizes and sorts query params while rejecting traversal paths", () => {
    expect(
      buildCanonicalEndpoint("coffees", { page: 1, categoryId: "", search: "latte" }),
    ).toBe("/coffees?page=1&search=latte");
    expect(() => buildCanonicalEndpoint("/../secret")).toThrow(BadRequestException);
    expect(() => buildCanonicalEndpoint("https://evil.com")).toThrow(BadRequestException);
  });

  it("throws 404 for unknown apps and 503 for undeployed apps", async () => {
    await expect(service.get("unknown", "/coffees")).rejects.toThrow(NotFoundException);
    await expect(service.get("nomad", "/listings")).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it("serves fresh cached data immediately without calling upstream", async () => {
    const payload = { success: true, data: [{ id: 1, name: "Espresso" }] };
    service.seed("kings-brew", "/coffees", payload);

    const result = await service.get("kings-brew", "/coffees");

    expect(result).toEqual(payload);
    expect(http.get).not.toHaveBeenCalled();
  });

  it("returns stale data immediately and refreshes in background (SWR)", async () => {
    const initial = { success: true, data: [{ id: 1 }] };
    const refreshed = { success: true, data: [{ id: 1 }, { id: 2 }] };
    service.seed("kings-brew", "/public/orders", initial);

    nowMs += UPSTREAM_FRESH_TTL_MS + 1000;
    http.get.mockResolvedValue({ body: refreshed, latencyMs: 25 });

    const immediate = await service.get("kings-brew", "/public/orders");
    expect(immediate).toEqual(initial);

    // Flush background refresh
    await new Promise((r) => setImmediate(r));

    const subsequent = await service.get("kings-brew", "/public/orders");
    expect(subsequent).toEqual(refreshed);
    expect(http.get).toHaveBeenCalledTimes(1);
  });
});

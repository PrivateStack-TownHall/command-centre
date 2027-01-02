import { Injectable, Optional } from "@nestjs/common";

import type { ResolvedApplication } from "../config/applications.config";
import { isRetryableError } from "../common/http/retry";
import {
  describeUpstreamError,
  UpstreamHttpClient,
} from "../common/http/upstream-http.client";
import type {
  AppSnapshotData,
  SectionErrors,
  SnapshotSection,
} from "../snapshots/snapshot.types";
import { UpstreamCacheService } from "../upstream-cache/upstream-cache.service";

import {
  catalogStats,
  normalizeHealth,
  normalizeMonitoring,
  normalizeStats,
  summarizeActivities,
  summarizeOrders,
  summarizeReviews,
  unreachableHealth,
} from "./normalizers";

export interface CollectResult {
  data: AppSnapshotData;
  errors: SectionErrors;
}

/** Fetches one application's sections from its backend. */
@Injectable()
export class ApplicationSourceService {
  constructor(
    readonly http: UpstreamHttpClient,
    @Optional() readonly upstreamCache?: UpstreamCacheService,
  ) {}

  /**
   * Probes `/health` first when configured so a sleeping Render instance is
   * woken once before the remaining sections run in parallel, and a completely
   * unreachable/5xx backend short-circuits instead of burning 20+ redundant
   * retry attempts. A failing section always keeps its previous value.
   */
  async collect(
    app: ResolvedApplication,
    previous: AppSnapshotData,
    latestLimit: number,
  ): Promise<CollectResult> {
    const data: AppSnapshotData = { ...previous };
    const errors: SectionErrors = {};

    const secondaryTasks: Array<
      [Exclude<SnapshotSection, "health">, string | undefined, (body: unknown) => void]
    > = [
      [
        "stats",
        app.catalog ? `${app.catalog.endpoint}?limit=1&page=1` : app.statsEndpoint,
        (body) => (data.stats = app.catalog ? catalogStats(body, app.catalog.key) : normalizeStats(body)),
      ],
      ["monitoring", app.monitoringEndpoint, (body) => (data.monitoring = normalizeMonitoring(body))],
      ["activities", app.activitiesEndpoint, (body) => (data.activities = summarizeActivities(body, latestLimit))],
      ["reviews", app.reviewsEndpoint, (body) => (data.reviews = summarizeReviews(body, latestLimit))],
      ["orders", app.ordersEndpoint, (body) => (data.orders = summarizeOrders(body, latestLimit))],
    ];

    if (!app.healthEndpoint) {
      data.health = null;
    } else {
      try {
        const healthResponse = await this.http.get(app.baseUrl, app.healthEndpoint, app.rateLimitFallbackUrl);
        this.upstreamCache?.seed(app.id, app.healthEndpoint, healthResponse.body);
        data.health = normalizeHealth(healthResponse.body, healthResponse.latencyMs);
      } catch (error) {
        const healthError = describeUpstreamError(error);
        errors.health = healthError;
        // An unreachable backend is a fact worth showing, not stale data.
        if (healthError !== "HTTP 429") data.health = unreachableHealth();

        // When the host itself is unreachable or returning 5xx/429/408, skip
        // firing 5 more retry storms against the same dead server.
        if (healthError === "HTTP 429" || isRetryableError(error)) {
          for (const [section, endpoint] of secondaryTasks) {
            if (!endpoint) {
              data[section] = null;
            } else {
              errors[section] = healthError;
            }
          }

          return { data, errors };
        }
      }
    }

    for (const [section, endpoint, apply] of secondaryTasks) {
      if (!endpoint) {
        data[section] = null;
        continue;
      }
      try {
        const response = await this.http.get(app.baseUrl, endpoint, app.rateLimitFallbackUrl);
        apply(response.body);
        this.upstreamCache?.seed(app.id, endpoint, response.body);
      } catch (error) {
        errors[section] = describeUpstreamError(error);
      }
    }

    return { data, errors };
  }
}

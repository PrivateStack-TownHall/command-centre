import { Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { ResolvedApplication } from "../config/applications.config";
import type { AppEnv } from "../config/env.validation";
import { APPLICATIONS_TOKEN, CLOCK_TOKEN, type Clock } from "../config/tokens";
import { ApplicationSourceService } from "../sources/application-source.service";

import { SnapshotsRepository } from "./snapshots.repository";
import {
  emptySnapshotData,
  type AppSnapshotData,
  type SectionErrors,
  type SnapshotFreshness,
  type SnapshotRecord,
} from "./snapshot.types";

export interface AppSnapshotView extends AppSnapshotData {
  id: string;
  name: string;
  emoji: string;
  group: string;
  deployed: boolean;
  freshness: SnapshotFreshness;
  /** A refresh is running right now; newer data will follow. */
  refreshing: boolean;
  fetchedAt: string | null;
  ageSeconds: number | null;
  errors: SectionErrors;
}

export interface SnapshotsOverview {
  generatedAt: string;
  summary: {
    total: number;
    deployed: number;
    fresh: number;
    stale: number;
    missing: number;
    notDeployed: number;
    refreshing: number;
  };
  applications: AppSnapshotView[];
}

export interface ManualRefreshResult {
  appId: string;
  accepted: boolean;
  reason?: "not-deployed" | "too-recent" | "unknown-application";
}

/** History older than this is deleted at most once per hour. */
const PRUNE_EVERY_MS = 60 * 60 * 1000;

/**
 * Stale-while-revalidate over stored snapshots:
 *  - reads always answer immediately from the database;
 *  - concurrent reads coalesce onto one DB query;
 *  - apps whose snapshot is older than the TTL (or missing) are refreshed in
 *    the background, one refresh per app at a time;
 *  - nothing refreshes while nobody is looking, so sleeping backends are only
 *    woken when the dashboard is actually used.
 */
@Injectable()
export class SnapshotsService {
  readonly logger = new Logger(SnapshotsService.name);

  /** Refreshes running in this instance, so one page load starts one each. */
  readonly inFlight = new Map<string, Promise<void>>();
  readonly appsById: Map<string, ResolvedApplication>;

  /** Coalesces concurrent full-table reads (e.g. /dashboard + /monitoring). */
  private pendingFindAll: Promise<Map<string, SnapshotRecord>> | null = null;

  readonly ttlSeconds: number;
  readonly lockSeconds: number;
  readonly manualRefreshMinSeconds: number;
  readonly latestItemsLimit: number;
  readonly historyRetentionDays: number;

  lastPrunedAt = 0;

  constructor(
    readonly repository: SnapshotsRepository,
    readonly source: ApplicationSourceService,
    config: ConfigService<AppEnv, true>,
    @Inject(APPLICATIONS_TOKEN) readonly applications: ResolvedApplication[],
    @Inject(CLOCK_TOKEN) readonly clock: Clock,
  ) {
    this.appsById = new Map(applications.map((app) => [app.id, app]));
    this.ttlSeconds = config.get("SNAPSHOT_TTL_SECONDS", { infer: true });
    this.lockSeconds = config.get("REFRESH_LOCK_SECONDS", { infer: true });
    this.manualRefreshMinSeconds = config.get("MANUAL_REFRESH_MIN_SECONDS", { infer: true });
    this.latestItemsLimit = config.get("LATEST_ITEMS_LIMIT", { infer: true });
    this.historyRetentionDays = config.get("HEALTH_HISTORY_RETENTION_DAYS", { infer: true });
  }

  /** O(1) lookup for a configured application by id. */
  findApplication(appId: string): ResolvedApplication | undefined {
    return this.appsById.get(appId);
  }

  /** Every application's snapshot, refreshing the stale ones in the background. */
  async getSnapshots(): Promise<AppSnapshotView[]> {
    const records = await this.findRecords();
    const now = this.clock();

    return this.applications.map((app) => {
      const record = records.get(app.id);
      const freshness = this.freshnessOf(app, record, now);

      if (freshness === "stale" || freshness === "missing") {
        this.refreshInBackground(app);
      }

      return this.toView(app, record, freshness, now);
    });
  }

  /** Overview payload for GET /snapshots with freshness breakdown. */
  async getSnapshotsOverview(): Promise<SnapshotsOverview> {
    const applications = await this.getSnapshots();

    let deployed = 0;
    let fresh = 0;
    let stale = 0;
    let missing = 0;
    let notDeployed = 0;
    let refreshing = 0;

    for (const app of applications) {
      if (app.deployed) deployed += 1;
      if (app.refreshing) refreshing += 1;

      switch (app.freshness) {
        case "fresh":
          fresh += 1;
          break;
        case "stale":
          stale += 1;
          break;
        case "missing":
          missing += 1;
          break;
        case "not-deployed":
          notDeployed += 1;
          break;
      }
    }

    return {
      generatedAt: this.clock().toISOString(),
      summary: {
        total: applications.length,
        deployed,
        fresh,
        stale,
        missing,
        notDeployed,
        refreshing,
      },
      applications,
    };
  }

  /** Single application snapshot via PK lookup; triggers refresh if stale/missing. */
  async getSnapshot(appId: string): Promise<AppSnapshotView> {
    const app = this.appsById.get(appId);

    if (!app) {
      const known = this.applications.map((item) => item.id).join(", ");
      throw new NotFoundException(`Unknown application "${appId}". Known: ${known}`);
    }

    const record = app.deployed ? (await this.repository.findByAppId(app.id)) ?? undefined : undefined;
    const now = this.clock();
    const freshness = this.freshnessOf(app, record, now);

    if (freshness === "stale" || freshness === "missing") {
      this.refreshInBackground(app);
    }

    return this.toView(app, record, freshness, now);
  }

  /** Refresh on request (e.g. a "Refresh now" button), rate-limited per app unless `force` is true. */
  async requestRefresh(appId?: string, force = false): Promise<ManualRefreshResult[]> {
    if (appId) {
      const app = this.appsById.get(appId);
      if (!app) {
        return [{ appId, accepted: false, reason: "unknown-application" }];
      }
      if (!app.deployed) {
        return [{ appId: app.id, accepted: false, reason: "not-deployed" }];
      }

      if (!force) {
        const record = await this.repository.findByAppId(app.id);
        const now = this.clock().getTime();
        if (this.isTooRecent(record?.fetchedAt, now)) {
          return [{ appId: app.id, accepted: false, reason: "too-recent" }];
        }
      }

      this.refreshInBackground(app);
      return [{ appId: app.id, accepted: true }];
    }

    const records = force ? null : await this.findRecords();
    const now = this.clock().getTime();

    return this.applications.map((app) => {
      if (!app.deployed) {
        return { appId: app.id, accepted: false, reason: "not-deployed" };
      }

      if (!force && this.isTooRecent(records?.get(app.id)?.fetchedAt, now)) {
        return { appId: app.id, accepted: false, reason: "too-recent" };
      }

      this.refreshInBackground(app);

      return { appId: app.id, accepted: true };
    });
  }

  /** Resolves once every background refresh started so far has finished. */
  async waitForRefreshes(): Promise<void> {
    while (this.inFlight.size > 0) {
      await Promise.allSettled([...this.inFlight.values()]);
    }
  }

  /** Coalesces concurrent full reads onto a single repository call. */
  async findRecords(): Promise<Map<string, SnapshotRecord>> {
    if (this.pendingFindAll) return this.pendingFindAll;

    const query = this.repository
      .findAll()
      .then((records) => new Map(records.map((record) => [record.appId, record])))
      .finally(() => {
        if (this.pendingFindAll === query) {
          this.pendingFindAll = null;
        }
      });

    this.pendingFindAll = query;
    return query;
  }

  freshnessOf(
    app: ResolvedApplication,
    record: SnapshotRecord | undefined,
    now: Date,
  ): SnapshotFreshness {
    if (!app.deployed) return "not-deployed";
    if (!record?.fetchedAt) return "missing";

    const ageMs = now.getTime() - record.fetchedAt.getTime();

    return ageMs > this.ttlSeconds * 1000 ? "stale" : "fresh";
  }

  refreshInBackground(app: ResolvedApplication) {
    if (this.inFlight.has(app.id)) return;

    const task = this.refresh(app)
      .catch((error: unknown) =>
        this.logger.error(`Refreshing ${app.id} failed`, error as Error),
      )
      .finally(() => this.inFlight.delete(app.id));

    this.inFlight.set(app.id, task);
  }

  async refresh(app: ResolvedApplication): Promise<void> {
    const acquired = await this.repository.tryAcquireRefreshLock(app.id, this.lockSeconds);

    if (!acquired) return;

    try {
      // Single-row lookup instead of scanning all 12 snapshots.
      const existing = await this.repository.findByAppId(app.id);
      const previous = existing?.data ?? emptySnapshotData();

      const { data, errors } = await this.source.collect(app, previous, this.latestItemsLimit);
      const fetchedAt = this.clock();

      // The app_snapshots row already exists (created/updated by tryAcquireRefreshLock),
      // so saving the snapshot and appending the health check can run concurrently.
      const writes: Array<Promise<void>> = [
        this.repository.saveRefreshResult(app.id, data, errors, fetchedAt),
      ];

      if (data.health && errors.health !== "HTTP 429") {
        writes.push(
          this.repository.recordHealthCheck(app.id, {
            status: data.health.status,
            reachable: data.health.reachable,
            latencyMs: data.health.latencyMs,
          }),
        );
      }

      await Promise.all(writes);

      const failed = Object.keys(errors);

      if (failed.length > 0) {
        this.logger.warn(`${app.id}: refreshed with errors in ${failed.join(", ")}`);
      }

      await this.pruneHistory();
    } catch (error) {
      await this.repository.releaseRefreshLock(app.id);
      throw error;
    }
  }

  /** Keeps the history table small; runs at most once an hour. */
  async pruneHistory(): Promise<void> {
    const now = this.clock().getTime();

    if (now - this.lastPrunedAt < PRUNE_EVERY_MS) return;

    this.lastPrunedAt = now;

    const before = new Date(now - this.historyRetentionDays * 24 * 60 * 60 * 1000);
    const removed = await this.repository.deleteHealthChecksBefore(before);

    if (removed > 0) {
      this.logger.log(`Removed ${removed} health checks older than ${this.historyRetentionDays} days`);
    }
  }

  toView(
    app: ResolvedApplication,
    record: SnapshotRecord | undefined,
    freshness: SnapshotFreshness,
    now: Date,
  ): AppSnapshotView {
    const data = record?.data ?? emptySnapshotData();
    const lockAgeMs = record?.refreshStartedAt
      ? now.getTime() - record.refreshStartedAt.getTime()
      : null;

    return {
      id: app.id,
      name: app.name,
      emoji: app.emoji,
      group: app.group,
      deployed: app.deployed,
      freshness,
      refreshing:
        this.inFlight.has(app.id) ||
        (lockAgeMs !== null && lockAgeMs < this.lockSeconds * 1000),
      fetchedAt: record?.fetchedAt?.toISOString() ?? null,
      ageSeconds: record?.fetchedAt
        ? Math.round((now.getTime() - record.fetchedAt.getTime()) / 1000)
        : null,
      errors: record?.errors ?? {},
      health: data.health,
      stats: data.stats,
      monitoring: data.monitoring,
      activities: data.activities,
      reviews: data.reviews,
      orders: data.orders,
    };
  }

  private isTooRecent(fetchedAt: Date | null | undefined, nowMs: number): boolean {
    return Boolean(
      fetchedAt && nowMs - fetchedAt.getTime() < this.manualRefreshMinSeconds * 1000,
    );
  }
}

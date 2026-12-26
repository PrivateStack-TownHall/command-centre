import { Injectable, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { AppEnv } from "../config/env.validation";
import { SnapshotsRepository } from "../snapshots/snapshots.repository";
import { SnapshotsService } from "../snapshots/snapshots.service";

import { averageLatency, uptimePercent } from "./uptime";

export type MonitoringState = "online" | "offline" | "unknown" | "not-deployed";

@Injectable()
export class MonitoringService {
  readonly uptimeWindowHours: number;

  constructor(
    readonly snapshots: SnapshotsService,
    readonly repository: SnapshotsRepository,
    config: ConfigService<AppEnv, true>,
  ) {
    this.uptimeWindowHours = config.get("UPTIME_WINDOW_HOURS", { infer: true });
  }

  /** Health of every application, with uptime over the configured window. */
  async getMonitoring() {
    const now = this.snapshots.clock();
    const since = this.hoursAgo(this.uptimeWindowHours, now);

    const [views, counts] = await Promise.all([
      this.snapshots.getSnapshots(),
      this.repository.countHealthChecksSince(since),
    ]);

    const summary = {
      total: views.length,
      online: 0,
      offline: 0,
      unknown: 0,
      notDeployed: 0,
    };

    const applications = views.map((app) => {
      const state = stateOf(app);
      const appCounts = counts.get(app.id);

      if (state === "online") summary.online += 1;
      else if (state === "offline") summary.offline += 1;
      else if (state === "unknown") summary.unknown += 1;
      else summary.notDeployed += 1;

      return {
        id: app.id,
        name: app.name,
        emoji: app.emoji,
        group: app.group,
        state,
        health: app.health,
        uptimePercent: uptimePercent(appCounts),
        checksCounted: appCounts?.total ?? 0,
        freshness: app.freshness,
        refreshing: app.refreshing,
        fetchedAt: app.fetchedAt,
        ageSeconds: app.ageSeconds,
        error: app.errors.health ?? null,
      };
    });

    return {
      generatedAt: now.toISOString(),
      uptimeWindowHours: this.uptimeWindowHours,
      summary,
      applications,
    };
  }

  /** Stored health checks of one application, for an uptime/latency chart. */
  async getHistory(appId: string, hours: number) {
    const app = this.snapshots.findApplication(appId);

    if (!app) {
      const known = this.snapshots.applications.map((item) => item.id).join(", ");

      throw new NotFoundException(`Unknown application "${appId}". Known: ${known}`);
    }

    const since = this.hoursAgo(hours, this.snapshots.clock());
    const checks = await this.repository.findHealthChecks(appId, since);

    let upCount = 0;
    const latencies: Array<number | null> = [];
    const serializedChecks = checks.map((check) => {
      if (check.status === "UP") upCount += 1;
      latencies.push(check.latencyMs);

      return {
        status: check.status,
        reachable: check.reachable,
        latencyMs: check.latencyMs,
        checkedAt: check.checkedAt.toISOString(),
      };
    });

    return {
      id: app.id,
      name: app.name,
      emoji: app.emoji,
      since: since.toISOString(),
      hours,
      uptimePercent: uptimePercent({ total: checks.length, up: upCount }),
      averageLatencyMs: averageLatency(latencies),
      checks: serializedChecks,
    };
  }

  /** An app id to show in error messages and examples. */
  exampleAppId(): string {
    const deployed = this.snapshots.applications.find((app) => app.deployed);

    return deployed?.id ?? this.snapshots.applications[0]?.id ?? "kings-brew";
  }

  hoursAgo(hours: number, now: Date = this.snapshots.clock()): Date {
    return new Date(now.getTime() - hours * 60 * 60 * 1000);
  }
}

function stateOf(app: { deployed: boolean; health: { status: string } | null }): MonitoringState {
  if (!app.deployed) return "not-deployed";
  if (!app.health) return "unknown";

  return app.health.status === "UP" ? "online" : "offline";
}

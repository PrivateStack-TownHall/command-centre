import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";

import { UpstreamHttpClient } from "../common/http/upstream-http.client";
import type { ResolvedApplication } from "../config/applications.config";
import { APPLICATIONS_TOKEN, CLOCK_TOKEN, type Clock } from "../config/tokens";

interface CacheEntry {
  body: unknown;
  fetchedAtMs: number;
}

/** Fresh window where cached responses are served with zero upstream traffic. */
export const UPSTREAM_FRESH_TTL_MS = 5 * 60 * 1000;

/** Stale-while-revalidate window: serve cached data immediately and refresh in background. */
export const UPSTREAM_STALE_TTL_MS = 24 * 60 * 60 * 1000;

const MAX_CACHE_ENTRIES = 500;

export function buildCanonicalEndpoint(
  rawPath: string,
  query?: Record<string, unknown>,
): string {
  const normalizedPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  if (
    normalizedPath.includes("..") ||
    normalizedPath.includes("://") ||
    normalizedPath.startsWith("//")
  ) {
    throw new BadRequestException("Invalid upstream endpoint path");
  }

  if (!query) return normalizedPath;

  const params = new URLSearchParams();
  for (const key of Object.keys(query).sort()) {
    const val = query[key];
    if (val === undefined || val === null || val === "") continue;
    if (Array.isArray(val)) {
      for (const item of val) params.append(key, String(item));
    } else if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
      params.set(key, String(val));
    }
  }

  const qs = params.toString();
  return qs ? `${normalizedPath}?${qs}` : normalizedPath;
}

/**
 * Read-only Stale-While-Revalidate cache in front of every ecosystem backend.
 * Prevents browser tabs from waiting 30-60s on sleeping Render Free Tier instances.
 */
@Injectable()
export class UpstreamCacheService {
  readonly logger = new Logger(UpstreamCacheService.name);
  readonly cache = new Map<string, CacheEntry>();
  readonly inFlight = new Map<string, Promise<unknown>>();
  readonly appsById: Map<string, ResolvedApplication>;

  constructor(
    readonly http: UpstreamHttpClient,
    @Inject(APPLICATIONS_TOKEN) applications: ResolvedApplication[],
    @Inject(CLOCK_TOKEN) readonly clock: Clock,
  ) {
    this.appsById = new Map(applications.map((app) => [app.id, app]));
  }

  /** Seeds the cache from responses already collected during snapshot refresh. */
  seed(appId: string, endpoint: string, body: unknown): void {
    const canonical = buildCanonicalEndpoint(endpoint);
    this.setEntry(`${appId}:${canonical}`, body);
  }

  async get(
    appId: string,
    rawPath: string,
    query?: Record<string, unknown>,
  ): Promise<unknown> {
    const app = this.appsById.get(appId);
    if (!app) {
      throw new NotFoundException(`Unknown application "${appId}"`);
    }
    if (!app.deployed) {
      throw new ServiceUnavailableException(`Application "${appId}" is not deployed`);
    }

    const endpoint = buildCanonicalEndpoint(rawPath, query);
    const key = `${app.id}:${endpoint}`;
    const entry = this.cache.get(key);
    const nowMs = this.clock().getTime();

    if (entry) {
      const ageMs = nowMs - entry.fetchedAtMs;

      if (ageMs <= UPSTREAM_FRESH_TTL_MS) {
        this.touchEntry(key, entry);
        return entry.body;
      }

      if (ageMs <= UPSTREAM_STALE_TTL_MS) {
        this.touchEntry(key, entry);
        this.refreshInBackground(key, app, endpoint);
        return entry.body;
      }
    }

    return this.fetchAndStore(key, app, endpoint);
  }

  /** Runtime cache statistics for diagnostics. */
  getStats() {
    return {
      entries: this.cache.size,
      maxEntries: MAX_CACHE_ENTRIES,
      inFlight: this.inFlight.size,
      freshTtlMs: UPSTREAM_FRESH_TTL_MS,
      staleTtlMs: UPSTREAM_STALE_TTL_MS,
    };
  }

  private touchEntry(key: string, entry: CacheEntry): void {
    this.cache.delete(key);
    this.cache.set(key, entry);
  }

  refreshInBackground(key: string, app: ResolvedApplication, endpoint: string): void {
    if (this.inFlight.has(key)) return;

    void this.fetchAndStore(key, app, endpoint).catch((error: unknown) => {
      this.logger.warn(
        `Background revalidate failed for ${app.id}${endpoint}: ${(error as Error).message}`,
      );
    });
  }

  async fetchAndStore(
    key: string,
    app: ResolvedApplication,
    endpoint: string,
  ): Promise<unknown> {
    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const promise = (async () => {
      const response = await this.http.get(app.baseUrl, endpoint, app.rateLimitFallbackUrl);
      this.setEntry(key, response.body);
      return response.body;
    })().finally(() => {
      this.inFlight.delete(key);
    });

    this.inFlight.set(key, promise);
    return promise;
  }

  setEntry(key: string, body: unknown): void {
    if (!this.cache.has(key) && this.cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    // Re-insert so recently written keys move to the end.
    this.cache.delete(key);
    this.cache.set(key, { body, fetchedAtMs: this.clock().getTime() });
  }
}

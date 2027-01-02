import http from "node:http";
import https from "node:https";

import { HttpException, Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import axios, { type AxiosInstance } from "axios";

import {
  isRetryableError,
  MAX_RETRIES,
  REQUEST_TIMEOUT_MS,
  retryDelayMs,
} from "./retry";

export interface UpstreamResponse {
  body: unknown;
  /** Duration of the attempt that succeeded, in milliseconds. */
  latencyMs: number;
  /** Retries needed before it succeeded (0 = first try). */
  retries: number;
}

export type Sleep = (ms: number) => Promise<void>;

const defaultSleep: Sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const RENDER_REQUEST_INTERVAL_MS = 1500;

function retryAfterMs(value: unknown, now: number): number {
  if (typeof value !== "string" || !value.trim()) return 60_000;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - now) : 60_000;
}

/** HTTP client for the ecosystem's backends: keep-alive pooling, long timeout,
 *  and retry with backoff for the failures a cold start produces. */
@Injectable()
export class UpstreamHttpClient implements OnModuleDestroy {
  private readonly logger = new Logger(UpstreamHttpClient.name);
  private readonly blockedUntil = new Map<string, number>();
  private readonly inFlight = new Map<string, Promise<UpstreamResponse>>();
  private nextRenderStart = 0;
  readonly httpAgent: http.Agent;
  readonly httpsAgent: https.Agent;
  readonly http: AxiosInstance;

  constructor() {
    this.httpAgent = new http.Agent({ keepAlive: true, maxSockets: 24 });
    this.httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 24 });
    this.http = axios.create({
      timeout: REQUEST_TIMEOUT_MS,
      httpAgent: this.httpAgent,
      httpsAgent: this.httpsAgent,
      headers: { Accept: "application/json" },
    });
  }

  onModuleDestroy(): void {
    this.httpAgent.destroy();
    this.httpsAgent.destroy();
  }

  /** Overridable in tests to avoid real waiting. */
  sleep: Sleep = defaultSleep;

  get(baseUrl: string, path: string, fallbackUrl?: string): Promise<UpstreamResponse> {
    // The dashboard collector and the read-only proxy may ask for the same URL together.
    const key = JSON.stringify([baseUrl, path, fallbackUrl]);
    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const result = this.getWithFallback(baseUrl, path, fallbackUrl).finally(() => {
      this.inFlight.delete(key);
    });
    this.inFlight.set(key, result);
    return result;
  }

  private async getWithFallback(
    baseUrl: string,
    path: string,
    fallbackUrl?: string,
  ): Promise<UpstreamResponse> {
    try {
      return await this.request(baseUrl, path);
    } catch (error) {
      if (!fallbackUrl || !(error instanceof HttpException) || error.getStatus() !== 429) {
        throw error;
      }
      this.logger.warn(`HTTP 429 from ${new URL(baseUrl).origin}; using configured fallback`);
      try {
        return await this.request(fallbackUrl, path);
      } catch {
        // The original rate limit still applies if the local instance is offline.
        throw error;
      }
    }
  }

  private async request(baseUrl: string, path: string): Promise<UpstreamResponse> {
    const { origin, hostname } = new URL(baseUrl);
    const isRender = hostname.endsWith(".onrender.com");
    let attempt = 0;

    for (;;) {
      if ((this.blockedUntil.get(origin) ?? 0) > Date.now()) {
        throw new HttpException("HTTP 429", 429);
      }
      // Spread simultaneous dashboard refreshes across the shared Render gateway.
      if (isRender) {
        const now = Date.now();
        const start = Math.max(now, this.nextRenderStart);
        this.nextRenderStart = start + RENDER_REQUEST_INTERVAL_MS;
        if (start > now) await this.sleep(start - now);
      }
      if ((this.blockedUntil.get(origin) ?? 0) > Date.now()) {
        throw new HttpException("HTTP 429", 429);
      }
      const startedAt = Date.now();

      try {
        const response = await this.http.get(`${baseUrl}${path}`);

        return {
          body: response.data,
          latencyMs: Date.now() - startedAt,
          retries: attempt,
        };
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 429) {
          const now = Date.now();
          const delay = retryAfterMs(error.response.headers["retry-after"], now);
          this.blockedUntil.set(origin, now + delay);
          // A challenge page is not a transient API response. Keep the cached data.
          if (error.response.headers["cf-mitigated"] === "challenge" ||
              delay > 15_000 || attempt >= MAX_RETRIES) {
            throw new HttpException("HTTP 429", 429);
          }
          await this.sleep(Math.max(delay, retryDelayMs(attempt)));
          attempt += 1;
          continue;
        }
        if (attempt >= MAX_RETRIES || !isRetryableError(error)) {
          throw error;
        }

        await this.sleep(retryDelayMs(attempt));
        attempt += 1;
      }
    }
  }
}

/** Short, log-friendly description of an upstream failure. */
export function describeUpstreamError(error: unknown): string {
  if (error instanceof HttpException) return `HTTP ${error.getStatus()}`;
  if (axios.isAxiosError(error)) {
    if (error.response) return `HTTP ${error.response.status}`;
    if (error.code) return error.code;
  }

  return error instanceof Error ? error.message : "Unknown error";
}

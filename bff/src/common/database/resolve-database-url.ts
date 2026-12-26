import * as fs from "node:fs";
import * as path from "node:path";
import { Client } from "pg";

export const DEFAULT_LOCAL_DATABASE_URL =
  "postgresql://postgres:admin@localhost:1000/command_centre_bff";

export interface ResolvedDatabase {
  url: string;
  source: "primary" | "local";
}

export function loadEnvFile(envPath = path.resolve(process.cwd(), ".env")): void {
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export function isUsableDatabaseUrl(url?: string): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("<") || trimmed.includes(">")) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "postgres:" || parsed.protocol === "postgresql:";
  } catch {
    return false;
  }
}

export async function canConnectDatabase(
  connectionString: string,
  timeoutMs = 3000,
): Promise<boolean> {
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: timeoutMs,
  });

  try {
    await client.connect();
    await client.query("SELECT 1");
    return true;
  } catch {
    return false;
  } finally {
    await client.end().catch(() => undefined);
  }
}

export async function resolveDatabaseUrl(
  probe: (url: string, timeoutMs?: number) => Promise<boolean> = canConnectDatabase,
): Promise<ResolvedDatabase> {
  loadEnvFile();

  const primaryUrl = process.env.DATABASE_URL?.trim();
  const fallbackUrl =
    process.env.LOCAL_DATABASE_URL?.trim() || DEFAULT_LOCAL_DATABASE_URL;

  if (isUsableDatabaseUrl(primaryUrl)) {
    const reachable = await probe(primaryUrl);
    if (reachable) {
      process.env.DATABASE_URL = primaryUrl;
      const host = new URL(primaryUrl).host;
      console.log(`[Database] Connected to primary database (${host})`);
      return { url: primaryUrl, source: "primary" };
    }

    const host = new URL(primaryUrl).host;
    console.warn(
      `[Database] Primary database (${host}) is unreachable. Falling back to local PostgreSQL (localhost:1000).`,
    );
  } else {
    console.warn(
      "[Database] Primary DATABASE_URL (Neon) is not configured. Falling back to local PostgreSQL (localhost:1000).",
    );
  }

  process.env.DATABASE_URL = fallbackUrl;
  return { url: fallbackUrl, source: "local" };
}

/**
 * Runs a Prisma command using DATABASE_URL if reachable (Neon),
 * or automatically falls back to LOCAL_DATABASE_URL (localhost:1000).
 */
import { spawn } from "node:child_process";
import pg from "pg";

const DEFAULT_LOCAL = "postgresql://postgres:admin@localhost:1000/command_centre_bff";

function isUsable(url) {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("<") || trimmed.includes(">")) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "postgres:" || parsed.protocol === "postgresql:";
  } catch {
    return false;
  }
}

async function canConnect(url) {
  const client = new pg.Client({
    connectionString: url,
    connectionTimeoutMillis: 3000,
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

const primaryUrl = process.env.DATABASE_URL?.trim();
const fallbackUrl = process.env.LOCAL_DATABASE_URL?.trim() || DEFAULT_LOCAL;

let resolvedUrl = fallbackUrl;
if (isUsable(primaryUrl) && (await canConnect(primaryUrl))) {
  resolvedUrl = primaryUrl;
  console.log(`[DB] Using primary database (${new URL(primaryUrl).host})`);
} else {
  console.warn("[DB] Primary database (Neon) unavailable. Falling back to localhost:1000.");
}

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error("Usage: node scripts/with-db-fallback.mjs <command> [...args]");
  process.exit(1);
}

const child =
  process.platform === "win32"
    ? spawn([cmd, ...args].join(" "), {
        stdio: "inherit",
        shell: true,
        env: { ...process.env, DATABASE_URL: resolvedUrl },
      })
    : spawn(cmd, args, {
        stdio: "inherit",
        env: { ...process.env, DATABASE_URL: resolvedUrl },
      });

child.on("exit", (code) => process.exit(code ?? 1));

/**
 * Creates the database named in DATABASE_URL (or falls back to LOCAL_DATABASE_URL
 * on localhost:1000 when Neon is not configured or unreachable).
 *
 *   npm run db:create
 */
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

async function tryConnectAdmin(targetUrl) {
  const target = new URL(targetUrl);
  const name = decodeURIComponent(target.pathname.replace(/^\//, ""));
  if (!name) return null;

  const admin = new URL(targetUrl);
  admin.pathname = "/postgres";

  const client = new pg.Client({
    connectionString: admin.toString(),
    connectionTimeoutMillis: 3000,
  });

  try {
    await client.connect();
    return { client, name, host: target.host };
  } catch {
    await client.end().catch(() => undefined);
    return null;
  }
}

const primaryUrl = process.env.E2E_DATABASE_URL ?? process.env.DATABASE_URL;
const fallbackUrl = process.env.LOCAL_DATABASE_URL?.trim() || DEFAULT_LOCAL;

let conn = isUsable(primaryUrl) ? await tryConnectAdmin(primaryUrl) : null;

if (!conn) {
  console.warn("[db:create] Primary database (Neon) unavailable. Using fallback at localhost:1000.");
  conn = await tryConnectAdmin(fallbackUrl);
}

if (!conn) {
  console.error("Could not reach either primary PostgreSQL or fallback at localhost:1000.");
  process.exit(1);
}

const { client, name, host } = conn;
const { rowCount } = await client.query(
  "SELECT 1 FROM pg_database WHERE datname = $1",
  [name],
);

if (rowCount > 0) {
  console.log(`Database "${name}" already exists on ${host}.`);
} else {
  await client.query(`CREATE DATABASE "${name.replace(/"/g, '""')}"`);
  console.log(`Created database "${name}" on ${host}.`);
}

await client.end();

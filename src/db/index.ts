import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl =
  process.env.DATABASE_URL ??
  // Next imports dynamic route modules while collecting build metadata. A
  // harmless placeholder lets that compilation step complete; it is never
  // used to serve a request. Runtime still requires an explicit URL.
  (process.env.NEXT_PHASE === "phase-production-build"
    ? "postgresql://postgres:postgres@127.0.0.1:5432/saferide"
    : undefined);

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required. Copy .env.example to .env.local.");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);

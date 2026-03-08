import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL?.trim();
let _pool: pg.Pool | null = null;
let _db: ReturnType<typeof drizzle> | null = null;

if (connectionString) {
  _pool = new Pool({ connectionString });
  _db = drizzle(_pool, { schema });
}

export const pool = _pool;
export const db = _db;

/**
 * Verifies the database connection at startup. Does not throw.
 * Returns true if connected, false if skipped or failed (server continues in Supabase-only mode).
 */
export async function ensureDbConnected(): Promise<boolean> {
  if (!_pool || !_db) {
    console.warn("[db] DATABASE_URL not set - running in Supabase-only mode (no local Postgres)");
    return false;
  }
  try {
    const client = await _pool.connect();
    try {
      await client.query("SELECT 1");
      return true;
    } finally {
      client.release();
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn("[db] Postgres connection failed - running in Supabase-only mode:", msg);
    return false;
  }
}

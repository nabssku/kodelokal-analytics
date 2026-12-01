import { Pool } from "pg";

const globalForPool = globalThis as unknown as { _analyticsPool?: Pool };

export function hasDb() {
  return Boolean(process.env.DATABASE_URL);
}

export function pool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur");
  if (!globalForPool._analyticsPool) {
    globalForPool._analyticsPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 8_000,
      ssl: { rejectUnauthorized: false },
    });
  }
  return globalForPool._analyticsPool;
}

export async function q<T extends Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const result = await pool().query(sql, params);
  return result.rows as T[];
}

export async function safeQuery<T extends Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[] | null> {
  if (!hasDb()) return null;
  try {
    return await q<T>(sql, params);
  } catch (error) {
    console.error("[db]", (error as Error).message);
    return null;
  }
}
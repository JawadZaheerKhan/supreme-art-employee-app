import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

type DrizzleDb = ReturnType<typeof drizzle>;

// Neon's HTTP driver only talks to Neon, so anywhere else (the VPS, a local
// Postgres) uses the standard pg driver with a small connection pool. Both
// give the same Drizzle queries, and db.execute() returns { rows } either way.
// Neither path offers interactive transactions here: neon-http has none, so
// code written against this db must not rely on them.
function isNeon(url: string) {
  try { return new URL(url).hostname.endsWith('.neon.tech'); }
  catch { return false; }
}

function createDb(): DrizzleDb {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }
  if (isNeon(connectionString)) return drizzle(neon(connectionString));

  const pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 });
  // Without a listener, an idle connection dropped by the server (e.g. a
  // database restart) would crash the whole process.
  pool.on('error', e => console.error('Postgres pool:', e.message));
  return drizzlePg(pool) as unknown as DrizzleDb;
}

let _db: DrizzleDb | null = null;

export const db = new Proxy({} as DrizzleDb, {
  get(_target, prop: string) {
    if (!_db) _db = createDb();
    return (_db as any)[prop];
  }
});

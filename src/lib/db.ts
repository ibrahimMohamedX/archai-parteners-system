import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA_SQL } from './schema';

type QueryResult = { rows: any[] };
type Driver = {
  query: (text: string, params?: any[]) => Promise<QueryResult>;
  exec: (sql: string) => Promise<void>;
};

declare global {
  // eslint-disable-next-line no-var
  var __archaiDb: { driver: Promise<Driver>; schema: Promise<void> } | undefined;
}

function buildDriver(): Promise<Driver> {
  const url = (process.env.DATABASE_URL || '').trim();

  if (url) {
    const isLocal = /localhost|127\.0\.0\.1/.test(url);
    return import('pg').then(({ Pool }) => {
      const pool = new Pool({
        connectionString: url,
        max: 5,
        ssl: isLocal || /sslmode=disable/.test(url) ? undefined : { rejectUnauthorized: false },
      });
      return {
        query: (text: string, params?: any[]) => pool.query(text, params as any[]) as Promise<QueryResult>,
        exec: async (sql: string) => {
          await pool.query(sql);
        },
      };
    });
  }

  if (process.env.VERCEL) {
    throw new Error(
      'DATABASE_URL is not set. On Vercel the local file database cannot persist: connect a Postgres database (Neon, Supabase, Vercel Postgres) and set DATABASE_URL.'
    );
  }

  return import('@electric-sql/pglite').then(async ({ PGlite }) => {
    const dir = process.env.PGLITE_DIR || path.join(process.cwd(), '.data', 'pg');
    fs.mkdirSync(dir, { recursive: true });
    const db = await PGlite.create({ dataDir: dir });
    return {
      query: (text: string, params?: any[]) => db.query(text, params) as Promise<QueryResult>,
      exec: async (sql: string) => {
        await db.exec(sql);
      },
    };
  });
}

async function driver(): Promise<Driver> {
  if (!globalThis.__archaiDb) {
    const d = buildDriver();
    const schema = (async () => {
      const drv = await d;
      await drv.exec(SCHEMA_SQL);
    })();
    globalThis.__archaiDb = { driver: d, schema };
  }
  const entry = globalThis.__archaiDb!;
  await entry.schema;
  return entry.driver;
}

export async function q<T = any>(text: string, params: any[] = []): Promise<T[]> {
  const d = await driver();
  const res = await d.query(text, params);
  return res.rows as T[];
}

export async function one<T = any>(text: string, params: any[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

export function isPostgres(): boolean {
  return Boolean((process.env.DATABASE_URL || '').trim());
}

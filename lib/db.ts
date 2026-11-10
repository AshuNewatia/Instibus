import { Pool } from 'pg';
import type { PoolClient, PoolConfig } from 'pg';

export type DatabaseClient = PoolClient;
const databaseGlobal = globalThis as typeof globalThis & { _pgPool?: Pool };

if (!databaseGlobal._pgPool) {
  const config: PoolConfig = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      }
    : {
        user: process.env.PGUSER || 'postgres',
        host: process.env.PGHOST || 'localhost',
        database: process.env.PGDATABASE || 'instibus',
        password: String(process.env.PGPASSWORD || ''),
        port: Number(process.env.PGPORT) || 5432,
      };

  // Fallback if connectionString missed the password
  if (config.connectionString && !config.password && process.env.PGPASSWORD) {
    config.password = String(process.env.PGPASSWORD);
  }

  databaseGlobal._pgPool = new Pool(config);
}

const pool: Pool = databaseGlobal._pgPool;

export default pool;

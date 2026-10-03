import { Pool } from 'pg';

let pool;

if (!global._pgPool) {
  const config = process.env.DATABASE_URL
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

  global._pgPool = new Pool(config);
}

pool = global._pgPool;

export default pool;
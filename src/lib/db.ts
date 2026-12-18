import mysql from 'mysql2/promise';

declare global {
  // eslint-disable-next-line no-var
  var __mysqlPool: mysql.Pool | undefined;
}

function createPool(): mysql.Pool {
  const appEnv = (process.env.APP_ENV || '').trim().toLowerCase();
  const isVercel = process.env.VERCEL === '1';
  const isLocal =
    appEnv === 'local' || (!appEnv && !isVercel && process.env.NODE_ENV !== 'production');

  const host =
    process.env.ECOMMERCE_DB_HOST ||
    (isLocal ? 'localhost' : process.env.DB_HOST) ||
    'localhost';
  const user =
    process.env.ECOMMERCE_DB_USER ||
    (isLocal ? 'root' : process.env.DB_USER) ||
    'root';
  const password =
    process.env.ECOMMERCE_DB_PASSWORD ??
    (isLocal ? '' : process.env.DB_PASS) ??
    '';
  const database =
    process.env.ECOMMERCE_DB_NAME ||
    (isLocal ? 'ecommerce' : process.env.DB_NAME) ||
    'ecommerce';
  const port = Number(
    process.env.ECOMMERCE_DB_PORT ||
      (isLocal ? 3306 : process.env.DB_PORT) ||
      3306
  );

  const useSsl =
    process.env.ECOMMERCE_DB_SSL === 'true' ||
    (host !== 'localhost' && host !== '127.0.0.1');

  return mysql.createPool({
    host,
    user,
    password,
    database,
    port,
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });
}

export const pool: mysql.Pool = globalThis.__mysqlPool ?? createPool();

if (process.env.NODE_ENV !== 'production') {
  globalThis.__mysqlPool = pool;
}

export async function query<
  T extends mysql.RowDataPacket[] | mysql.ResultSetHeader = mysql.RowDataPacket[]
>(sql: string, params: unknown[] = []): Promise<T> {
  const [rows] = await pool.execute<T>(sql, params as never[]);
  return rows;
}

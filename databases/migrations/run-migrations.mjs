import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';

function loadEnv() {
  const env = {};
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return env;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
    if (m) env[m[1].trim()] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return env;
}

async function ensureColumn(conn, table, column, alterSql) {
  const [rows] = await conn.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  if (rows.length > 0) {
    console.log(`✔ ${table}.${column} — already exists`);
    return;
  }
  await conn.execute(alterSql);
  console.log(`✔ ${table}.${column} — added`);
}

async function main() {
  const env = loadEnv();
  const appEnv = (env.APP_ENV || process.env.APP_ENV || 'local').toLowerCase();
  const isLocal = appEnv === 'local';

  const host = env.ECOMMERCE_DB_HOST || (isLocal ? 'localhost' : env.DB_HOST) || 'localhost';
  const useSsl = env.ECOMMERCE_DB_SSL === 'true' || (host !== 'localhost' && host !== '127.0.0.1');

  const conn = await mysql.createConnection({
    host,
    user: env.ECOMMERCE_DB_USER || (isLocal ? 'root' : env.DB_USER) || 'root',
    password: env.ECOMMERCE_DB_PASSWORD ?? (isLocal ? '' : env.DB_PASS) ?? '',
    database: env.ECOMMERCE_DB_NAME || (isLocal ? 'ecommerce' : env.DB_NAME) || 'ecommerce',
    port: Number(env.ECOMMERCE_DB_PORT || (isLocal ? 3306 : env.DB_PORT) || 3306),
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  console.log('Running Node.js MySQL migrations...');

  await ensureColumn(conn, 'account', 'phone_number', 'ALTER TABLE account ADD COLUMN phone_number VARCHAR(32) NULL DEFAULT NULL AFTER bio');
  await ensureColumn(conn, 'account', 'sex', 'ALTER TABLE account ADD COLUMN sex VARCHAR(16) NULL DEFAULT NULL AFTER phone_number');
  await ensureColumn(conn, 'account', 'date_of_birth', 'ALTER TABLE account ADD COLUMN date_of_birth DATE NULL DEFAULT NULL AFTER sex');
  await ensureColumn(conn, 'account', 'address', 'ALTER TABLE account ADD COLUMN address VARCHAR(300) NULL DEFAULT NULL AFTER date_of_birth');
  await ensureColumn(conn, 'account', 'facebook_url', 'ALTER TABLE account ADD COLUMN facebook_url VARCHAR(255) NULL DEFAULT NULL AFTER address');
  await ensureColumn(conn, 'account', 'tiktok_url', 'ALTER TABLE account ADD COLUMN tiktok_url VARCHAR(255) NULL DEFAULT NULL AFTER facebook_url');
  await ensureColumn(conn, 'account', 'telegram_url', 'ALTER TABLE account ADD COLUMN telegram_url VARCHAR(255) NULL DEFAULT NULL AFTER tiktok_url');
  await ensureColumn(conn, 'account', 'instagram_url', 'ALTER TABLE account ADD COLUMN instagram_url VARCHAR(255) NULL DEFAULT NULL AFTER telegram_url');
  await ensureColumn(conn, 'account', 'youtube_url', 'ALTER TABLE account ADD COLUMN youtube_url VARCHAR(255) NULL DEFAULT NULL AFTER instagram_url');
  await ensureColumn(conn, 'account', 'local_avatar', 'ALTER TABLE account ADD COLUMN local_avatar VARCHAR(255) NULL DEFAULT NULL AFTER youtube_url');
  await ensureColumn(conn, 'account', 'cover_photo', 'ALTER TABLE account ADD COLUMN cover_photo VARCHAR(255) NULL DEFAULT NULL AFTER local_avatar');
  await ensureColumn(conn, 'account', 'is_active', 'ALTER TABLE account ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1');

  await ensureColumn(conn, 'account_sessions', 'ip_address', 'ALTER TABLE account_sessions ADD COLUMN ip_address VARCHAR(45) NULL DEFAULT NULL AFTER session_token');
  await ensureColumn(conn, 'account_sessions', 'user_agent', "ALTER TABLE account_sessions ADD COLUMN user_agent VARCHAR(255) NOT NULL DEFAULT '' AFTER ip_address");
  await ensureColumn(conn, 'account_sessions', 'last_seen_at', 'ALTER TABLE account_sessions ADD COLUMN last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
  await ensureColumn(conn, 'sales_orders', 'receipt_data', 'ALTER TABLE sales_orders ADD COLUMN receipt_data MEDIUMTEXT NULL DEFAULT NULL');

  await conn.end();
  console.log('Migrations complete.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

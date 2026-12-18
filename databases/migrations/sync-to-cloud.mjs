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

async function main() {
  const env = loadEnv();
  const [, , argHost, argPort, argUser, argPass] = process.argv;

  const cloudHost = argHost || env.CLOUD_DB_HOST || env.ECOMMERCE_DB_HOST;
  const cloudPort = Number(argPort || env.CLOUD_DB_PORT || env.ECOMMERCE_DB_PORT || 4000);
  const cloudUser = argUser || env.CLOUD_DB_USER || env.ECOMMERCE_DB_USER;
  const cloudPass = argPass ?? env.CLOUD_DB_PASSWORD ?? env.ECOMMERCE_DB_PASSWORD;
  const dbName = env.ECOMMERCE_DB_NAME || 'ecommerce';

  if (!cloudHost || !cloudUser || cloudPass === undefined) {
    console.error(
      'Usage: node databases/migrations/sync-to-cloud.mjs <HOST> <PORT> <USER> <PASSWORD>'
    );
    process.exit(1);
  }

  console.log('Connecting to local XAMPP MySQL...');
  const local = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: dbName,
    port: 3306,
  });

  console.log(`Connecting to Cloud MySQL (${cloudHost}:${cloudPort})...`);
  const cloud = await mysql.createConnection({
    host: cloudHost,
    user: cloudUser,
    password: cloudPass,
    port: cloudPort,
    ssl: { rejectUnauthorized: false },
  });

  await cloud.query(
    `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await cloud.query(`USE \`${dbName}\``);
  await cloud.query('SET FOREIGN_KEY_CHECKS = 0');

  const [tableRows] = await local.query('SHOW TABLES');
  const tables = tableRows.map((r) => String(Object.values(r)[0]));

  for (const table of tables) {
    const [createRes] = await local.query(`SHOW CREATE TABLE \`${table}\``);
    let createSql = String(createRes[0]['Create Table']);
    // TiDB compatibility: remove MariaDB/MySQL-specific COLLATE variants if needed
    createSql = createSql.replace(/COLLATE=utf8mb4_0900_ai_ci/g, 'COLLATE=utf8mb4_unicode_ci');

    await cloud.query(`DROP TABLE IF EXISTS \`${table}\``);
    await cloud.query(createSql);

    const [rows] = await local.query(`SELECT * FROM \`${table}\``);
    if (rows.length > 0) {
      const cols = Object.keys(rows[0]);
      const colList = cols.map((c) => `\`${c}\``).join(', ');
      const placeholders = cols.map(() => '?').join(', ');
      const insertSql = `INSERT INTO \`${table}\` (${colList}) VALUES (${placeholders})`;

      for (const row of rows) {
        const vals = cols.map((c) => row[c]);
        await cloud.execute(insertSql, vals);
      }
    }
    console.log(`✔ Synced ${table} (${rows.length} rows)`);
  }

  await cloud.query('SET FOREIGN_KEY_CHECKS = 1');
  await local.end();
  await cloud.end();
  console.log('\n🎉 All tables and data synced to Cloud MySQL successfully!');
}

main().catch((err) => {
  console.error('Sync failed:', err.message || err);
  process.exit(1);
});

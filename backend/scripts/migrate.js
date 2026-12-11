import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { hashPassword } from '../src/core/password.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function run() {
  // Follow Neon best practice: use direct (unpooled) connection for schema migrations
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED atau DATABASE_URL belum diatur di .env');
  }

  const client = new pg.Client({
    connectionString,
    ssl: connectionString.includes('neon.tech')
      ? { rejectUnauthorized: false }
      : undefined,
  });

  await client.connect();
  try {
    const schemaSql = await fs.readFile(
      path.join(rootDir, 'migrations', '001_init.sql'),
      'utf8'
    );
    await client.query(schemaSql);
    console.log('[MIGRATE] 001_init.sql berhasil diterapkan.');

    const seedSql = await fs.readFile(
      path.join(rootDir, 'seeds', '001_seed.sql'),
      'utf8'
    );
    await client.query(seedSql);
    console.log('[SEED] 001_seed.sql berhasil diterapkan.');

    await client.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2 AND password_hash IS NULL',
      [hashPassword('123456'), 'user_1']
    );
    await client.query(
      "UPDATE users SET email = 'admin.digimart@gmail.com' WHERE id = 'admin_1'"
    );
    console.log('[SEED] Password default user_1 & email admin_1 disiapkan.');
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error('[MIGRATE ERROR]', err);
  process.exit(1);
});

import 'dotenv/config';
import pg from 'pg';

const { Pool, types } = pg;

// Parse PostgreSQL BIGINT (OID 20) and NUMERIC (OID 1700) into JS numbers
types.setTypeParser(20, (val) => parseInt(val, 10));
types.setTypeParser(1700, (val) => parseFloat(val));

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('neon.tech')
    ? { rejectUnauthorized: false }
    : undefined,
});

export async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Executes a callback inside an atomic PostgreSQL transaction.
 */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

import pg from 'pg'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'

// Return DATE as 'YYYY-MM-DD', TIME as 'HH:MM', NUMERIC as number (no timezone surprises)
pg.types.setTypeParser(1082, (v) => v)
pg.types.setTypeParser(1083, (v) => v.slice(0, 5))
pg.types.setTypeParser(1700, (v) => parseFloat(v))

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
  max: 10,
})

export const query = (text, params) => pool.query(text, params)

export async function tx(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const out = await fn(client)
    await client.query('COMMIT')
    return out
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    client.release()
  }
}

export async function migrate() {
  const dir = path.dirname(fileURLToPath(import.meta.url))
  const sql = fs.readFileSync(path.join(dir, 'schema.sql'), 'utf8')
  await pool.query(sql)
  // Additive, idempotent feature migrations, applied in file-name order.
  const migrationsDir = path.join(dir, 'migrations')
  for (const f of fs.readdirSync(migrationsDir).filter((n) => n.endsWith('.sql')).sort()) {
    await pool.query(fs.readFileSync(path.join(migrationsDir, f), 'utf8'))
  }
}

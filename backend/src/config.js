import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

// Local development: read backend/.env (the README says `cp .env.example .env`, but Node does not load it by itself).
// Real environment variables always win, and on Render there is no .env file, so this does nothing there.
try {
  const envFile = fileURLToPath(new URL('../.env', import.meta.url))
  if (typeof process.loadEnvFile === 'function' && fs.existsSync(envFile)) process.loadEnvFile(envFile)
} catch {
  /* ignore a malformed .env; defaults below still apply */
}

const isProd = process.env.NODE_ENV === 'production'

export const config = {
  isProd,
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/society_portal',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-only-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  // Comma separated list of allowed frontend origins. Empty = reflect any origin.
  corsOrigins: (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
  // If set, only emails on this domain may self-register (e.g. "thapar.edu")
  allowedEmailDomain: (process.env.ALLOWED_EMAIL_DOMAIN || '').toLowerCase(),
  seedDemo: process.env.SEED_DEMO === 'true',
  seedPassword: process.env.SEED_PASSWORD || 'User@123',
  adminEmail: (process.env.ADMIN_EMAIL || '').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  maxUploadBytes: 10 * 1024 * 1024,
  // Public URL of the website; used to build account activation links.
  appUrl: (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, ''),
}

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET must be set in production')
}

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
}

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET must be set in production')
}

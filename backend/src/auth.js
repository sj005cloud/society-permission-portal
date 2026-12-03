import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { query } from './db.js'
import { forbidden, unauthorized, wrap } from './util.js'

export function signToken(user, societyId = null) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role, societyId },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  )
}

// Reads `Authorization: Bearer <jwt>` (or a `?token=` query param, only used for file downloads
// opened in a new browser tab, where headers cannot be set).
export const requireAuth = (opts = {}) =>
  wrap(async (req, _res, next) => {
    let token = null
    const h = req.headers.authorization
    if (h?.startsWith('Bearer ')) token = h.slice(7)
    else if (opts.allowQueryToken && typeof req.query.token === 'string') token = req.query.token
    if (!token) throw unauthorized()

    let payload
    try {
      payload = jwt.verify(token, config.jwtSecret)
    } catch {
      throw unauthorized('Invalid or expired token')
    }
    // Re-read the user so deactivation / role changes take effect immediately
    const { rows } = await query('SELECT id, name, email, role, is_active FROM users WHERE id = $1', [payload.userId])
    const u = rows[0]
    if (!u || !u.is_active) throw unauthorized('Account not found or disabled')
    req.user = { id: u.id, name: u.name, email: u.email, role: u.role }
    next()
  })

export const requireRole = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) return next(forbidden())
  next()
}

// ── membership helpers ───────────────────────────────────────────────────────
export async function memberships(userId, client = { query }) {
  const { rows } = await client.query(
    `SELECT m.society_id, m.role, m.title, m.joined_at FROM memberships m WHERE m.user_id = $1`,
    [userId],
  )
  return rows
}

export async function isGeneralSecretary(userId, societyId, client = { query }) {
  const { rows } = await client.query(
    `SELECT 1 FROM memberships WHERE user_id=$1 AND society_id=$2 AND role='GENERAL_SECRETARY'`,
    [userId, societyId],
  )
  return rows.length > 0
}

export async function isFacultyPresidentOf(userId, societyId, client = { query }) {
  const { rows } = await client.query(`SELECT 1 FROM societies WHERE id=$1 AND faculty_president_id=$2`, [societyId, userId])
  return rows.length > 0
}

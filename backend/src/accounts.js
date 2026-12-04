// Account provisioning for "Add Members" (General Secretary) and "Add General Secretary"
// (Faculty President), plus the activation flow both share.
import crypto from 'node:crypto'
import { z } from 'zod'
import { config } from './config.js'
import { badRequest, conflict, forbidden } from './util.js'

export const OFFICIAL_DOMAIN = 'thapar.edu'
const ACTIVATION_DAYS = 7

/** Zod schema for an official @thapar.edu address (normalised to lower case). */
export const officialEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .refine((e) => e.endsWith(`@${OFFICIAL_DOMAIN}`), { message: `Only @${OFFICIAL_DOMAIN} email addresses are allowed` })

export const personName = z.string().trim().min(2, 'Full name is required').max(100, 'Name is too long')

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest()

/**
 * Give `email` the membership `role` in `societyId`, creating a locked account if the person
 * has none yet. Returns { userId, provisioned, activationUrl?, expiresAt? }.
 * An existing, already-activated account is simply added to the society (no new link).
 * An account that is still pending activation gets a fresh link (older links are revoked).
 */
export async function provisionMembership(client, { societyId, name, email, role, title, invitedBy }) {
  const existing = (await client.query('SELECT id, role, is_active, pending_activation FROM users WHERE lower(email)=lower($1)', [email])).rows[0]
  if (existing && existing.role !== 'STUDENT') {
    throw forbidden('This email belongs to a faculty or administrative account and cannot be added as a society member')
  }
  if (existing && !existing.is_active) throw conflict('This account has been disabled by an administrator', 'ACCOUNT_DISABLED')

  let userId = existing?.id
  if (!userId) {
    // '!' never matches a bcrypt hash, so the account cannot sign in until it is activated.
    userId = (await client.query(
      `INSERT INTO users (name, email, password_hash, role, pending_activation) VALUES ($1,$2,'!','STUDENT',TRUE) RETURNING id`,
      [name, email])).rows[0].id
  }

  const current = (await client.query('SELECT role FROM memberships WHERE society_id=$1 AND user_id=$2', [societyId, userId])).rows[0]
  if (current?.role === 'GENERAL_SECRETARY' && role !== 'GENERAL_SECRETARY') {
    throw conflict('This person is already the General Secretary of this society', 'ALREADY_GS')
  }
  const membershipId = (await client.query(
    `INSERT INTO memberships (society_id, user_id, role, title) VALUES ($1,$2,$3,$4)
     ON CONFLICT (society_id, user_id) DO UPDATE SET role=EXCLUDED.role, title=EXCLUDED.title
     RETURNING id`,
    [societyId, userId, role, title || null])).rows[0].id

  const needsActivation = !existing || existing.pending_activation
  if (!needsActivation) return { userId, provisioned: false }

  await client.query(
    `UPDATE membership_invitations SET revoked_at=now() WHERE user_id=$1 AND accepted_at IS NULL AND revoked_at IS NULL`, [userId])
  const token = crypto.randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + ACTIVATION_DAYS * 86400000)
  await client.query(
    `INSERT INTO membership_invitations (society_id, email, role, title, token_hash, expires_at, invited_by, membership_id, name, user_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [societyId, email, role, title || null, hashToken(token), expiresAt, invitedBy, membershipId, name, userId])
  return { userId, provisioned: true, activationUrl: `${config.appUrl}/activate?token=${token}`, expiresAt }
}

/** Find a usable invitation for a raw token, or throw. */
export async function findInvitation(client, token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) throw badRequest('Invalid activation link', 'INVALID_TOKEN')
  const inv = (await client.query(
    `SELECT i.*, s.name AS society_name, u.name AS user_name, u.pending_activation
     FROM membership_invitations i JOIN societies s ON s.id=i.society_id JOIN users u ON u.id=i.user_id
     WHERE i.token_hash=$1`, [hashToken(token)])).rows[0]
  if (!inv || inv.revoked_at) throw badRequest('This activation link is invalid or has been replaced by a newer one', 'INVALID_TOKEN')
  if (inv.accepted_at || !inv.pending_activation) throw conflict('This account is already activated. Please sign in.', 'ALREADY_ACTIVATED')
  if (new Date(inv.expires_at) < new Date()) throw badRequest('This activation link has expired. Ask your General Secretary or Faculty President for a new one.', 'TOKEN_EXPIRED')
  return inv
}

import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { config } from '../config.js'
import multer from 'multer'
import { query, tx } from '../db.js'
import { memberships, requireAuth, signToken } from '../auth.js'
import { badRequest, conflict, forbidden, unauthorized, parse, wrap } from '../util.js'
import { findInvitation } from '../accounts.js'
import { hostelsForGender } from '../hostels.js'

const r = Router()

const nameParts = (n) => (n || '').trim().split(/\s+/)
const shortName = (n) => {
  const t = (n || '').trim()
  return t.length > 12 ? `${t.slice(0, 10)}..` : t
}

export async function userPayload(u) {
  const ms = await memberships(u.id)
  const gs = ms.find((m) => m.role === 'GENERAL_SECRETARY')
  const primary = gs || ms[0] || null
  return {
    id: u.id,
    name: u.name,
    shortName: shortName(nameParts(u.name)[0] || u.name),
    email: u.email,
    role: u.role,
    avatar: u.avatar || '/anon.jpeg',
    gender: u.gender || null,
    hostel: u.hostel || null,
    // Roll numbers belong to student accounts only; never exposed for faculty / admin accounts.
    rollNumber: u.role === 'STUDENT' ? u.roll_number || null : null,
    isActive: u.is_active,
    profileComplete: u.profile_complete,
    societyId: primary?.society_id || null,
    isGeneralSecretary: !!gs,
    memberships: ms.map((m) => ({ societyId: m.society_id, role: m.role, title: m.title, joinedAt: m.joined_at })),
  }
}

r.post('/login', wrap(async (req, res) => {
  const { email, password } = parse(z.object({ email: z.string().email(), password: z.string().min(1) }), req.body)
  const { rows } = await query('SELECT * FROM users WHERE lower(email) = lower($1)', [email.trim()])
  const u = rows[0]
  // same message either way: don't reveal which emails exist
  if (u?.pending_activation) throw forbidden('This account has not been activated yet. Use the activation link shared by your General Secretary or Faculty President.')
  if (!u || !(await bcrypt.compare(password, u.password_hash))) throw unauthorized('Invalid email or password')
  if (!u.is_active) throw unauthorized('This account has been disabled')
  const payload = await userPayload(u)
  res.json({
    message: 'Login successful',
    token: signToken(u, payload.societyId),
    userId: u.id,
    email: u.email,
    role: u.role,
    societyId: payload.societyId,
    user: payload,
  })
}))

// Self-registration for students (optionally limited to one email domain)
r.post('/register', wrap(async (req, res) => {
  const b = parse(z.object({ name: z.string().min(1), email: z.string().email(), password: z.string().min(8) }), req.body)
  const email = b.email.trim().toLowerCase()
  if (config.allowedEmailDomain && !email.endsWith(`@${config.allowedEmailDomain}`)) {
    throw badRequest(`Only @${config.allowedEmailDomain} email addresses can register`)
  }
  const exists = await query('SELECT 1 FROM users WHERE email=$1', [email])
  if (exists.rows.length) throw conflict('An account with this email already exists', 'EMAIL_TAKEN')
  const hash = await bcrypt.hash(b.password, 10)
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'STUDENT') RETURNING *`,
    [b.name.trim(), email, hash],
  )
  const payload = await userPayload(rows[0])
  res.status(201).json({ message: 'Registered', token: signToken(rows[0], null), userId: rows[0].id, email, role: 'STUDENT', societyId: null, user: payload })
}))

r.post('/logout', (_req, res) => res.json({ message: 'Logged out' })) // stateless JWT: client discards the token

r.get('/me', requireAuth(), wrap(async (req, res) => {
  const { rows } = await query('SELECT * FROM users WHERE id=$1', [req.user.id])
  res.json({ user: await userPayload(rows[0]) })
}))

// ── account activation (accounts provisioned by a General Secretary / Faculty President) ──
r.get('/activation/:token', wrap(async (req, res) => {
  const inv = await findInvitation({ query }, req.params.token)
  res.json({ name: inv.user_name, email: inv.email, society: inv.society_name, role: inv.role, expiresAt: inv.expires_at })
}))

r.post('/activate', wrap(async (req, res) => {
  const b = parse(z.object({ token: z.string(), password: z.string().min(8, 'Password must be at least 8 characters').max(128) }), req.body)
  const hash = await bcrypt.hash(b.password, 10)
  const user = await tx(async (c) => {
    const inv = await findInvitation(c, b.token)
    await c.query(`UPDATE membership_invitations SET accepted_at=now(), accepted_by=$2 WHERE id=$1`, [inv.id, inv.user_id])
    return (await c.query(
      `UPDATE users SET password_hash=$2, pending_activation=FALSE, updated_at=now() WHERE id=$1 AND pending_activation RETURNING *`,
      [inv.user_id, hash])).rows[0]
  })
  if (!user) throw conflict('This account is already activated. Please sign in.', 'ALREADY_ACTIVATED')
  const payload = await userPayload(user)
  res.json({ message: 'Account activated', token: signToken(user, payload.societyId), user: payload })
}))

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long').optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  hostel: z.string().optional(),
  graduationYear: z.coerce.number().int().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  avatar: z.string().optional(),
  // Students only. An empty string clears the saved value.
  rollNumber: z.string().trim().max(20, 'Roll number is too long').regex(/^[A-Za-z0-9/-]*$/, 'Roll number can only contain letters, digits, "-" and "/"').optional(),
})

async function updateProfile(req, res) {
  const b = parse(profileSchema, req.body)
  // Hostel must be one of the options for the (new or saved) gender; a hostel that no longer
  // fits a changed gender is cleared.
  const cur = (await query('SELECT gender, hostel FROM users WHERE id=$1', [req.user.id])).rows[0]
  const gender = b.gender ?? cur.gender
  if (b.hostel !== undefined && b.hostel !== '' && !hostelsForGender(gender).includes(b.hostel)) {
    throw badRequest(gender ? `"${b.hostel}" is not a hostel option for the selected gender` : 'Select your gender before choosing a hostel', 'INVALID_HOSTEL')
  }
  if (b.gender && b.hostel === undefined && cur.hostel && !hostelsForGender(b.gender).includes(cur.hostel)) {
    await query('UPDATE users SET hostel=NULL WHERE id=$1', [req.user.id])
  }
  if (b.email) {
    const dup = await query('SELECT 1 FROM users WHERE lower(email)=lower($1) AND id<>$2', [b.email, req.user.id])
    if (dup.rows.length) throw conflict('Email already in use', 'EMAIL_TAKEN')
  }
  // Roll number is a student-only field: ignored for faculty / ADOSA / DOSA / admin accounts.
  const setRoll = b.rollNumber !== undefined && req.user.role === 'STUDENT'
  if (setRoll && b.rollNumber) {
    const dup = await query('SELECT 1 FROM users WHERE lower(roll_number)=lower($1) AND id<>$2', [b.rollNumber, req.user.id])
    if (dup.rows.length) throw conflict('This roll number is already linked to another account', 'ROLL_NUMBER_TAKEN')
  }
  const { rows } = await query(
    `UPDATE users SET name=COALESCE($2,name), email=COALESCE(lower($3),email), phone=COALESCE($4,phone), hostel=COALESCE($5,hostel),
        graduation_year=COALESCE($6,graduation_year), gender=COALESCE($7,gender), avatar=COALESCE($8,avatar),
        roll_number = CASE WHEN $9::boolean THEN NULLIF($10::text, '') ELSE roll_number END,
        profile_complete = (COALESCE($4,phone) IS NOT NULL AND COALESCE($5,hostel) IS NOT NULL AND COALESCE($6,graduation_year) IS NOT NULL AND COALESCE($7,gender) IS NOT NULL),
        updated_at=now()
     WHERE id=$1 RETURNING *`,
    [req.user.id, b.name, b.email, b.phone, b.hostel, b.graduationYear, b.gender, b.avatar, setRoll, b.rollNumber ?? null],
  )
  res.json({ message: 'Profile updated', user: await userPayload(rows[0]) })
}
r.patch('/update', requireAuth(), wrap(updateProfile))
r.patch('/profile', requireAuth(), wrap(updateProfile))

r.patch('/change-password', requireAuth(), wrap(async (req, res) => {
  const b = parse(z.object({ oldPassword: z.string(), newPassword: z.string().min(8, 'at least 8 characters') }), req.body)
  const { rows } = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id])
  if (!(await bcrypt.compare(b.oldPassword, rows[0].password_hash))) throw badRequest('Current password is incorrect', 'WRONG_PASSWORD')
  await query('UPDATE users SET password_hash=$2, updated_at=now() WHERE id=$1', [req.user.id, await bcrypt.hash(b.newPassword, 10)])
  res.json({ message: 'Password changed' })
}))

// ── profile photograph ──────────────────────────────────────────────────────
const avatarUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } })
const AVATAR_MIME = new Set(['image/png', 'image/jpeg', 'image/webp'])

export const profile = Router()
profile.post('/avatar', requireAuth(), avatarUpload.single('avatar'), wrap(async (req, res) => {
  if (!req.file) throw badRequest('Attach an image in the "avatar" field')
  if (!AVATAR_MIME.has(req.file.mimetype)) throw badRequest('Profile photos must be PNG, JPG or WEBP images', 'UNSUPPORTED_TYPE')
  const user = await tx(async (c) => {
    const fileId = (await c.query(
      `INSERT INTO files (filename, mime, size, data, uploaded_by) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [`avatar-${req.user.id}`, req.file.mimetype, req.file.size, req.file.buffer, req.user.id])).rows[0].id
    const prev = (await c.query('SELECT avatar FROM users WHERE id=$1', [req.user.id])).rows[0]?.avatar
    const u = (await c.query(`UPDATE users SET avatar=$2, updated_at=now() WHERE id=$1 RETURNING *`, [req.user.id, `/public/avatars/${fileId}`])).rows[0]
    const prevId = prev?.startsWith('/public/avatars/') ? prev.slice('/public/avatars/'.length) : null
    if (prevId) await c.query('DELETE FROM files WHERE id::text=$1 AND uploaded_by=$2', [prevId, req.user.id])
    return u
  })
  const payload = await userPayload(user)
  res.status(201).json({ message: 'Photo updated', avatar: payload.avatar, user: payload })
}))

export default r

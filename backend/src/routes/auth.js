import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { config } from '../config.js'
import { query } from '../db.js'
import { memberships, requireAuth, signToken } from '../auth.js'
import { badRequest, conflict, unauthorized, parse, wrap } from '../util.js'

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

const profileSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  hostel: z.string().optional(),
  graduationYear: z.coerce.number().int().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  avatar: z.string().optional(),
})

async function updateProfile(req, res) {
  const b = parse(profileSchema, req.body)
  if (b.email) {
    const dup = await query('SELECT 1 FROM users WHERE lower(email)=lower($1) AND id<>$2', [b.email, req.user.id])
    if (dup.rows.length) throw conflict('Email already in use', 'EMAIL_TAKEN')
  }
  const { rows } = await query(
    `UPDATE users SET name=COALESCE($2,name), email=COALESCE(lower($3),email), phone=COALESCE($4,phone), hostel=COALESCE($5,hostel),
        graduation_year=COALESCE($6,graduation_year), gender=COALESCE($7,gender), avatar=COALESCE($8,avatar),
        profile_complete = (COALESCE($4,phone) IS NOT NULL AND COALESCE($5,hostel) IS NOT NULL AND COALESCE($6,graduation_year) IS NOT NULL AND COALESCE($7,gender) IS NOT NULL),
        updated_at=now()
     WHERE id=$1 RETURNING *`,
    [req.user.id, b.name, b.email, b.phone, b.hostel, b.graduationYear, b.gender, b.avatar],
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

export default r

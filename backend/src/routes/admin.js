import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { query } from '../db.js'
import { requireAuth, requireRole } from '../auth.js'
import { conflict, notFound, parse, wrap } from '../util.js'

const r = Router()
r.use(requireAuth(), requireRole('ADMIN'))

const userOut = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, isActive: u.is_active, createdAt: u.created_at })
const ROLES = ['STUDENT', 'FACULTY_PRESIDENT', 'ADOSA', 'DOSA', 'ADMIN']

r.get('/stats', wrap(async (_req, res) => {
  const q = async (sql) => (await query(sql)).rows[0].n
  res.json({
    totalUsers: await q('SELECT count(*)::int n FROM users'),
    totalSocieties: await q('SELECT count(*)::int n FROM societies'),
    totalPermissions: await q('SELECT count(*)::int n FROM permissions'),
    pendingPermissions: await q(`SELECT count(*)::int n FROM permissions WHERE status IN ('SUBMITTED','FACULTY_APPROVED','BUDGET_APPROVED')`),
    approvedPermissions: await q(`SELECT count(*)::int n FROM permissions WHERE status='CONFIRMED'`),
    rejectedPermissions: await q(`SELECT count(*)::int n FROM permissions WHERE status='REJECTED'`),
  })
}))

r.get('/users', wrap(async (_req, res) => res.json((await query('SELECT * FROM users ORDER BY created_at DESC')).rows.map(userOut))))

r.post('/users', wrap(async (req, res) => {
  const b = parse(z.object({ name: z.string().min(1), email: z.string().email(), password: z.string().min(8), role: z.enum(ROLES).default('STUDENT') }), req.body)
  const dup = await query('SELECT 1 FROM users WHERE lower(email)=lower($1)', [b.email])
  if (dup.rows.length) throw conflict('Email already in use', 'EMAIL_TAKEN')
  const { rows } = await query(
    `INSERT INTO users (name,email,password_hash,role) VALUES ($1,lower($2),$3,$4) RETURNING *`,
    [b.name, b.email, await bcrypt.hash(b.password, 10), b.role])
  res.status(201).json(userOut(rows[0]))
}))

r.patch('/users/:id', wrap(async (req, res) => {
  const b = parse(z.object({ name: z.string().optional(), role: z.enum(ROLES).optional(), isActive: z.boolean().optional() }), req.body)
  const { rows } = await query(
    `UPDATE users SET name=COALESCE($2,name), role=COALESCE($3,role), is_active=COALESCE($4,is_active), updated_at=now() WHERE id=$1 RETURNING *`,
    [req.params.id, b.name, b.role, b.isActive])
  if (!rows[0]) throw notFound('User not found')
  res.json(userOut(rows[0]))
}))

r.patch('/users/:id/reset-password', wrap(async (req, res) => {
  const b = parse(z.object({ newPassword: z.string().min(8) }), req.body)
  const { rowCount } = await query('UPDATE users SET password_hash=$2, updated_at=now() WHERE id=$1', [req.params.id, await bcrypt.hash(b.newPassword, 10)])
  if (!rowCount) throw notFound('User not found')
  res.json({ message: 'Password reset' })
}))

r.post('/societies', wrap(async (req, res) => {
  const b = parse(z.object({
    name: z.string().min(1), abbreviation: z.string().optional(), iconColor: z.string().optional(),
    description: z.string().optional(), facultyPresidentId: z.string().uuid().nullable().optional(),
  }), req.body)
  const { rows } = await query(
    `INSERT INTO societies (name,abbreviation,icon_color,description,faculty_president_id) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [b.name, b.abbreviation || null, b.iconColor || null, b.description || null, b.facultyPresidentId || null])
  res.status(201).json(rows[0])
}))

r.patch('/societies/:id', wrap(async (req, res) => {
  const b = parse(z.object({
    name: z.string().optional(), abbreviation: z.string().optional(), iconColor: z.string().optional(),
    description: z.string().optional(), facultyPresidentId: z.string().uuid().nullable().optional(),
  }), req.body)
  const { rows } = await query(
    `UPDATE societies SET name=COALESCE($2,name), abbreviation=COALESCE($3,abbreviation), icon_color=COALESCE($4,icon_color),
       description=COALESCE($5,description),
       faculty_president_id = CASE WHEN $7 THEN $6 ELSE faculty_president_id END, updated_at=now() WHERE id=$1 RETURNING *`,
    [req.params.id, b.name, b.abbreviation, b.iconColor, b.description, b.facultyPresidentId ?? null, 'facultyPresidentId' in b])
  if (!rows[0]) throw notFound('Society not found')
  res.json(rows[0])
}))

// Assign any membership role, including GENERAL_SECRETARY
r.post('/societies/:id/members', wrap(async (req, res) => {
  const b = parse(z.object({
    email: z.string().email(),
    role: z.enum(['MEMBER', 'CORE', 'EXECUTIVE', 'HEAD', 'GENERAL_SECRETARY', 'FACULTY_VICE_PRESIDENT']),
    title: z.string().optional(),
  }), req.body)
  const u = (await query('SELECT id FROM users WHERE lower(email)=lower($1)', [b.email])).rows[0]
  if (!u) throw notFound('No user with that email')
  await query(
    `INSERT INTO memberships (society_id,user_id,role,title) VALUES ($1,$2,$3,$4)
     ON CONFLICT (society_id,user_id) DO UPDATE SET role=EXCLUDED.role, title=EXCLUDED.title`,
    [req.params.id, u.id, b.role, b.title || null])
  res.status(201).json({ message: 'Membership saved' })
}))

export default r

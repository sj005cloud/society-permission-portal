import { Router } from 'express'
import { z } from 'zod'
import { query, tx } from '../db.js'
import { isFacultyPresidentOf, isGeneralSecretary, requireAuth } from '../auth.js'
import { officialEmail, personName, provisionMembership } from '../accounts.js'
import { budgetSummary } from '../budget.js'
import { badRequest, conflict, forbidden, notFound, parse, wrap } from '../util.js'

const r = Router()
r.use(requireAuth())

const societyOut = (s) => ({
  id: s.id, name: s.name, abbreviation: s.abbreviation, iconColor: s.icon_color, logoUrl: s.logo_url || null, description: s.description,
  facultyPresidentId: s.faculty_president_id, createdAt: s.created_at, updatedAt: s.updated_at,
})

async function canSee(user, societyId) {
  if (['ADMIN', 'ADOSA', 'DOSA'].includes(user.role)) return true
  if (user.role === 'FACULTY_PRESIDENT') {
    return (await query('SELECT 1 FROM societies WHERE id=$1 AND faculty_president_id=$2', [societyId, user.id])).rows.length > 0
  }
  return (await query('SELECT 1 FROM memberships WHERE society_id=$1 AND user_id=$2', [societyId, user.id])).rows.length > 0
}

// Societies the user belongs to / oversees
r.get('/', wrap(async (req, res) => {
  const u = req.user
  let rows
  if (['ADMIN', 'ADOSA', 'DOSA'].includes(u.role)) rows = (await query('SELECT * FROM societies ORDER BY name')).rows
  else if (u.role === 'FACULTY_PRESIDENT') rows = (await query('SELECT * FROM societies WHERE faculty_president_id=$1 ORDER BY name', [u.id])).rows
  else rows = (await query('SELECT s.* FROM societies s JOIN memberships m ON m.society_id=s.id WHERE m.user_id=$1 ORDER BY s.name', [u.id])).rows
  res.json(rows.map(societyOut))
}))

// Societies a student could still join
r.get('/discover', wrap(async (req, res) => {
  const { rows } = await query(
    `SELECT s.* FROM societies s WHERE NOT EXISTS (SELECT 1 FROM memberships m WHERE m.society_id=s.id AND m.user_id=$1) ORDER BY s.name`,
    [req.user.id])
  res.json(rows.map(societyOut))
}))

// Everything the society pages need, in one call
r.get('/:id', wrap(async (req, res) => {
  const id = req.params.id
  const s = (await query('SELECT s.*, u.name AS fp_name FROM societies s LEFT JOIN users u ON u.id=s.faculty_president_id WHERE s.id=$1', [id])).rows[0]
  if (!s || !(await canSee(req.user, id))) throw notFound('Society not found')

  const people = (await query(
    `SELECT m.role, m.title, m.joined_at, u.id AS user_id, u.name, u.gender, u.hostel, u.pending_activation FROM memberships m JOIN users u ON u.id=m.user_id
     WHERE m.society_id=$1 ORDER BY u.name`, [id])).rows
  const mine = people.find((p) => p.user_id === req.user.id) || null

  const today = new Date().toISOString().slice(0, 10)
  const booking = (await query(
    `SELECT r.name, r.building FROM room_bookings b JOIN permissions p ON p.id=b.permission_id JOIN rooms r ON r.id=b.room_id
     WHERE p.society_id=$1 AND p.status='CONFIRMED' AND b.date_from <= $2 AND b.date_to >= $2 LIMIT 1`, [id, today])).rows[0]
  const late = (await query(
    `SELECT details FROM permissions WHERE society_id=$1 AND type='LATE' AND status='CONFIRMED' AND date_from <= $2 AND date_to >= $2`, [id, today])).rows
  const inLate = (uid) => late.some((p) => [...(p.details.maleMemberIds || []), ...(p.details.femaleMemberIds || []), ...(p.details.memberIds || [])].includes(uid))

  const roleName = { GENERAL_SECRETARY: 'General Secretary', FACULTY_VICE_PRESIDENT: 'Faculty Vice President', CORE: 'Core', EXECUTIVE: 'Executive', MEMBER: 'Member' }
  const leadership = []
  if (s.fp_name) leadership.push({ role: 'Faculty President', name: s.fp_name, userId: s.faculty_president_id })
  // No Faculty President account linked yet: show the name(s) from the official society list.
  else for (const fp of s.official_faculty_presidents || []) leadership.push({ role: fp.title || 'Faculty President', name: fp.name })
  people.filter((p) => p.role === 'FACULTY_VICE_PRESIDENT').forEach((p) => leadership.push({ role: 'Faculty Vice President', name: p.name, userId: p.user_id }))
  people.filter((p) => p.role === 'GENERAL_SECRETARY').forEach((p) => leadership.push({ role: 'General Secretary', name: p.name, userId: p.user_id }))
  people.filter((p) => p.role === 'HEAD').forEach((p) => leadership.push({ role: p.title || 'Head', name: p.name, userId: p.user_id }))

  res.json({
    ...societyOut(s),
    memberCount: people.length,
    activeRoomBooking: booking ? `${booking.building} - ${booking.name}` : 'N/A',
    nightIntimeExtension: late.length ? 'Yes' : 'No',
    me: mine && {
      role: roleName[mine.role] || mine.title || 'Member',
      membershipRole: mine.role,
      joinedOn: mine.joined_at,
      nightIntime: inLate(req.user.id) ? 'Yes' : 'No',
    },
    leadership,
    coreMembers: people.filter((p) => p.role === 'CORE').map((p) => ({ role: p.title || 'Core', name: p.name, userId: p.user_id })),
    executiveCommittee: people.filter((p) => p.role === 'EXECUTIVE').map((p) => ({ role: p.title || 'Executive', name: p.name, userId: p.user_id })),
    regularMembers: people.filter((p) => p.role === 'MEMBER').map((p) => ({ role: p.title || 'Member', name: p.name, userId: p.user_id })),
    // gender is only exposed to the society's own General Secretary (used for night-intime lists)
    category: s.category,
    domain: s.domain,
    hasFacultyPresidentAccount: !!s.faculty_president_id,
    // gender/hostel are only exposed to the society's own General Secretary (used for night-intime lists)
    members: people.map((p) => ({
      userId: p.user_id, name: p.name, role: p.role, title: p.title, joinedAt: p.joined_at, pendingActivation: p.pending_activation,
      ...(mine?.role === 'GENERAL_SECRETARY' || req.user.role === 'ADMIN' ? { gender: p.gender, hostel: p.hostel } : {}),
    })),
  })
}))

// Budget dashboard: sanctioned / utilised / remaining for this society only (same visibility as the society itself)
r.get('/:id/budget', wrap(async (req, res) => {
  const s = (await query('SELECT id FROM societies WHERE id=$1', [req.params.id])).rows[0]
  if (!s || !(await canSee(req.user, s.id))) throw notFound('Society not found')
  res.json(await budgetSummary(s.id))
}))

// Compact student profile for the Team Info pop-up. Only people who may see the society's team page
// (its General Secretary, its Faculty President, ADOSA, DOSA, admin) may open it, and only for a person on that team.
r.get('/:id/people/:userId', wrap(async (req, res) => {
  const { id, userId } = req.params
  const s = (await query('SELECT id, faculty_president_id FROM societies WHERE id=$1', [id])).rows[0]
  if (!s || !(await canSee(req.user, id))) throw notFound('Society not found')
  const allowed = ['ADMIN', 'ADOSA', 'DOSA', 'FACULTY_PRESIDENT'].includes(req.user.role) || (await isGeneralSecretary(req.user.id, id))
  if (!allowed) throw forbidden('You are not allowed to view member profiles')
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role, u.hostel, u.roll_number FROM users u
     WHERE u.id = $2::uuid AND (u.id = $3 OR EXISTS (SELECT 1 FROM memberships m WHERE m.society_id = $1 AND m.user_id = u.id))`,
    [id, userId, s.faculty_president_id])
  if (!rows[0]) throw notFound('Person not found in this society')
  const u = rows[0]
  res.json({ userId: u.id, name: u.name, rollNumber: u.roll_number || null, hostel: u.hostel || null, email: u.email })
}))

r.post('/:id/join', wrap(async (req, res) => {
  if (req.user.role !== 'STUDENT') throw forbidden('Only students can join societies')
  const s = await query('SELECT 1 FROM societies WHERE id=$1', [req.params.id])
  if (!s.rows.length) throw notFound('Society not found')
  const { rowCount } = await query(
    `INSERT INTO memberships (society_id, user_id, role) VALUES ($1,$2,'MEMBER') ON CONFLICT DO NOTHING`, [req.params.id, req.user.id])
  if (!rowCount) throw conflict('You are already a member of this society', 'ALREADY_MEMBER')
  res.status(201).json({ message: 'Joined society' })
}))

r.delete('/:id/leave', wrap(async (req, res) => {
  if (await isGeneralSecretary(req.user.id, req.params.id)) throw badRequest('General Secretaries cannot leave; ask an admin to reassign the role first', 'GS_CANNOT_LEAVE')
  const { rowCount } = await query('DELETE FROM memberships WHERE society_id=$1 AND user_id=$2', [req.params.id, req.user.id])
  if (!rowCount) throw notFound('You are not a member of this society')
  res.status(204).end()
}))

// General Secretary manages their own team (cannot create other GSs).
// With a `name`, an email that has no account yet is provisioned as a locked account that the
// person activates through a single-use link. Only official @thapar.edu addresses are accepted.
const addSchema = z.object({
  email: officialEmail,
  name: personName.optional(),
  role: z.enum(['MEMBER', 'CORE', 'EXECUTIVE', 'HEAD', 'FACULTY_VICE_PRESIDENT']).default('MEMBER'),
  title: z.string().trim().max(60).optional(),
})
r.post('/:id/members', wrap(async (req, res) => {
  const b = parse(addSchema, req.body)
  if (req.user.role !== 'ADMIN' && !(await isGeneralSecretary(req.user.id, req.params.id))) throw forbidden('Only the General Secretary can add members')
  const exists = (await query('SELECT 1 FROM users WHERE lower(email)=lower($1)', [b.email])).rows.length > 0
  if (!exists && !b.name) throw notFound('No active user with that email')
  const out = await tx((c) => provisionMembership(c, {
    societyId: req.params.id, name: b.name, email: b.email, role: b.role, title: b.title, invitedBy: req.user.id,
  }))
  res.status(201).json({ message: out.provisioned ? 'Member added. Share the activation link with them.' : 'Member saved', ...out })
}))

// Faculty President adds a General Secretary to their own society (and nothing else).
r.post('/:id/general-secretaries', wrap(async (req, res) => {
  const b = parse(z.object({ email: officialEmail, name: personName }), req.body)
  if (req.user.role !== 'FACULTY_PRESIDENT' || !(await isFacultyPresidentOf(req.user.id, req.params.id))) {
    throw forbidden('Only the Faculty President of this society can add its General Secretary')
  }
  const out = await tx((c) => provisionMembership(c, {
    societyId: req.params.id, name: b.name, email: b.email, role: 'GENERAL_SECRETARY', invitedBy: req.user.id,
  }))
  res.status(201).json({ message: out.provisioned ? 'General Secretary added. Share the activation link with them.' : 'General Secretary saved', ...out })
}))

r.delete('/:id/members/:userId', wrap(async (req, res) => {
  if (req.user.role !== 'ADMIN' && !(await isGeneralSecretary(req.user.id, req.params.id))) throw forbidden('Only the General Secretary can remove members')
  const { rowCount } = await query(`DELETE FROM memberships WHERE society_id=$1 AND user_id=$2 AND role <> 'GENERAL_SECRETARY'`, [req.params.id, req.params.userId])
  if (!rowCount) throw notFound('Member not found (General Secretaries cannot be removed here)')
  res.status(204).end()
}))

export default r

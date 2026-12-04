import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { config } from '../config.js'
import { query, tx } from '../db.js'
import { requireAuth } from '../auth.js'
import { assertRoomFree, assertSocietyGS, bindPlaceholders, loadPermission, visibility } from '../permissionService.js'
import { bookingOut, objectionOut, roomOut } from '../serializers.js'
import { badRequest, conflict, forbidden, notFound, pageParams, parse, wrap } from '../util.js'
import { isGeneralSecretary, isFacultyPresidentOf } from '../auth.js'
import { dateStr, timeStr } from './permissions.js'

// ── objections ───────────────────────────────────────────────────────────────
export const objections = Router()
objections.use(requireAuth())

objections.get('/permissions/:id/objections', wrap(async (req, res) => {
  await loadPermission(req.params.id, req.user)
  const { rows } = await query(
    `SELECT o.*, u.name AS raiser_name, u.role AS raiser_role FROM objections o JOIN users u ON u.id=o.raised_by WHERE o.permission_id=$1 ORDER BY o.raised_at`,
    [req.params.id])
  res.json(rows.map(objectionOut))
}))

objections.post('/permissions/:id/objections', wrap(async (req, res) => {
  const b = parse(z.object({ comment: z.string().trim().min(1, 'comment is required') }), req.body)
  const p = await loadPermission(req.params.id, req.user)
  if (req.user.role === 'STUDENT' && !(await isGeneralSecretary(req.user.id, p.society_id))) throw forbidden('Only faculty and the society General Secretary can raise objections')
  const { rows } = await query(`INSERT INTO objections (permission_id, raised_by, comment) VALUES ($1,$2,$3) RETURNING *`, [p.id, req.user.id, b.comment])
  res.status(201).json(objectionOut(rows[0]))
}))

objections.post('/objections/:id/cede', wrap(async (req, res) => {
  const o = (await query('SELECT o.*, p.society_id FROM objections o JOIN permissions p ON p.id=o.permission_id WHERE o.id=$1', [req.params.id])).rows[0]
  if (!o) throw notFound('Objection not found')
  const allowed = req.user.role === 'ADMIN' || o.raised_by === req.user.id || (await isGeneralSecretary(req.user.id, o.society_id)) || (await isFacultyPresidentOf(req.user.id, o.society_id))
  if (!allowed) throw forbidden()
  const { rows } = await query('UPDATE objections SET ceded_at = COALESCE(ceded_at, now()) WHERE id=$1 RETURNING *', [req.params.id])
  res.json(objectionOut(rows[0]))
}))

// ── rooms & bookings ─────────────────────────────────────────────────────────
export const rooms = Router()
rooms.use(requireAuth())

rooms.get('/rooms', wrap(async (req, res) => {
  const params = []
  let where = 'TRUE'
  if (req.query.building) { params.push(String(req.query.building)); where += ` AND building = $${params.length}` }
  const { rows } = await query(`SELECT * FROM rooms WHERE ${where} ORDER BY building, name`, params)
  res.json(rows.map(roomOut))
}))

rooms.post('/rooms', wrap(async (req, res) => {
  if (req.user.role !== 'ADMIN') throw forbidden()
  const b = parse(z.object({ name: z.string().min(1), building: z.string().optional(), capacity: z.coerce.number().int().optional(), type: z.string().optional() }), req.body)
  const { rows } = await query('INSERT INTO rooms (name,building,capacity,type) VALUES ($1,$2,$3,$4) RETURNING *', [b.name, b.building || null, b.capacity ?? null, b.type || null])
  res.status(201).json(roomOut(rows[0]))
}))

const BOOKING_SELECT = `SELECT b.*, r.name AS room_name, r.building AS room_building, r.capacity AS room_capacity, r.type AS room_type
  FROM room_bookings b JOIN rooms r ON r.id=b.room_id JOIN permissions p ON p.id=b.permission_id`

// Availability view: bookings that currently hold a room (plus the caller's own)
rooms.get('/room-bookings', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query)
  const vis = await visibility(req.user)
  const params = []
  let where = `(p.status IN ('SUBMITTED','FACULTY_APPROVED','BUDGET_APPROVED','CONFIRMED') OR (${bindPlaceholders(vis.sql, 0)}))`
  params.push(...vis.params)
  const add = (sql, v) => { params.push(v); where += ` AND ${sql.replace('$?', `$${params.length}`)}` }
  if (req.query.roomId) add('b.room_id = $?::uuid', String(req.query.roomId))
  if (req.query.permissionId) add('b.permission_id = $?::uuid', String(req.query.permissionId))
  if (req.query.status) add('b.status = $?', String(req.query.status))
  if (req.query.dateFrom) add('b.date_to >= $?::date', String(req.query.dateFrom))
  if (req.query.dateTo) add('b.date_from <= $?::date', String(req.query.dateTo))
  const total = (await query(`SELECT count(*)::int n FROM room_bookings b JOIN permissions p ON p.id=b.permission_id WHERE ${where}`, params)).rows[0].n
  const { rows } = await query(`${BOOKING_SELECT} WHERE ${where} ORDER BY b.date_from LIMIT ${limit} OFFSET ${offset}`, params)
  res.json({ data: rows.map(bookingOut), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}))

rooms.post('/room-bookings', wrap(async (req, res) => {
  const b = parse(z.object({ roomId: z.string().uuid(), permissionId: z.string().uuid(), dateFrom: dateStr, dateTo: dateStr, timeFrom: timeStr, timeTo: timeStr }), req.body)
  if (b.dateTo < b.dateFrom) throw badRequest('dateTo must not be before dateFrom')
  const id = await tx(async (c) => {
    const p = (await c.query('SELECT * FROM permissions WHERE id=$1 FOR UPDATE', [b.permissionId])).rows[0]
    if (!p) throw notFound('Permission not found')
    await assertSocietyGS(req.user, p.society_id, c)
    if (p.type !== 'ROOM_BOOKING') throw badRequest('Permission is not a ROOM_BOOKING permission')
    if (!['DRAFT', 'REVISION_REQUIRED'].includes(p.status)) throw badRequest('Permission can no longer be edited')
    const dup = await c.query('SELECT 1 FROM room_bookings WHERE permission_id=$1', [p.id])
    if (dup.rows.length) throw conflict('Permission already has a booking', 'BOOKING_EXISTS')
    await assertRoomFree(c, { roomId: b.roomId, permissionId: p.id, ...b })
    await c.query(`UPDATE permissions SET date_from=$2,date_to=$3,time_from=$4,time_to=$5,last_modified_by=$6,updated_at=now() WHERE id=$1`, [p.id, b.dateFrom, b.dateTo, b.timeFrom || null, b.timeTo || null, req.user.id])
    return (await c.query(
      `INSERT INTO room_bookings (room_id, permission_id, date_from, date_to, time_from, time_to) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [b.roomId, p.id, b.dateFrom, b.dateTo, b.timeFrom || null, b.timeTo || null])).rows[0].id
  })
  const { rows } = await query(`${BOOKING_SELECT} WHERE b.id=$1`, [id])
  res.status(201).json(bookingOut(rows[0]))
}))

// ── files (stored in Postgres so they survive redeploys on hosts with ephemeral disks) ──
export const files = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadBytes } })
const ALLOWED_MIME = new Set([
  'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
])

files.post('/', requireAuth(), upload.single('file'), wrap(async (req, res) => {
  if (!req.file) throw badRequest('Attach a file in the "file" field')
  // Some browsers/OSes report a generic MIME type (application/octet-stream) for .docx etc. — fall back to the extension.
  const EXT_MIME = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }
  let mime = req.file.mimetype
  if (!ALLOWED_MIME.has(mime)) {
    const byExt = EXT_MIME[(req.file.originalname.split('.').pop() || '').toLowerCase()]
    if (byExt && (mime === 'application/octet-stream' || !mime)) mime = byExt
  }
  if (!ALLOWED_MIME.has(mime)) throw badRequest('Only PDF, Word documents and images (PNG, JPG, WEBP, GIF) are allowed', 'UNSUPPORTED_TYPE')
  const { rows } = await query(
    `INSERT INTO files (filename, mime, size, data, uploaded_by) VALUES ($1,$2,$3,$4,$5) RETURNING id, filename, mime, size`,
    [req.file.originalname.slice(0, 200), mime, req.file.size, req.file.buffer, req.user.id])
  res.status(201).json({ id: rows[0].id, url: `/files/${rows[0].id}`, filename: rows[0].filename, mime: rows[0].mime, size: rows[0].size })
}))

files.get('/:id', requireAuth({ allowQueryToken: true }), wrap(async (req, res) => {
  const f = (await query('SELECT * FROM files WHERE id=$1', [req.params.id])).rows[0]
  if (!f) throw notFound('File not found')
  // Official permission documents have their own, stricter endpoint.
  const official = await query('SELECT 1 FROM permissions WHERE official_document_file_id=$1 LIMIT 1', [f.id])
  if (official.rows.length) throw notFound('File not found')
  let ok = req.user.role === 'ADMIN' || f.uploaded_by === req.user.id
  if (!ok) {
    const vis = await visibility(req.user)
    const hit = await query(
      `SELECT 1 FROM permissions p WHERE p.document_file_id=$1 AND ${bindPlaceholders(vis.sql, 1)} LIMIT 1`, [f.id, ...vis.params])
    ok = hit.rows.length > 0 || (await query('SELECT 1 FROM events WHERE logo_file_id=$1 LIMIT 1', [f.id])).rows.length > 0
  }
  if (!ok) throw notFound('File not found')
  res.setHeader('Content-Type', f.mime)
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(f.filename)}"`)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.send(f.data)
}))

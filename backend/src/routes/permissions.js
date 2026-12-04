import { Router } from 'express'
import { z } from 'zod'
import { query, tx } from '../db.js'
import { requireAuth } from '../auth.js'
import { PERM_SELECT, assertSocietyGS, bindPlaceholders, clonePermission, createPermission, permissionDetail, transition, updatePermission, visibility } from '../permissionService.js'
import { badRequest, forbidden, notFound, pageParams, parse, wrap } from '../util.js'
import { canAccessOfficialDocument, generateOfficialDocument } from '../officialDocument.js'
import { LEVELS, PERMISSION_TYPES, STATUSES } from '../workflow.js'
import { permissionOut } from '../serializers.js'

const r = Router()
r.use(requireAuth())

const empty = (v) => (v === '' || v === undefined ? null : v)
export const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use YYYY-MM-DD')
export const timeStr = z.preprocess(empty, z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'use HH:MM').nullable().optional())
const optStr = z.preprocess(empty, z.string().nullable().optional())

const base = {
  societyId: z.string().uuid().optional(),
  eventId: z.string().uuid().nullable().optional(),
  title: optStr,
  venue: optStr,
  timeFrom: timeStr,
  timeTo: timeStr,
  documentFileId: z.string().uuid().nullable().optional(),
  documentUrl: z.preprocess(empty, z.string().url().nullable().optional()),
  details: z.record(z.any()).optional(),
  roomId: z.string().uuid().optional(),
}
const createSchema = z.object({ type: z.string(), dateFrom: dateStr, dateTo: dateStr, ...base })
  .refine((v) => v.dateTo >= v.dateFrom, { message: 'dateTo must not be before dateFrom', path: ['dateTo'] })
const updateSchema = z.object({ dateFrom: dateStr.optional(), dateTo: dateStr.optional(), ...base }).omit({ societyId: true, eventId: true })

// Metadata the UI needs for dropdowns
r.get('/meta', (_req, res) =>
  res.json({
    types: Object.entries(PERMISSION_TYPES).map(([value, label]) => ({ value, label })),
    statuses: STATUSES,
    approvalChain: LEVELS.map((l) => ({ level: l.n, label: l.label, role: l.role, awaitingStatus: l.status, approvesTo: l.approveTo })),
  }))

r.get('/', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query)
  const vis = await visibility(req.user)
  const params = [...vis.params]
  let where = bindPlaceholders(vis.sql, 0)
  const add = (sql, val) => { params.push(val); where += ` AND ${sql.replace('$?', `$${params.length}`)}` }

  if (req.query.status) {
    const list = String(req.query.status).split(',')
    if (list.some((s) => !STATUSES.includes(s))) throw badRequest('Invalid status filter')
    add('p.status = ANY($?)', list)
  }
  if (req.query.type) add('p.type = $?', String(req.query.type))
  if (req.query.societyId) add('p.society_id = $?::uuid', String(req.query.societyId))
  if (req.query.eventId) add('p.event_id = $?::uuid', String(req.query.eventId))
  // "queue": only items waiting for *this* user's approval
  if (req.query.queue === 'true') {
    const lvl = LEVELS.find((l) => l.role === req.user.role)
    if (req.user.role === 'ADMIN') add('p.status = ANY($?)', LEVELS.map((l) => l.status))
    else if (lvl) add('p.status = $?', lvl.status)
    else where += ' AND FALSE'
  }

  // sort=requested_desc|requested_asc orders by request date (submission, else creation); default: last updated
  const order = req.query.sort === 'requested_asc' ? 'COALESCE(p.submitted_at, p.created_at) ASC, p.id'
    : req.query.sort === 'requested_desc' ? 'COALESCE(p.submitted_at, p.created_at) DESC, p.id'
    : 'p.updated_at DESC'
  const total = (await query(`SELECT count(*)::int AS n FROM permissions p WHERE ${where}`, params)).rows[0].n
  const { rows } = await query(
    `${PERM_SELECT} WHERE ${where} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`,
    params,
  )
  res.json({ data: rows.map((x) => permissionOut(x)), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}))

r.post('/', wrap(async (req, res) => {
  const body = parse(createSchema, req.body)
  const id = await tx(async (c) => (await createPermission(c, req.user, body)).id)
  res.status(201).json(await permissionDetail(id, req.user))
}))

r.get('/:id', wrap(async (req, res) => res.json(await permissionDetail(req.params.id, req.user))))

const edit = wrap(async (req, res) => {
  const body = parse(updateSchema, req.body)
  await tx((c) => updatePermission(c, req.user, req.params.id, body))
  res.json(await permissionDetail(req.params.id, req.user))
})
r.patch('/:id', edit)
r.put('/:id', edit)

// Society submits (or resubmits after a flag) → goes to the Faculty President
r.post('/:id/submit', wrap(async (req, res) => {
  await tx((c) => transition(c, req.user, req.params.id, 'SUBMITTED', null))
  res.json(await permissionDetail(req.params.id, req.user))
}))

// Approve / reject / flag. Body: { toStatus, comment }
r.post('/:id/approval', wrap(async (req, res) => {
  const b = parse(z.object({ toStatus: z.enum(STATUSES), comment: z.string().nullable().optional() }), req.body)
  const { step, budget } = await tx((c) => transition(c, req.user, req.params.id, b.toStatus, b.comment))
  // Final DOSA approval: produce the official document (after commit, so a PDF problem never undoes the approval).
  if (b.toStatus === 'CONFIRMED') await generateOfficialDocument(req.params.id)
  const detail = await permissionDetail(req.params.id, req.user)
  res.status(201).json({ ...detail.approvalSteps.find((s) => s.id === step.id), permission: detail, ...(budget?.exceeds ? { budgetWarning: 'This approval takes the society above its sanctioned budget.' } : {}) })
}))

// Official permission document: only that society's GS and Faculty President, ADOSA and DOSA.
async function officialDocTarget(req) {
  const p = (await query('SELECT id, society_id, status, official_document_file_id FROM permissions WHERE id=$1', [req.params.id])).rows[0]
  if (!p || !(await canAccessOfficialDocument(req.user, p))) throw notFound('Official document not found')
  if (p.status !== 'CONFIRMED') throw notFound('The official document is created after final DOSA approval')
  return p
}

r.get('/:id/official-document', wrap(async (req, res) => {
  const p = await officialDocTarget(req)
  const f = p.official_document_file_id && (await query('SELECT filename, mime, data FROM files WHERE id=$1', [p.official_document_file_id])).rows[0]
  if (!f) throw notFound('The official document has not been generated yet')
  res.setHeader('Content-Type', f.mime)
  res.setHeader('Content-Disposition', `${req.query.download === 'true' ? 'attachment' : 'inline'}; filename="${encodeURIComponent(f.filename)}"`)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'private, no-store')
  res.send(f.data)
}))

// Re-create the document (e.g. if generation failed). ADOSA / DOSA only.
r.post('/:id/official-document/regenerate', wrap(async (req, res) => {
  if (!['ADOSA', 'DOSA'].includes(req.user.role)) throw forbidden('Only ADOSA or DOSA can regenerate the official document')
  await officialDocTarget(req)
  const out = await generateOfficialDocument(req.params.id)
  if (!out.ok) throw badRequest(`Could not generate the document: ${out.error}`, 'DOCUMENT_FAILED')
  res.json(await permissionDetail(req.params.id, req.user))
}))

// A rejected permission is final: the society creates a new one pre-filled from it
r.post('/:id/recreate', wrap(async (req, res) => {
  const id = await tx(async (c) => (await clonePermission(c, req.user, req.params.id)).id)
  res.status(201).json(await permissionDetail(id, req.user))
}))

r.delete('/:id', wrap(async (req, res) => {
  const p = await permissionDetail(req.params.id, req.user)
  if (p.status !== 'DRAFT') throw badRequest('Only drafts can be deleted', 'NOT_DRAFT')
  await tx(async (c) => {
    await assertSocietyGS(req.user, p.societyId, c)
    await c.query('DELETE FROM permissions WHERE id=$1', [req.params.id])
  })
  res.status(204).end()
}))

export default r

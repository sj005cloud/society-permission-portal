import { Router } from 'express'
import { z } from 'zod'
import { query, tx } from '../db.js'
import { requireAuth } from '../auth.js'
import { assertSocietyGS, bindPlaceholders, clonePermission, permissionDetail, resolveSociety, transition, visibility } from '../permissionService.js'
import { buildTimeline, eventOut } from '../serializers.js'
import { badRequest, conflict, notFound, pageParams, parse, wrap } from '../util.js'
import { EDITABLE, STATUSES } from '../workflow.js'
import { dateStr, timeStr } from './permissions.js'

const r = Router()
r.use(requireAuth())

const empty = (v) => (v === '' || v === undefined ? null : v)
const optStr = z.preprocess(empty, z.string().nullable().optional())
const optNum = z.preprocess((v) => (v === '' || v === null || v === undefined ? null : Number(v)), z.number().nonnegative().nullable().optional())

const eventFields = {
  name: z.string().min(1, 'Event name is required'),
  category: optStr,
  tags: z.array(z.string()).optional(),
  targetYears: z.array(z.coerce.number().int()).optional(),
  description: optStr,
  venue: optStr,
  logoFileId: z.string().uuid().nullable().optional(),
  documentFileId: z.string().uuid().nullable().optional(),
  dateFrom: dateStr,
  dateTo: dateStr,
  timeFrom: timeStr,
  timeTo: timeStr,
  tentativeBudget: optNum,
  expectedParticipation: optNum,
  purpose: optStr,
}
const createSchema = z.object({ societyId: z.string().uuid().optional(), ...eventFields })
  .refine((v) => v.dateTo >= v.dateFrom, { message: 'dateTo must not be before dateFrom', path: ['dateTo'] })
const updateSchema = z.object(eventFields).partial()

const EVENT_SELECT = `
  SELECT e.*, s.name AS society_name, s.abbreviation AS society_abbr,
    (SELECT p.id FROM permissions p WHERE p.event_id = e.id AND p.type='EVENT' ORDER BY p.created_at LIMIT 1) AS permission_id
  FROM events e JOIN societies s ON s.id = e.society_id`

/** Events visible to this user = events whose society they can see (non-GS only see approved ones, others hide drafts). */
async function eventVisibility(user) {
  const vis = await visibility(user, 'p')
  return {
    sql: `EXISTS (SELECT 1 FROM permissions p WHERE p.event_id = e.id AND p.type='EVENT' AND ${vis.sql})`,
    params: vis.params,
  }
}

async function withTimeline(rows, client = { query }) {
  const ids = rows.map((x) => x.permission_id).filter(Boolean)
  if (!ids.length) return rows.map((x) => eventOut(x, { permissionId: null, approvalStatus: 'Pending', timeline: [] }))
  const perms = (await client.query(
    `SELECT p.*, u.name AS creator_name FROM permissions p JOIN users u ON u.id=p.created_by WHERE p.id = ANY($1)`, [ids])).rows
  const steps = (await client.query(
    `SELECT a.*, u.name AS decider_name FROM approval_steps a JOIN users u ON u.id=a.decided_by
     WHERE a.permission_id = ANY($1) ORDER BY a.created_at, a.id`, [ids])).rows
  const feedback = {}
  for (const s of steps) if (['REVISION_REQUIRED', 'REJECTED'].includes(s.to_status)) feedback[s.permission_id] = s.comment
  return rows.map((e) => {
    const p = perms.find((x) => x.id === e.permission_id)
    const st = steps.filter((x) => x.permission_id === e.permission_id)
    const approvalStatus = e.status === 'CONFIRMED' ? 'Approved' : ['REVISION_REQUIRED', 'REJECTED'].includes(e.status) ? 'Flagged' : 'Pending'
    return eventOut(e, {
      permissionId: e.permission_id,
      approvalStatus,
      feedback: ['REVISION_REQUIRED', 'REJECTED'].includes(e.status) ? feedback[e.permission_id] || null : null,
      timeline: p ? buildTimeline(p, st, p.creator_name) : [],
    })
  })
}

r.get('/', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query)
  const vis = await eventVisibility(req.user)
  const params = [...vis.params]
  let where = bindPlaceholders(vis.sql, 0)
  if (req.query.status) {
    const list = String(req.query.status).split(',')
    if (list.some((s) => !STATUSES.includes(s))) throw badRequest('Invalid status filter')
    params.push(list); where += ` AND e.status = ANY($${params.length})`
  }
  if (req.query.societyId) { params.push(String(req.query.societyId)); where += ` AND e.society_id = $${params.length}::uuid` }
  if (req.query.when === 'upcoming') where += ` AND e.status='CONFIRMED' AND e.date_to >= CURRENT_DATE`
  const total = (await query(`SELECT count(*)::int n FROM events e WHERE ${where}`, params)).rows[0].n
  const { rows } = await query(`${EVENT_SELECT} WHERE ${where} ORDER BY e.date_from DESC LIMIT ${limit} OFFSET ${offset}`, params)
  res.json({ data: await withTimeline(rows), meta: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}))

async function getEvent(id, user) {
  const vis = await eventVisibility(user)
  const { rows } = await query(`${EVENT_SELECT} WHERE e.id=$1 AND ${bindPlaceholders(vis.sql, 1)}`, [id, ...vis.params])
  if (!rows[0]) throw notFound('Event not found')
  return (await withTimeline(rows))[0]
}

// Creating an event also opens its approval request (an EVENT permission, status DRAFT)
r.post('/', wrap(async (req, res) => {
  const b = parse(createSchema, req.body)
  const id = await tx(async (c) => {
    const societyId = await resolveSociety(req.user, b.societyId, c)
    const ev = (await c.query(
      `INSERT INTO events (society_id,name,category,tags,target_years,description,venue,logo_file_id,date_from,date_to,time_from,time_to,
          tentative_budget,expected_participation,purpose,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [societyId, b.name, b.category || null, b.tags || [], b.targetYears || [], b.description || null, b.venue || null, b.logoFileId || null,
       b.dateFrom, b.dateTo, b.timeFrom || null, b.timeTo || null, b.tentativeBudget ?? null, b.expectedParticipation ?? null, b.purpose || null, req.user.id],
    )).rows[0]
    await c.query(
      `INSERT INTO permissions (society_id,event_id,type,title,venue,date_from,date_to,time_from,time_to,document_file_id,details,created_by,last_modified_by)
       VALUES ($1,$2,'EVENT',$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
      [societyId, ev.id, b.name, b.venue || null, b.dateFrom, b.dateTo, b.timeFrom || null, b.timeTo || null, b.documentFileId || null,
       JSON.stringify({ category: b.category || null, expectedParticipation: b.expectedParticipation ?? null, budget: b.tentativeBudget ?? null }), req.user.id],
    )
    return ev.id
  })
  res.status(201).json(await getEvent(id, req.user))
}))

r.get('/:id', wrap(async (req, res) => {
  const ev = await getEvent(req.params.id, req.user)
  const perms = await query(
    `SELECT p.id, p.type, p.title, p.status, p.date_from, p.date_to FROM permissions p WHERE p.event_id=$1 AND p.type<>'EVENT' ORDER BY p.created_at`,
    [req.params.id])
  res.json({ ...ev, permissions: perms.rows.map((p) => ({ id: p.id, type: p.type, title: p.title, status: p.status, dateFrom: p.date_from, dateTo: p.date_to })) })
}))

const editEvent = wrap(async (req, res) => {
  const b = parse(updateSchema, req.body)
  await tx(async (c) => {
    const cur = (await c.query('SELECT * FROM events WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0]
    if (!cur) throw notFound('Event not found')
    await assertSocietyGS(req.user, cur.society_id, c)
    if (!EDITABLE.includes(cur.status)) throw conflict(`A ${cur.status} event can no longer be edited`, 'NOT_EDITABLE')
    const v = (k, col) => (b[k] !== undefined ? b[k] : cur[col])
    const n = {
      name: v('name', 'name'), category: v('category', 'category'), tags: v('tags', 'tags'), target_years: v('targetYears', 'target_years'),
      description: v('description', 'description'), venue: v('venue', 'venue'), logo: v('logoFileId', 'logo_file_id'),
      date_from: v('dateFrom', 'date_from'), date_to: v('dateTo', 'date_to'), time_from: v('timeFrom', 'time_from'), time_to: v('timeTo', 'time_to'),
      budget: v('tentativeBudget', 'tentative_budget'), part: v('expectedParticipation', 'expected_participation'), purpose: v('purpose', 'purpose'),
    }
    if (n.date_to < n.date_from) throw badRequest('dateTo must not be before dateFrom')
    await c.query(
      `UPDATE events SET name=$2,category=$3,tags=$4,target_years=$5,description=$6,venue=$7,logo_file_id=$8,date_from=$9,date_to=$10,
          time_from=$11,time_to=$12,tentative_budget=$13,expected_participation=$14,purpose=$15,updated_at=now() WHERE id=$1`,
      [cur.id, n.name, n.category, n.tags, n.target_years, n.description, n.venue, n.logo, n.date_from, n.date_to, n.time_from, n.time_to, n.budget, n.part, n.purpose])
    await c.query(
      `UPDATE permissions SET title=$2, venue=$3, date_from=$4, date_to=$5, time_from=$6, time_to=$7,
          document_file_id = COALESCE($8, document_file_id), last_modified_by=$9, updated_at=now()
       WHERE event_id=$1 AND type='EVENT'`,
      [cur.id, n.name, n.venue, n.date_from, n.date_to, n.time_from, n.time_to, b.documentFileId ?? null, req.user.id])
  })
  res.json(await getEvent(req.params.id, req.user))
})
r.patch('/:id', editEvent)
r.put('/:id', editEvent)

// Send the event to the Faculty President (first submit, or resubmit after being flagged)
r.post('/:id/submit', wrap(async (req, res) => {
  const ev = await getEvent(req.params.id, req.user)
  if (!ev.permissionId) throw notFound('Event has no approval request')
  await tx((c) => transition(c, req.user, ev.permissionId, 'SUBMITTED', null))
  res.json(await getEvent(req.params.id, req.user))
}))

// Rejected events are final — start a fresh one from the old details
r.post('/:id/recreate', wrap(async (req, res) => {
  const ev = await getEvent(req.params.id, req.user)
  const newPerm = await tx(async (c) => clonePermission(c, req.user, ev.permissionId))
  res.status(201).json(await getEvent(newPerm.event_id, req.user))
}))

r.delete('/:id', wrap(async (req, res) => {
  await tx(async (c) => {
    const cur = (await c.query('SELECT * FROM events WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0]
    if (!cur) throw notFound('Event not found')
    await assertSocietyGS(req.user, cur.society_id, c)
    if (cur.status !== 'DRAFT') throw conflict('Only draft events can be deleted', 'NOT_DRAFT')
    await c.query('DELETE FROM events WHERE id=$1', [cur.id])
  })
  res.status(204).end()
}))

export default r

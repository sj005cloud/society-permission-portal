import { query } from './db.js'
import { isFacultyPresidentOf, isGeneralSecretary, memberships } from './auth.js'
import { badRequest, conflict, forbidden, notFound, HttpError } from './util.js'
import { EDITABLE, HOLDS_ROOM, PERMISSION_TYPES, evaluateTransition, needsComment } from './workflow.js'
import { buildTimeline, objectionOut, permissionOut, bookingOut, stepOut } from './serializers.js'
import { notifyTransition } from './notify.js'
import { canAccessOfficialDocument } from './officialDocument.js'
import { recordUtilisationOnFinalApproval } from './budget.js'

export const PERM_SELECT = `
  SELECT p.*, s.name AS society_name, s.abbreviation AS society_abbr, e.name AS event_name, u.name AS creator_name,
    (SELECT a.comment FROM approval_steps a WHERE a.permission_id = p.id AND a.to_status IN ('REVISION_REQUIRED','REJECTED')
      ORDER BY a.created_at DESC LIMIT 1) AS last_feedback
  FROM permissions p
  JOIN societies s ON s.id = p.society_id
  LEFT JOIN events e ON e.id = p.event_id
  LEFT JOIN users u ON u.id = p.created_by`

export async function assertSocietyGS(user, societyId, client = { query }) {
  if (user.role === 'ADMIN') return
  if (!(await isGeneralSecretary(user.id, societyId, client))) {
    throw forbidden('Only the General Secretary of this society can do this')
  }
}

/** Which societies may this user create permissions for? */
export async function resolveSociety(user, requestedId, client = { query }) {
  if (requestedId) {
    await assertSocietyGS(user, requestedId, client)
    return requestedId
  }
  const { rows } = await client.query(`SELECT society_id FROM memberships WHERE user_id=$1 AND role='GENERAL_SECRETARY'`, [user.id])
  if (rows.length === 1) return rows[0].society_id
  if (rows.length === 0) throw forbidden('You are not a General Secretary of any society')
  throw badRequest('societyId is required (you are General Secretary of several societies)')
}

/** SQL WHERE fragment restricting which permissions a user can see. */
export async function visibility(user, alias = 'p') {
  switch (user.role) {
    case 'ADMIN':
      return { sql: 'TRUE', params: [] }
    case 'ADOSA':
    case 'DOSA':
      return { sql: `${alias}.status <> 'DRAFT'`, params: [] }
    case 'FACULTY_PRESIDENT':
      return {
        sql: `${alias}.status <> 'DRAFT' AND ${alias}.society_id IN (SELECT id FROM societies WHERE faculty_president_id = $#)`,
        params: [user.id],
      }
    default: {
      const ms = await memberships(user.id)
      const gs = ms.filter((m) => m.role === 'GENERAL_SECRETARY').map((m) => m.society_id)
      const all = ms.map((m) => m.society_id)
      return {
        sql: `(${alias}.society_id = ANY($#::uuid[]) OR (${alias}.society_id = ANY($#::uuid[]) AND ${alias}.status = 'CONFIRMED'))`,
        params: [gs, all],
      }
    }
  }
}

/** Replace `$#` placeholders with real $n numbers starting after `offset`. */
export function bindPlaceholders(sql, offset) {
  let i = offset
  return sql.replace(/\$#/g, () => `$${++i}`)
}

export async function loadPermission(id, user, client = { query }) {
  const { rows } = await client.query(`${PERM_SELECT} WHERE p.id = $1`, [id])
  const r = rows[0]
  if (!r) throw notFound('Permission not found')
  const vis = await visibility(user)
  const ok = await client.query(
    `SELECT 1 FROM permissions p WHERE p.id=$1 AND ${bindPlaceholders(vis.sql, 1)}`,
    [id, ...vis.params],
  )
  if (!ok.rows.length) throw notFound('Permission not found')
  return r
}

export async function permissionDetail(id, user, client = { query }) {
  const r = await loadPermission(id, user, client)
  const [steps, objs, booking] = await Promise.all([
    client.query(
      `SELECT a.*, u.name AS decider_name, u.email AS decider_email, u.role AS decider_role
       FROM approval_steps a JOIN users u ON u.id = a.decided_by WHERE a.permission_id=$1 ORDER BY a.created_at, a.id`,
      [id],
    ),
    client.query(
      `SELECT o.*, u.name AS raiser_name, u.role AS raiser_role FROM objections o JOIN users u ON u.id=o.raised_by
       WHERE o.permission_id=$1 ORDER BY o.raised_at`,
      [id],
    ),
    client.query(
      `SELECT b.*, r.name AS room_name, r.building AS room_building, r.capacity AS room_capacity, r.type AS room_type
       FROM room_bookings b JOIN rooms r ON r.id=b.room_id WHERE b.permission_id=$1`,
      [id],
    ),
  ])
  return permissionOut(r, {
    approvalSteps: steps.rows.map(stepOut),
    objections: objs.rows.map(objectionOut),
    roomBooking: booking.rows[0] ? bookingOut(booking.rows[0]) : null,
    timeline: buildTimeline(r, steps.rows, r.creator_name),
    // the official PDF is only for the society's GS / Faculty President, ADOSA and DOSA
    ...(r.status === 'CONFIRMED' && !(await canAccessOfficialDocument(user, r, client)) ? { officialDocument: null } : {}),
  })
}

// ── room conflicts ───────────────────────────────────────────────────────────
export async function assertRoomFree(client, { roomId, permissionId, dateFrom, dateTo, timeFrom, timeTo }) {
  const { rows } = await client.query(
    `SELECT b.id FROM room_bookings b JOIN permissions p ON p.id = b.permission_id
     WHERE b.room_id = $1 AND b.permission_id IS DISTINCT FROM $2 AND p.status = ANY($3)
       AND b.date_from <= $5 AND b.date_to >= $4
       AND (b.time_from IS NULL OR b.time_to IS NULL OR $6::time IS NULL OR $7::time IS NULL
            OR (b.time_from < $7::time AND b.time_to > $6::time))
     LIMIT 1`,
    [roomId, permissionId || null, HOLDS_ROOM, dateFrom, dateTo, timeFrom || null, timeTo || null],
  )
  if (rows.length) throw conflict('Room already booked for this time slot', 'ROOM_CONFLICT')
}

async function upsertBooking(client, perm, roomId) {
  const room = await client.query('SELECT id FROM rooms WHERE id=$1', [roomId])
  if (!room.rows.length) throw badRequest('Unknown roomId')
  await assertRoomFree(client, { roomId, permissionId: perm.id, dateFrom: perm.date_from, dateTo: perm.date_to, timeFrom: perm.time_from, timeTo: perm.time_to })
  await client.query(
    `INSERT INTO room_bookings (room_id, permission_id, date_from, date_to, time_from, time_to)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (permission_id) DO UPDATE SET room_id=$1, date_from=$3, date_to=$4, time_from=$5, time_to=$6, status='PENDING', updated_at=now()`,
    [roomId, perm.id, perm.date_from, perm.date_to, perm.time_from, perm.time_to],
  )
}

/**
 * Night in-time extensions: record each listed member's saved gender and hostel alongside
 * their id, so approvers and the official document see them without re-entry.
 */
export async function withMemberSnapshot(client, type, details) {
  if (type !== 'LATE' || !details) return details
  const ids = [...(details.maleMemberIds || []), ...(details.femaleMemberIds || []), ...(details.memberIds || [])]
  if (!ids.length) return { ...details, memberSnapshot: [] }
  const { rows } = await client.query('SELECT id, name, gender, hostel FROM users WHERE id = ANY($1::uuid[])', [ids])
  return { ...details, memberSnapshot: rows.map((u) => ({ userId: u.id, name: u.name, gender: u.gender, hostel: u.hostel })) }
}

// ── create / update ──────────────────────────────────────────────────────────
export async function createPermission(client, user, input) {
  if (!PERMISSION_TYPES[input.type]) throw badRequest(`Unknown permission type. Allowed: ${Object.keys(PERMISSION_TYPES).join(', ')}`)
  const societyId = await resolveSociety(user, input.societyId, client)
  if (input.eventId) {
    const ev = await client.query('SELECT society_id FROM events WHERE id=$1', [input.eventId])
    if (!ev.rows[0] || ev.rows[0].society_id !== societyId) throw badRequest('eventId does not belong to this society')
  }
  const { rows } = await client.query(
    `INSERT INTO permissions (society_id, event_id, type, title, venue, date_from, date_to, time_from, time_to,
        document_file_id, document_url, details, created_by, last_modified_by, replaces_permission_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13,$14) RETURNING *`,
    [societyId, input.eventId || null, input.type, input.title || null, input.venue || null, input.dateFrom, input.dateTo,
     input.timeFrom || null, input.timeTo || null, input.documentFileId || null, input.documentUrl || null,
     JSON.stringify((await withMemberSnapshot(client, input.type, input.details)) || {}), user.id, input.replacesPermissionId || null],
  )
  const perm = rows[0]
  if (input.roomId) {
    if (perm.type !== 'ROOM_BOOKING') throw badRequest('roomId is only valid for ROOM_BOOKING permissions')
    await upsertBooking(client, perm, input.roomId)
  }
  return perm
}

export async function updatePermission(client, user, id, input) {
  const cur = (await client.query('SELECT * FROM permissions WHERE id=$1 FOR UPDATE', [id])).rows[0]
  if (!cur) throw notFound('Permission not found')
  await assertSocietyGS(user, cur.society_id, client)
  if (!EDITABLE.includes(cur.status)) throw conflict(`A ${cur.status} permission can no longer be edited`, 'NOT_EDITABLE')

  const pick = (k, col) => (input[k] !== undefined ? input[k] : cur[col])
  const next = {
    title: pick('title', 'title'), venue: pick('venue', 'venue'),
    date_from: pick('dateFrom', 'date_from'), date_to: pick('dateTo', 'date_to'),
    time_from: pick('timeFrom', 'time_from'), time_to: pick('timeTo', 'time_to'),
    document_file_id: pick('documentFileId', 'document_file_id'), document_url: pick('documentUrl', 'document_url'),
    details: input.details !== undefined ? await withMemberSnapshot(client, cur.type, { ...cur.details, ...input.details }) : cur.details,
  }
  if (next.date_to < next.date_from) throw badRequest('dateTo must not be before dateFrom')
  const { rows } = await client.query(
    `UPDATE permissions SET title=$2, venue=$3, date_from=$4, date_to=$5, time_from=$6, time_to=$7,
       document_file_id=$8, document_url=$9, details=$10, last_modified_by=$11, updated_at=now()
     WHERE id=$1 RETURNING *`,
    [id, next.title, next.venue, next.date_from, next.date_to, next.time_from, next.time_to,
     next.document_file_id, next.document_url, JSON.stringify(next.details), user.id],
  )
  const perm = rows[0]
  if (input.roomId) await upsertBooking(client, perm, input.roomId)
  else {
    const b = await client.query('SELECT room_id FROM room_bookings WHERE permission_id=$1', [id])
    if (b.rows[0]) await upsertBooking(client, perm, b.rows[0].room_id)
  }
  return perm
}

// ── the workflow transition ──────────────────────────────────────────────────
export async function transition(client, user, id, toStatus, comment) {
  const perm = (await client.query('SELECT * FROM permissions WHERE id=$1 FOR UPDATE', [id])).rows[0]
  if (!perm) throw notFound('Permission not found')

  const ctx = {
    isSocietyGS: await isGeneralSecretary(user.id, perm.society_id, client),
    isSocietyFacultyPresident: await isFacultyPresidentOf(user.id, perm.society_id, client),
  }
  // hide existence of other societies' drafts from non-owners
  if (perm.status === 'DRAFT' && !ctx.isSocietyGS && user.role !== 'ADMIN') throw notFound('Permission not found')

  const verdict = evaluateTransition(user, perm, toStatus, ctx)
  if (!verdict.ok) throw new HttpError(verdict.code === 'FORBIDDEN' ? 403 : 409, verdict.code, verdict.reason)

  const text = (comment || '').trim()
  if (needsComment(verdict.kind) && !text) {
    throw badRequest(
      verdict.kind === 'flag' ? 'Please specify what is wrong so the General Secretary can fix it' : 'Please give a reason for rejecting',
      'COMMENT_REQUIRED',
    )
  }

  if (verdict.kind === 'submit') {
    const b = await client.query('SELECT * FROM room_bookings WHERE permission_id=$1', [id])
    if (b.rows[0]) {
      await assertRoomFree(client, { roomId: b.rows[0].room_id, permissionId: id, dateFrom: perm.date_from, dateTo: perm.date_to, timeFrom: perm.time_from, timeTo: perm.time_to })
    }
  }

  const step = (
    await client.query(
      `INSERT INTO approval_steps (permission_id, from_status, to_status, decided_by, comment) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [id, perm.status, toStatus, user.id, text || null],
    )
  ).rows[0]
  await client.query(
    `UPDATE permissions SET status=$2, last_modified_by=$3, updated_at=now(),
       submitted_at = CASE WHEN $2 = 'SUBMITTED' THEN now() ELSE submitted_at END WHERE id=$1`,
    [id, toStatus, user.id],
  )
  const bookingStatus = toStatus === 'CONFIRMED' ? 'CONFIRMED' : toStatus === 'REJECTED' ? 'CANCELLED' : 'PENDING'
  await client.query(`UPDATE room_bookings SET status=$2, updated_at=now() WHERE permission_id=$1`, [id, bookingStatus])
  if (perm.type === 'EVENT' && perm.event_id) {
    await client.query(`UPDATE events SET status=$2, updated_at=now() WHERE id=$1`, [perm.event_id, toStatus])
  }
  // Final DOSA approval is the only moment an event budget becomes "utilised" (recorded once per permission).
  const budget = toStatus === 'CONFIRMED' ? await recordUtilisationOnFinalApproval(client, perm, step.id) : { recorded: false }
  await notifyTransition(client, { perm, toStatus, kind: verdict.kind, actorId: user.id, comment: text })
  return { step, kind: verdict.kind, budget }
}

// ── rejected → brand new permission ──────────────────────────────────────────
export async function clonePermission(client, user, id) {
  const cur = (await client.query('SELECT * FROM permissions WHERE id=$1 FOR UPDATE', [id])).rows[0]
  if (!cur) throw notFound('Permission not found')
  await assertSocietyGS(user, cur.society_id, client)
  if (cur.status !== 'REJECTED') throw conflict('Only rejected permissions can be re-created as a new permission', 'NOT_REJECTED')
  const dup = await client.query('SELECT id FROM permissions WHERE replaces_permission_id=$1', [id])
  if (dup.rows.length) throw conflict('A replacement for this permission already exists', 'ALREADY_CLONED')

  let eventId = cur.event_id
  if (cur.type === 'EVENT' && cur.event_id) {
    const ev = (await client.query('SELECT * FROM events WHERE id=$1', [cur.event_id])).rows[0]
    eventId = (
      await client.query(
        `INSERT INTO events (society_id,name,category,tags,target_years,description,venue,logo_file_id,date_from,date_to,time_from,time_to,
            tentative_budget,expected_participation,purpose,created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
        [ev.society_id, ev.name, ev.category, ev.tags, ev.target_years, ev.description, ev.venue, ev.logo_file_id, ev.date_from, ev.date_to,
         ev.time_from, ev.time_to, ev.tentative_budget, ev.expected_participation, ev.purpose, user.id],
      )
    ).rows[0].id
  }
  const copy = (
    await client.query(
      `INSERT INTO permissions (society_id,event_id,type,title,venue,date_from,date_to,time_from,time_to,document_file_id,document_url,details,
          created_by,last_modified_by,replaces_permission_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13,$14) RETURNING *`,
      [cur.society_id, eventId, cur.type, cur.title, cur.venue, cur.date_from, cur.date_to, cur.time_from, cur.time_to,
       cur.document_file_id, cur.document_url, JSON.stringify(cur.details), user.id, cur.id],
    )
  ).rows[0]
  const b = await client.query('SELECT room_id FROM room_bookings WHERE permission_id=$1', [id])
  if (b.rows[0]) await upsertBooking(client, copy, b.rows[0].room_id).catch(() => {}) // room may be taken now; GS re-picks
  return copy
}

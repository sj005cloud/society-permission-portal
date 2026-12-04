// Role-aware, society-specific notifications for permission status changes.
import { PERMISSION_TYPES } from './workflow.js'

const label = (perm) => perm.title || PERMISSION_TYPES[perm.type] || perm.type

async function idsFor(client, perm) {
  const q = async (sql, params) => (await client.query(sql, params)).rows.map((r) => r.id)
  return {
    gs: await q(`SELECT user_id AS id FROM memberships WHERE society_id=$1 AND role='GENERAL_SECRETARY'`, [perm.society_id]),
    fp: await q(`SELECT faculty_president_id AS id FROM societies WHERE id=$1 AND faculty_president_id IS NOT NULL`, [perm.society_id]),
    adosa: await q(`SELECT id FROM users WHERE role='ADOSA' AND is_active`, []),
    dosa: await q(`SELECT id FROM users WHERE role='DOSA' AND is_active`, []),
  }
}

/**
 * Work out who hears about a transition, and what they are told.
 * Pure function (exported for tests): returns [{ audience, type, title, body }].
 */
export function plan(toStatus, kind, name, society, comment) {
  const why = comment ? ` Comment: ${comment}` : ''
  switch (toStatus) {
    case 'SUBMITTED':
      return [
        { audience: 'fp', type: 'PERMISSION_SUBMITTED', title: `New request from ${society}`, body: `"${name}" is awaiting your approval as Faculty President.` },
        { audience: 'gs', type: 'PERMISSION_SUBMITTED', title: `"${name}" submitted`, body: 'Sent to the Faculty President for approval.' },
      ]
    case 'FACULTY_APPROVED':
      return [
        { audience: 'adosa', type: 'PERMISSION_FORWARDED', title: `Forwarded: "${name}" (${society})`, body: 'Approved by the Faculty President and awaiting your approval as ADOSA.' },
        { audience: 'gs', type: 'PERMISSION_APPROVED', title: `"${name}" approved by Faculty President`, body: 'Forwarded to ADOSA.' },
      ]
    case 'BUDGET_APPROVED':
      return [
        { audience: 'dosa', type: 'PERMISSION_FORWARDED', title: `Forwarded: "${name}" (${society})`, body: 'Approved by ADOSA and awaiting your final approval as DOSA.' },
        { audience: 'gs', type: 'PERMISSION_APPROVED', title: `"${name}" approved by ADOSA`, body: 'Forwarded to DOSA for final approval.' },
        { audience: 'fp', type: 'PERMISSION_APPROVED', title: `"${name}" approved by ADOSA`, body: `${society} request forwarded to DOSA.` },
      ]
    case 'CONFIRMED':
      return ['gs', 'fp', 'adosa'].map((audience) => ({
        audience, type: 'PERMISSION_CONFIRMED', title: `"${name}" approved by DOSA`,
        body: `Final approval granted for ${society}. The official permission document is being prepared.`,
      }))
    case 'REJECTED':
      return ['gs', 'fp'].map((audience) => ({ audience, type: 'PERMISSION_REJECTED', title: `"${name}" rejected`, body: `${society} request was rejected.${why}` }))
    case 'REVISION_REQUIRED':
      return ['gs', 'fp'].map((audience) => ({ audience, type: 'PERMISSION_CORRECTION_REQUESTED', title: `Changes requested: "${name}"`, body: `${society} request was sent back for corrections.${why}` }))
    default:
      return []
  }
}

/** Persist notifications for a status change. Runs inside the transition's transaction. */
export async function notifyTransition(client, { perm, toStatus, kind, actorId, comment }) {
  const society = (await client.query('SELECT name FROM societies WHERE id=$1', [perm.society_id])).rows[0]?.name || 'Society'
  const ids = await idsFor(client, perm)
  const seen = new Set([actorId])
  for (const n of plan(toStatus, kind, label(perm), society, comment)) {
    for (const userId of ids[n.audience]) {
      if (seen.has(userId)) continue
      seen.add(userId)
      await client.query(
        `INSERT INTO notifications (user_id, type, title, body, data) VALUES ($1,$2,$3,$4,$5)`,
        [userId, n.type, n.title, n.body, JSON.stringify({ permissionId: perm.id, societyId: perm.society_id, eventId: perm.event_id, status: toStatus })])
    }
  }
}

/** Tell the society side that the official document is ready (or could not be produced). */
export async function notifyDocument(client, perm, ok) {
  const recipients = (await client.query(
    `SELECT user_id AS id FROM memberships WHERE society_id=$1 AND role='GENERAL_SECRETARY'
     UNION SELECT faculty_president_id FROM societies WHERE id=$1 AND faculty_president_id IS NOT NULL`, [perm.society_id])).rows
  for (const { id } of recipients) {
    await client.query(
      `INSERT INTO notifications (user_id, type, title, body, data) VALUES ($1,$2,$3,$4,$5)`,
      [id, ok ? 'OFFICIAL_DOCUMENT_READY' : 'OFFICIAL_DOCUMENT_FAILED',
       ok ? `Official document ready: "${label(perm)}"` : `Official document could not be generated: "${label(perm)}"`,
       ok ? 'You can view and download it from the permission.' : 'ADOSA or DOSA can regenerate it from the permission.',
       JSON.stringify({ permissionId: perm.id, societyId: perm.society_id, eventId: perm.event_id })])
  }
}

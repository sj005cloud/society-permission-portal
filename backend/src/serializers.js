import { LEVELS, PERMISSION_TYPES, levelForStatus } from './workflow.js'

export const userBasic = (r, p = '') => (r[`${p}id`] ? { id: r[`${p}id`], name: r[`${p}name`], email: r[`${p}email`], role: r[`${p}role`] } : null)

export const fileUrl = (id) => (id ? `/files/${id}` : null)
export const logoUrl = (id) => (id ? `/public/logos/${id}` : null)

export function stepOut(r) {
  return {
    id: r.id,
    permissionId: r.permission_id,
    fromStatus: r.from_status,
    toStatus: r.to_status,
    decidedByUserId: r.decided_by,
    decider: { id: r.decided_by, name: r.decider_name, email: r.decider_email, role: r.decider_role },
    comment: r.comment,
    createdAt: r.created_at,
  }
}

export const objectionOut = (r) => ({
  id: r.id,
  permissionId: r.permission_id,
  raisedById: r.raised_by,
  raisedBy: r.raiser_name ? { id: r.raised_by, name: r.raiser_name, role: r.raiser_role } : undefined,
  comment: r.comment,
  raisedAt: r.raised_at,
  cededAt: r.ceded_at,
})

export const roomOut = (r) => ({
  id: r.id, name: r.name, building: r.building, capacity: r.capacity, type: r.type,
  createdAt: r.created_at, updatedAt: r.updated_at,
})

export const bookingOut = (r) => ({
  id: r.id,
  roomId: r.room_id,
  permissionId: r.permission_id,
  dateFrom: r.date_from, dateTo: r.date_to, timeFrom: r.time_from, timeTo: r.time_to,
  status: r.status,
  room: r.room_name ? { id: r.room_id, name: r.room_name, building: r.room_building, capacity: r.room_capacity, type: r.room_type } : undefined,
  createdAt: r.created_at, updatedAt: r.updated_at,
})

/**
 * Timeline for the *current* approval cycle (resets each time the society resubmits),
 * in the shape the UI's timeline component renders.
 */
export function buildTimeline(perm, steps, creatorName) {
  const fmt = (d) => d
  const lastSubmitIdx = [...steps].map((s) => s.to_status).lastIndexOf('SUBMITTED')
  const cycle = lastSubmitIdx >= 0 ? steps.slice(lastSubmitIdx) : []
  const created = {
    label: perm.type === 'EVENT' ? 'Event Created' : 'Permission Created',
    date: fmt(perm.created_at),
    subtext: `Created by ${creatorName || 'society'}`,
    status: 'completed',
  }
  const out = [created]
  let blocked = false
  for (const lvl of LEVELS) {
    // the decision taken *at* this level = step whose from_status is this level's status
    const step = cycle.find((s) => s.from_status === lvl.status)
    if (step && step.to_status === lvl.approveTo) {
      out.push({ label: `Approved by ${lvl.label}`, date: fmt(step.created_at), subtext: `Approved by ${step.decider_name}`, status: 'completed', comment: step.comment || undefined })
    } else if (step && step.to_status === 'REVISION_REQUIRED') {
      out.push({ label: `Flagged by ${lvl.label}`, date: fmt(step.created_at), subtext: `Flagged by ${step.decider_name}`, status: 'flagged', comment: step.comment || undefined })
      blocked = true
    } else if (step && step.to_status === 'REJECTED') {
      out.push({ label: `Rejected by ${lvl.label}`, date: fmt(step.created_at), subtext: `Rejected by ${step.decider_name}`, status: 'flagged', comment: step.comment || undefined })
      blocked = true
    } else {
      const isCurrent = !blocked && perm.status === lvl.status
      out.push({
        label: `Approved by ${lvl.label}`,
        date: isCurrent ? fmt(perm.submitted_at || perm.updated_at) : 'TBD',
        subtext: isCurrent ? 'Pending' : 'Waiting',
        status: isCurrent ? 'current' : 'pending',
      })
    }
  }
  return out
}

export function permissionOut(r, extra = {}) {
  const lvl = levelForStatus(r.status)
  return {
    id: r.id,
    societyId: r.society_id,
    society: r.society_name ? { id: r.society_id, name: r.society_name, abbreviation: r.society_abbr } : undefined,
    eventId: r.event_id,
    event: r.event_name ? { id: r.event_id, name: r.event_name } : undefined,
    type: r.type,
    typeLabel: PERMISSION_TYPES[r.type] || r.type,
    title: r.title || PERMISSION_TYPES[r.type] || r.type,
    venue: r.venue,
    dateFrom: r.date_from, dateTo: r.date_to, timeFrom: r.time_from, timeTo: r.time_to,
    documentUrl: r.document_file_id ? fileUrl(r.document_file_id) : r.document_url,
    details: r.details || {},
    status: r.status,
    awaiting: lvl ? lvl.label : null,
    feedback: ['REVISION_REQUIRED', 'REJECTED'].includes(r.status) ? r.last_feedback || null : null,
    createdByUserId: r.created_by,
    createdBy: r.creator_name ? { id: r.created_by, name: r.creator_name } : undefined,
    lastModifiedByUserId: r.last_modified_by,
    replacesPermissionId: r.replaces_permission_id,
    submittedAt: r.submitted_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    // Only availability is exposed here; the file itself is served by GET /permissions/:id/official-document.
    officialDocument: r.status === 'CONFIRMED'
      ? { available: !!r.official_document_file_id, generatedAt: r.official_document_generated_at || null, error: r.official_document_error || null }
      : null,
    ...extra,
  }
}

export function eventOut(r, extra = {}) {
  return {
    id: r.id,
    societyId: r.society_id,
    society: r.society_name ? { id: r.society_id, name: r.society_name, abbreviation: r.society_abbr } : undefined,
    name: r.name,
    category: r.category,
    tags: r.tags || [],
    targetYears: r.target_years || [],
    description: r.description,
    venue: r.venue,
    logoUrl: logoUrl(r.logo_file_id),
    dateFrom: r.date_from, dateTo: r.date_to, timeFrom: r.time_from, timeTo: r.time_to,
    tentativeBudget: r.tentative_budget,
    expectedParticipation: r.expected_participation,
    purpose: r.purpose,
    status: r.status,
    createdByUserId: r.created_by,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    ...extra,
  }
}

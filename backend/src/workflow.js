// The approval workflow. Single source of truth for who can do what, and when.
//
//   DRAFT ──submit──▶ SUBMITTED ──Faculty President──▶ FACULTY_APPROVED ──ADOSA──▶ BUDGET_APPROVED ──DOSA──▶ CONFIRMED
//                         │                                  │                            │
//                         └──────── any level may ───────────┴────────────────────────────┘
//                                   REJECT  → REJECTED          (terminal: society must create a NEW permission)
//                                   FLAG    → REVISION_REQUIRED (society edits, then resubmits → back to SUBMITTED)

export const STATUSES = [
  'DRAFT', 'SUBMITTED', 'FACULTY_APPROVED', 'BUDGET_APPROVED', 'CONFIRMED', 'REJECTED', 'REVISION_REQUIRED',
]

export const LEVELS = [
  { n: 1, status: 'SUBMITTED',         role: 'FACULTY_PRESIDENT', approveTo: 'FACULTY_APPROVED', label: 'Faculty President' },
  { n: 2, status: 'FACULTY_APPROVED',  role: 'ADOSA',             approveTo: 'BUDGET_APPROVED',  label: 'ADOSA' },
  { n: 3, status: 'BUDGET_APPROVED',   role: 'DOSA',              approveTo: 'CONFIRMED',        label: 'DOSA' },
]

export const levelForStatus = (status) => LEVELS.find((l) => l.status === status) || null
export const EDITABLE = ['DRAFT', 'REVISION_REQUIRED']
export const TERMINAL = ['REJECTED', 'CONFIRMED']
// Statuses in which a room booking blocks the room for others
export const HOLDS_ROOM = ['SUBMITTED', 'FACULTY_APPROVED', 'BUDGET_APPROVED', 'CONFIRMED']

// Every kind of permission a society can request. Add a new one here (plus a
// template in the UI) — no database migration needed; extra fields go in `details`.
export const PERMISSION_TYPES = {
  EVENT: 'Event Approval',
  ROOM_BOOKING: 'Room Booking',
  LATE: 'Night Intime Extension',
  DESK: 'PR Desk Set-up',
  FLEX: 'Flex / Hoarding Approval',
  GENERAL: 'General Permission',
  SECURITY_HOUSEKEEPING: 'Security Guards / Housekeeping',
  ELECTRICITY_FIRE_SAFETY: 'Electricity & Fire Safety',
  PURCHASE_INDENT: 'Purchase Indent',
  LIST_OF_WINNERS: 'List of Winners',
}

/**
 * Decide whether `actor` may move `permission` to `toStatus`.
 * @param actor { id, role }
 * @param permission { status, society_id }
 * @param ctx { isSocietyGS: boolean, isSocietyFacultyPresident: boolean }
 * @returns { ok: true, kind: 'submit'|'approve'|'reject'|'flag', level? } | { ok: false, code, reason }
 */
export function evaluateTransition(actor, permission, toStatus, ctx) {
  const from = permission.status
  const isAdmin = actor.role === 'ADMIN'

  // Society side: submit / resubmit
  if (toStatus === 'SUBMITTED') {
    if (!EDITABLE.includes(from)) return { ok: false, code: 'INVALID_TRANSITION', reason: `A permission in ${from} cannot be (re)submitted` }
    if (!ctx.isSocietyGS && !isAdmin) return { ok: false, code: 'FORBIDDEN', reason: 'Only the society General Secretary can submit permissions' }
    return { ok: true, kind: 'submit' }
  }

  const level = levelForStatus(from)
  if (!level) return { ok: false, code: 'INVALID_TRANSITION', reason: `No approval is pending on a ${from} permission` }

  const roleOk =
    isAdmin ||
    (level.role === 'FACULTY_PRESIDENT' ? actor.role === 'FACULTY_PRESIDENT' && ctx.isSocietyFacultyPresident : actor.role === level.role)
  if (!roleOk) return { ok: false, code: 'FORBIDDEN', reason: `This permission is awaiting ${level.label} approval` }

  if (toStatus === level.approveTo) return { ok: true, kind: 'approve', level }
  if (toStatus === 'REJECTED') return { ok: true, kind: 'reject', level }
  if (toStatus === 'REVISION_REQUIRED') return { ok: true, kind: 'flag', level }
  return { ok: false, code: 'INVALID_TRANSITION', reason: `Invalid transition ${from} → ${toStatus}` }
}

export const needsComment = (kind) => kind === 'reject' || kind === 'flag'

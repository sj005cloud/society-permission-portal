export const STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'FACULTY_APPROVED',
  'BUDGET_APPROVED',
  'CONFIRMED',
  'REJECTED',
  'REVISION_REQUIRED',
] as const

export type PermissionStatus = (typeof STATUSES)[number]

export const ROLES = [
  'STUDENT',
  'FACULTY_PRESIDENT',
  'ADOSA',
  'DOSA',
  'ADMIN',
] as const

export type ActorRole = (typeof ROLES)[number]

export interface Actor {
  id: string
  role: ActorRole
}

export interface PermissionState {
  id: string
  societyId: string
  status: PermissionStatus
}

export interface TransitionContext {
  isSocietyGeneralSecretary: boolean
  isSocietyFacultyPresident: boolean
}

export interface ApprovalLevel {
  n: 1 | 2 | 3
  status: 'SUBMITTED' | 'FACULTY_APPROVED' | 'BUDGET_APPROVED'
  role: 'FACULTY_PRESIDENT' | 'ADOSA' | 'DOSA'
  approveTo: 'FACULTY_APPROVED' | 'BUDGET_APPROVED' | 'CONFIRMED'
  label: 'Faculty President' | 'ADOSA' | 'DOSA'
}

export const LEVELS = [
  {
    n: 1,
    status: 'SUBMITTED',
    role: 'FACULTY_PRESIDENT',
    approveTo: 'FACULTY_APPROVED',
    label: 'Faculty President',
  },
  {
    n: 2,
    status: 'FACULTY_APPROVED',
    role: 'ADOSA',
    approveTo: 'BUDGET_APPROVED',
    label: 'ADOSA',
  },
  {
    n: 3,
    status: 'BUDGET_APPROVED',
    role: 'DOSA',
    approveTo: 'CONFIRMED',
    label: 'DOSA',
  },
] as const satisfies readonly ApprovalLevel[]

export const EDITABLE = [
  'DRAFT',
  'REVISION_REQUIRED',
] as const satisfies readonly PermissionStatus[]
export const TERMINAL = [
  'REJECTED',
  'CONFIRMED',
] as const satisfies readonly PermissionStatus[]
export const HOLDS_ROOM = [
  'SUBMITTED',
  'FACULTY_APPROVED',
  'BUDGET_APPROVED',
  'CONFIRMED',
] as const satisfies readonly PermissionStatus[]

export type DecisionKind = 'submit' | 'approve' | 'reject' | 'flag'

export type AllowedDecision =
  | { ok: true; kind: 'submit' }
  | { ok: true; kind: 'approve'; level: ApprovalLevel }
  | { ok: true; kind: 'reject'; level: ApprovalLevel }
  | { ok: true; kind: 'flag'; level: ApprovalLevel }

export type DeniedDecision = {
  ok: false
  code: 'FORBIDDEN' | 'INVALID_TRANSITION'
  reason: string
}

export type TransitionDecision = AllowedDecision | DeniedDecision

export function levelForStatus(status: PermissionStatus): ApprovalLevel | null {
  return LEVELS.find((level) => level.status === status) ?? null
}

export function hasRequiredReason(
  kind: DecisionKind,
  reason: string | null | undefined,
): boolean {
  return kind !== 'reject' && kind !== 'flag'
    ? true
    : typeof reason === 'string' && reason.trim().length > 0
}

export function isRoomHoldingStatus(status: PermissionStatus): boolean {
  return HOLDS_ROOM.some((holdingStatus) => holdingStatus === status)
}

export function evaluateTransition(
  actor: Actor,
  permission: PermissionState,
  toStatus: PermissionStatus,
  context: TransitionContext,
): TransitionDecision {
  const from = permission.status
  const isAdmin = actor.role === 'ADMIN'

  if (toStatus === 'SUBMITTED') {
    if (!EDITABLE.some((editableStatus) => editableStatus === from)) {
      return {
        ok: false,
        code: 'INVALID_TRANSITION',
        reason: `A permission in ${from} cannot be (re)submitted`,
      }
    }

    if (!context.isSocietyGeneralSecretary && !isAdmin) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        reason: 'Only the society General Secretary can submit permissions',
      }
    }

    return { ok: true, kind: 'submit' }
  }

  const level = levelForStatus(from)
  if (!level) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      reason: `No approval is pending on a ${from} permission`,
    }
  }

  const roleIsAllowed =
    isAdmin ||
    (level.role === 'FACULTY_PRESIDENT'
      ? actor.role === 'FACULTY_PRESIDENT' && context.isSocietyFacultyPresident
      : actor.role === level.role)

  if (!roleIsAllowed) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      reason: `This permission is awaiting ${level.label} approval`,
    }
  }

  if (toStatus === level.approveTo) {
    return { ok: true, kind: 'approve', level }
  }
  if (toStatus === 'REJECTED') {
    return { ok: true, kind: 'reject', level }
  }
  if (toStatus === 'REVISION_REQUIRED') {
    return { ok: true, kind: 'flag', level }
  }

  return {
    ok: false,
    code: 'INVALID_TRANSITION',
    reason: `Invalid transition ${from} → ${toStatus}`,
  }
}

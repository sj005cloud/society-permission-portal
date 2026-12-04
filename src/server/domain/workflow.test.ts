import { describe, expect, it } from 'vitest'
import {
  evaluateTransition,
  hasRequiredReason,
  isRoomHoldingStatus,
} from './workflow'
import type {
  Actor,
  PermissionState,
  PermissionStatus,
  TransitionContext,
} from './workflow'

const student: Actor = { id: 'student-1', role: 'STUDENT' }
const generalSecretary: Actor = { id: 'gs-1', role: 'STUDENT' }
const facultyPresident: Actor = { id: 'faculty-1', role: 'FACULTY_PRESIDENT' }
const adosa: Actor = { id: 'adosa-1', role: 'ADOSA' }
const dosa: Actor = { id: 'dosa-1', role: 'DOSA' }
const admin: Actor = { id: 'admin-1', role: 'ADMIN' }

const context: TransitionContext = {
  isSocietyGeneralSecretary: false,
  isSocietyFacultyPresident: false,
}

function permission(status: PermissionStatus): PermissionState {
  return { id: 'permission-1', societyId: 'society-1', status }
}

describe('permission workflow transitions', () => {
  it('allows a society general secretary to submit new and revision-required permissions', () => {
    const submissionContext = { ...context, isSocietyGeneralSecretary: true }

    expect(
      evaluateTransition(
        generalSecretary,
        permission('DRAFT'),
        'SUBMITTED',
        submissionContext,
      ),
    ).toEqual({ ok: true, kind: 'submit' })
    expect(
      evaluateTransition(
        generalSecretary,
        permission('REVISION_REQUIRED'),
        'SUBMITTED',
        submissionContext,
      ),
    ).toEqual({ ok: true, kind: 'submit' })
  })

  it('forbids non-secretaries from submitting and rejects resubmission from other states', () => {
    expect(
      evaluateTransition(student, permission('DRAFT'), 'SUBMITTED', context),
    ).toMatchObject({
      ok: false,
      code: 'FORBIDDEN',
    })
    expect(
      evaluateTransition(admin, permission('SUBMITTED'), 'SUBMITTED', context),
    ).toMatchObject({ ok: false, code: 'INVALID_TRANSITION' })
  })

  it('requires the society faculty president, then ADOSA, then DOSA to approve in order', () => {
    expect(
      evaluateTransition(
        facultyPresident,
        permission('SUBMITTED'),
        'FACULTY_APPROVED',
        { ...context, isSocietyFacultyPresident: true },
      ),
    ).toMatchObject({
      ok: true,
      kind: 'approve',
      level: { n: 1, label: 'Faculty President' },
    })

    expect(
      evaluateTransition(
        adosa,
        permission('FACULTY_APPROVED'),
        'BUDGET_APPROVED',
        context,
      ),
    ).toMatchObject({
      ok: true,
      kind: 'approve',
      level: { n: 2, label: 'ADOSA' },
    })

    expect(
      evaluateTransition(
        dosa,
        permission('BUDGET_APPROVED'),
        'CONFIRMED',
        context,
      ),
    ).toMatchObject({
      ok: true,
      kind: 'approve',
      level: { n: 3, label: 'DOSA' },
    })
  })

  it('lets admins submit and act at every approval level', () => {
    expect(
      evaluateTransition(admin, permission('DRAFT'), 'SUBMITTED', context),
    ).toEqual({
      ok: true,
      kind: 'submit',
    })

    const approvalCases = [
      ['SUBMITTED', 'FACULTY_APPROVED'],
      ['FACULTY_APPROVED', 'BUDGET_APPROVED'],
      ['BUDGET_APPROVED', 'CONFIRMED'],
    ] as const

    for (const [from, to] of approvalCases) {
      expect(
        evaluateTransition(admin, permission(from), to, context),
      ).toMatchObject({
        ok: true,
        kind: 'approve',
      })
    }
  })

  it('forbids the wrong approver and a faculty president outside the society', () => {
    expect(
      evaluateTransition(
        adosa,
        permission('SUBMITTED'),
        'FACULTY_APPROVED',
        context,
      ),
    ).toMatchObject({ ok: false, code: 'FORBIDDEN' })
    expect(
      evaluateTransition(
        facultyPresident,
        permission('SUBMITTED'),
        'FACULTY_APPROVED',
        context,
      ),
    ).toMatchObject({ ok: false, code: 'FORBIDDEN' })
  })

  it('allows reject and flag decisions at the current approval level', () => {
    expect(
      evaluateTransition(
        adosa,
        permission('FACULTY_APPROVED'),
        'REJECTED',
        context,
      ),
    ).toMatchObject({
      ok: true,
      kind: 'reject',
      level: { n: 2 },
    })
    expect(
      evaluateTransition(
        dosa,
        permission('BUDGET_APPROVED'),
        'REVISION_REQUIRED',
        context,
      ),
    ).toMatchObject({ ok: true, kind: 'flag', level: { n: 3 } })
  })

  it('requires a nonblank reason for reject and flag decisions', () => {
    for (const kind of ['reject', 'flag'] as const) {
      expect(hasRequiredReason(kind, undefined)).toBe(false)
      expect(hasRequiredReason(kind, '  \n  ')).toBe(false)
      expect(hasRequiredReason(kind, 'Needs a schedule update')).toBe(true)
    }

    expect(hasRequiredReason('submit', undefined)).toBe(true)
    expect(hasRequiredReason('approve', undefined)).toBe(true)
  })

  it('rejects invalid moves and does not allow terminal permissions to move again', () => {
    expect(
      evaluateTransition(
        facultyPresident,
        permission('SUBMITTED'),
        'BUDGET_APPROVED',
        { ...context, isSocietyFacultyPresident: true },
      ),
    ).toMatchObject({ ok: false, code: 'INVALID_TRANSITION' })
    expect(
      evaluateTransition(admin, permission('REJECTED'), 'SUBMITTED', context),
    ).toMatchObject({
      ok: false,
      code: 'INVALID_TRANSITION',
    })
    expect(
      evaluateTransition(
        admin,
        permission('CONFIRMED'),
        'REVISION_REQUIRED',
        context,
      ),
    ).toMatchObject({ ok: false, code: 'INVALID_TRANSITION' })
  })

  it('holds rooms only in submitted and approved or confirmed states', () => {
    expect(
      (
        [
          'SUBMITTED',
          'FACULTY_APPROVED',
          'BUDGET_APPROVED',
          'CONFIRMED',
        ] as const
      ).every(isRoomHoldingStatus),
    ).toBe(true)
    expect(
      (['DRAFT', 'REJECTED', 'REVISION_REQUIRED'] as const).some(
        isRoomHoldingStatus,
      ),
    ).toBe(false)
  })
})

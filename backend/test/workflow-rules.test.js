// Pure unit tests for the approval rules (no database needed): `node --test test/workflow-rules.test.js`
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateTransition, LEVELS } from '../src/workflow.js'

const gs = { id: 'gs', role: 'STUDENT' }
const member = { id: 'm', role: 'STUDENT' }
const fp = { id: 'fp', role: 'FACULTY_PRESIDENT' }
const otherFp = { id: 'fp2', role: 'FACULTY_PRESIDENT' }
const adosa = { id: 'a', role: 'ADOSA' }
const dosa = { id: 'd', role: 'DOSA' }
const GS = { isSocietyGS: true, isSocietyFacultyPresident: false }
const FP = { isSocietyGS: false, isSocietyFacultyPresident: true }
const NONE = { isSocietyGS: false, isSocietyFacultyPresident: false }
const ev = (actor, from, to, ctx) => evaluateTransition(actor, { status: from }, to, ctx)

test('GS submits / resubmits; nobody else can; final states cannot be resubmitted', () => {
  assert.ok(ev(gs, 'DRAFT', 'SUBMITTED', GS).ok)
  assert.ok(ev(gs, 'REVISION_REQUIRED', 'SUBMITTED', GS).ok)
  assert.ok(!ev(member, 'DRAFT', 'SUBMITTED', NONE).ok)
  for (const s of ['REJECTED', 'CONFIRMED', 'SUBMITTED', 'FACULTY_APPROVED', 'BUDGET_APPROVED']) assert.ok(!ev(gs, s, 'SUBMITTED', GS).ok, s)
})

test('approval is strictly sequential: Faculty President → ADOSA → DOSA', () => {
  assert.equal(ev(fp, 'SUBMITTED', 'FACULTY_APPROVED', FP).kind, 'approve')
  assert.equal(ev(adosa, 'FACULTY_APPROVED', 'BUDGET_APPROVED', NONE).kind, 'approve')
  assert.equal(ev(dosa, 'BUDGET_APPROVED', 'CONFIRMED', NONE).kind, 'approve')
  assert.ok(!ev(adosa, 'SUBMITTED', 'FACULTY_APPROVED', NONE).ok)
  assert.ok(!ev(dosa, 'SUBMITTED', 'CONFIRMED', NONE).ok)
  assert.ok(!ev(dosa, 'FACULTY_APPROVED', 'CONFIRMED', NONE).ok)
  assert.ok(!ev(fp, 'FACULTY_APPROVED', 'BUDGET_APPROVED', FP).ok)
  assert.ok(!ev(fp, 'SUBMITTED', 'CONFIRMED', FP).ok, 'no skipping levels')
  assert.ok(!ev(otherFp, 'SUBMITTED', 'FACULTY_APPROVED', NONE).ok, "another society's Faculty President")
  assert.ok(!ev(gs, 'SUBMITTED', 'FACULTY_APPROVED', GS).ok, 'GS cannot approve')
})

test('every level can reject (final) or flag (back to the GS)', () => {
  for (const [from, actor, ctx] of [['SUBMITTED', fp, FP], ['FACULTY_APPROVED', adosa, NONE], ['BUDGET_APPROVED', dosa, NONE]]) {
    assert.equal(ev(actor, from, 'REJECTED', ctx).kind, 'reject', `reject at ${from}`)
    assert.equal(ev(actor, from, 'REVISION_REQUIRED', ctx).kind, 'flag', `flag at ${from}`)
  }
  for (const s of ['REJECTED', 'CONFIRMED', 'DRAFT', 'REVISION_REQUIRED'])
    for (const a of [fp, adosa, dosa])
      for (const to of ['FACULTY_APPROVED', 'REJECTED', 'REVISION_REQUIRED']) assert.ok(!ev(a, s, to, FP).ok, `${s} → ${to}`)
})

test('flag → GS fixes → resubmit restarts at level 1 and can reach CONFIRMED', () => {
  let s = 'DRAFT'
  const go = (a, to, c) => { const v = ev(a, s, to, c); assert.ok(v.ok, `${s}→${to}`); s = to }
  go(gs, 'SUBMITTED', GS); go(fp, 'FACULTY_APPROVED', FP); go(adosa, 'REVISION_REQUIRED', NONE)
  go(gs, 'SUBMITTED', GS)
  assert.equal(s, LEVELS[0].status)
  go(fp, 'FACULTY_APPROVED', FP); go(adosa, 'BUDGET_APPROVED', NONE); go(dosa, 'CONFIRMED', NONE)
  assert.equal(s, 'CONFIRMED')
})

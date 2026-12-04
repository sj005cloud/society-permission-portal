// Society Info: budget dashboard (sanctioned / utilised / remaining) and Team Info profile pop-up API.
// Needs a scratch Postgres (DATABASE_URL); wipes the schema first, like the other integration tests.
process.env.DATABASE_URL ||= 'postgres://postgres:postgres@localhost:5432/society_portal_test'
process.env.SEED_DEMO = 'true'
process.env.NODE_ENV = 'test'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
const { pool, migrate } = await import('../src/db.js')
const { seed } = await import('../src/seed.js')
const { createApp } = await import('../src/app.js')

let api, gdg, ccs
const tok = {}
const login = async (email) => {
  const r = await api.post('/auth/login').send({ email, password: 'User@123' })
  assert.equal(r.status, 200, `login ${email}`)
  return r.body.token
}
const as = (who) => ({ Authorization: `Bearer ${tok[who]}` })
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
const approve = (id, who, toStatus, comment) => api.post(`/permissions/${id}/approval`).set(as(who)).send({ toStatus, comment })
const budget = async (who, soc) => {
  const r = await api.get(`/societies/${soc.id}/budget`).set(as(who))
  assert.equal(r.status, 200, JSON.stringify(r.body))
  return r.body
}

/** Create an event + submit it; returns the permission id. */
async function submitted(soc, name, tentativeBudget) {
  const ev = await api.post('/events').set(as('gs')).send({ societyId: soc.id, name, dateFrom: day(30), dateTo: day(31), ...(tentativeBudget === undefined ? {} : { tentativeBudget }) })
  assert.equal(ev.status, 201, JSON.stringify(ev.body))
  assert.equal((await api.post(`/events/${ev.body.id}/submit`).set(as('gs'))).status, 200)
  return ev.body.permissionId
}
const toDosa = async (pid) => {
  assert.equal((await approve(pid, 'fp', 'FACULTY_APPROVED')).status, 201)
  assert.equal((await approve(pid, 'adosa', 'BUDGET_APPROVED')).status, 201)
}

before(async () => {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  await migrate()
  await seed()
  await migrate() // re-runnable
  await seed()
  api = request(createApp())
  for (const [k, e] of Object.entries({ gs: 'soc', member: 'member', fp: 'faculty', adosa: 'adosa', dosa: 'dosa', admin: 'admin' })) tok[k] = await login(`${e}@thapar.edu`)
  const socs = (await api.get('/societies').set(as('dosa'))).body
  gdg = socs.find((s) => s.name === 'GDG')
  ccs = socs.find((s) => s.name === 'CCS')
})
after(() => pool.end())

test('every society has its own ₹50,000 budget record; re-running migrations/seed keeps one row each', async () => {
  const { rows } = await pool.query('SELECT (SELECT count(*)::int FROM societies) AS socs, count(*)::int AS budgets, bool_and(sanctioned_amount = 50000) AS all50k FROM society_budgets')
  assert.equal(rows[0].socs, rows[0].budgets)
  assert.equal(rows[0].all50k, true)
})

test('seeded demo event already approved by DOSA is counted once (legacy backfill); others untouched', async () => {
  const g = await budget('gs', gdg)
  assert.equal(g.sanctioned, 50000)
  const ledger = await pool.query(`SELECT count(*)::int n FROM budget_utilisations WHERE society_id=$1`, [gdg.id])
  assert.equal(ledger.rows[0].n, g.approvedEventsCounted)
})

test('only final DOSA approval counts: pending / forwarded / rejected / flagged do not change the budget', async () => {
  const before = await budget('gs', ccs)
  const a = await submitted(ccs, 'Event A', '10000')
  const b = await submitted(ccs, 'Event B', '5000')
  const c = await submitted(ccs, 'Event C', '8000')
  const d = await submitted(ccs, 'Event D', '700')

  assert.deepEqual(await budget('gs', ccs), before, 'submitted does not count')
  await toDosa(a)
  await toDosa(b)
  assert.equal((await approve(c, 'fp', 'REJECTED', 'No')).status, 201)
  assert.equal((await approve(d, 'fp', 'REVISION_REQUIRED', 'Fix')).status, 201)
  assert.deepEqual(await budget('gs', ccs), before, 'forwarded to DOSA / rejected / flagged do not count')

  assert.equal((await approve(a, 'dosa', 'CONFIRMED')).status, 201)
  const after = await budget('gs', ccs)
  assert.equal(after.utilised, before.utilised + 10000)
  assert.equal(after.remaining, before.sanctioned - after.utilised)
  assert.equal(after.sanctioned, 50000)
  // B is still waiting for DOSA: still not counted
  assert.equal(after.utilised - before.utilised, 10000)
})

test('repeated / concurrent approval of the same permission never double counts', async () => {
  const start = await budget('gs', gdg)
  const pid = await submitted(gdg, 'Double Count Fest', '2000')
  await toDosa(pid)
  const results = await Promise.all([1, 2, 3, 4, 5].map(() => approve(pid, 'dosa', 'CONFIRMED')))
  assert.equal(results.filter((r) => r.status === 201).length, 1, 'exactly one approval wins')
  assert.ok(results.every((r) => [201, 403, 409].includes(r.status)))
  assert.equal((await approve(pid, 'dosa', 'CONFIRMED')).status, 409) // repeat after the fact
  await api.get(`/permissions/${pid}`).set(as('gs')) // refreshes are read-only
  await api.get(`/societies/${gdg.id}/budget`).set(as('gs'))
  const end = await budget('gs', gdg)
  assert.equal(end.utilised, start.utilised + 2000)
  const rows = await pool.query('SELECT count(*)::int n FROM budget_utilisations WHERE permission_id=$1', [pid])
  assert.equal(rows.rows[0].n, 1)
  // the ledger refuses a second row for the same permission even if code tried
  await assert.rejects(pool.query(`INSERT INTO budget_utilisations (society_id, permission_id, amount) VALUES ($1,$2,1)`, [gdg.id, pid]))
})

test('societies have independent budgets', async () => {
  const g0 = await budget('dosa', gdg)
  const c0 = await budget('dosa', ccs)
  const pid = await submitted(gdg, 'GDG only', '1234')
  await toDosa(pid)
  await approve(pid, 'dosa', 'CONFIRMED')
  assert.equal((await budget('dosa', gdg)).utilised, g0.utilised + 1234)
  assert.deepEqual(await budget('dosa', ccs), c0)
})

test('approved event with no budget: nothing is invented, and it is reported', async () => {
  const g0 = await budget('gs', gdg)
  const pid = await submitted(gdg, 'No budget event')
  await toDosa(pid)
  assert.equal((await approve(pid, 'dosa', 'CONFIRMED')).status, 201)
  const g1 = await budget('gs', gdg)
  assert.equal(g1.utilised, g0.utilised)
  assert.equal(g1.approvedWithoutBudget, g0.approvedWithoutBudget + 1)
  assert.ok(g1.warnings.some((w) => w.code === 'APPROVED_WITHOUT_BUDGET'))
})

test('over-budget approval is flagged; remaining never goes negative; approval history is preserved', async () => {
  const soc = (await api.get('/societies').set(as('dosa'))).body.find((s) => s.name !== 'GDG' && s.name !== 'CCS')
  // a society the GS does not belong to cannot be used, so give the demo GS a fresh society
  const created = (await pool.query(`INSERT INTO societies (name, abbreviation, faculty_president_id) SELECT 'Overspend Soc','OVR', id FROM users WHERE email='faculty@thapar.edu' RETURNING id`)).rows[0]
  await pool.query(`INSERT INTO memberships (society_id, user_id, role) SELECT $1, id, 'GENERAL_SECRETARY' FROM users WHERE email='soc@thapar.edu'`, [created.id])
  void soc
  const over = { id: created.id }
  const fresh = await budget('gs', over) // lazily created at the default
  assert.equal(fresh.sanctioned, 50000)
  assert.equal(fresh.utilised, 0)
  const pid = await submitted(over, 'Huge event', '60000')
  await toDosa(pid)
  const r = await approve(pid, 'dosa', 'CONFIRMED')
  assert.equal(r.status, 201, 'workflow itself is unchanged')
  assert.ok(r.body.budgetWarning)
  const b = await budget('gs', over)
  assert.equal(b.utilised, 60000)
  assert.equal(b.remaining, 0)
  assert.equal(b.overBudgetBy, 10000)
  assert.ok(b.warnings.some((w) => w.code === 'OVER_BUDGET'))
  const steps = (await api.get(`/permissions/${pid}`).set(as('gs'))).body.approvalSteps
  assert.deepEqual(steps.map((s) => s.toStatus), ['SUBMITTED', 'FACULTY_APPROVED', 'BUDGET_APPROVED', 'CONFIRMED'])
})

test('budget access follows society visibility', async () => {
  // member of the society, FP, ADOSA, DOSA, admin can read; someone outside cannot
  for (const who of ['member', 'fp', 'adosa', 'dosa', 'admin']) assert.equal((await api.get(`/societies/${gdg.id}/budget`).set(as(who))).status, 200, who)
  const created = (await pool.query(`INSERT INTO societies (name, abbreviation) VALUES ('Private Soc','PRV') RETURNING id`)).rows[0]
  assert.equal((await api.get(`/societies/${created.id}/budget`).set(as('gs'))).status, 404)
  assert.equal((await api.get(`/societies/${created.id}/budget`).set(as('fp'))).status, 404)
  assert.equal((await api.get(`/societies/${created.id}/budget`).set(as('dosa'))).status, 200)
  assert.equal((await api.get(`/societies/${gdg.id}/budget`)).status, 401)
})

test('profile pop-up: real name / roll number / hostel / email, access restricted', async () => {
  await pool.query(`UPDATE users SET roll_number='102203001', hostel='Agira' WHERE email='soc@thapar.edu'`)
  const detail = (await api.get(`/societies/${gdg.id}`).set(as('gs'))).body
  const gsEntry = detail.leadership.find((l) => l.role === 'General Secretary' && l.name === 'Yuvaan Mutreja')
  assert.ok(gsEntry.userId, 'team entries carry a userId')
  assert.ok(detail.leadership.find((l) => l.role === 'Faculty President').userId)
  assert.ok(detail.regularMembers.every((m) => m.userId))

  for (const who of ['gs', 'fp', 'adosa', 'dosa', 'admin']) {
    const r = await api.get(`/societies/${gdg.id}/people/${gsEntry.userId}`).set(as(who))
    assert.equal(r.status, 200, who)
    assert.deepEqual(r.body, { userId: gsEntry.userId, name: 'Yuvaan Mutreja', rollNumber: '102203001', hostel: 'Agira', email: 'soc@thapar.edu' })
  }
  // a plain member cannot open profiles; unknown / outside-society people are not found
  assert.equal((await api.get(`/societies/${gdg.id}/people/${gsEntry.userId}`).set(as('member'))).status, 403)
  const outsider = (await pool.query(`SELECT id FROM users WHERE email='admin@thapar.edu'`)).rows[0].id
  assert.equal((await api.get(`/societies/${gdg.id}/people/${outsider}`).set(as('gs'))).status, 404)
  assert.equal((await api.get(`/societies/${gdg.id}/people/not-a-uuid`).set(as('gs'))).status, 400)
  // Faculty President profile (linked account) is available too
  const fpId = detail.leadership.find((l) => l.role === 'Faculty President').userId
  assert.equal((await api.get(`/societies/${gdg.id}/people/${fpId}`).set(as('gs'))).body.email, 'faculty@thapar.edu')
})

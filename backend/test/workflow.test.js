// Integration tests: run against a real Postgres (DATABASE_URL), wiping the schema first.
process.env.DATABASE_URL ||= 'postgres://postgres:postgres@localhost:5432/society_portal_test'
process.env.SEED_DEMO = 'true'
process.env.NODE_ENV = 'test'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
const { pool, migrate } = await import('../src/db.js')
const { seed } = await import('../src/seed.js')
const { createApp } = await import('../src/app.js')

let api
const tok = {}
const login = async (email) => {
  const r = await api.post('/auth/login').send({ email, password: 'User@123' })
  assert.equal(r.status, 200, `login ${email}`)
  return r.body.token
}
const as = (who) => ({ Authorization: `Bearer ${tok[who]}` })
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)

before(async () => {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  await migrate()
  await seed()
  api = request(createApp())
  tok.gs = await login('soc@thapar.edu')
  tok.member = await login('member@thapar.edu')
  tok.fp = await login('faculty@thapar.edu')
  tok.adosa = await login('adosa@thapar.edu')
  tok.dosa = await login('dosa@thapar.edu')
  tok.admin = await login('admin@thapar.edu')
})
after(() => pool.end())

const approve = (id, who, toStatus, comment) =>
  api.post(`/permissions/${id}/approval`).set(as(who)).send({ toStatus, comment })

test('auth: bad password, missing token, /me', async () => {
  assert.equal((await api.post('/auth/login').send({ email: 'soc@thapar.edu', password: 'nope' })).status, 401)
  assert.equal((await api.get('/permissions')).status, 401)
  const me = await api.get('/auth/me').set(as('gs'))
  assert.equal(me.body.user.isGeneralSecretary, true)
  assert.equal((await api.get('/auth/me').set(as('member'))).body.user.isGeneralSecretary, false)
})

test('full happy path: GS → Faculty President → ADOSA → DOSA, event mirrors status', async () => {
  const gdg = (await api.get('/societies').set(as('gs'))).body.find((s) => s.name === 'GDG')
  const ev = await api.post('/events').set(as('gs')).send({ societyId: gdg.id, name: 'Happy Path Fest', dateFrom: day(40), dateTo: day(41), tentativeBudget: '5000' })
  assert.equal(ev.status, 201)
  assert.equal(ev.body.status, 'DRAFT')
  const pid = ev.body.permissionId

  // members cannot create or submit
  assert.equal((await api.post('/events').set(as('member')).send({ name: 'x', dateFrom: day(1), dateTo: day(1) })).status, 403)
  assert.equal((await api.post(`/events/${ev.body.id}/submit`).set(as('member'))).status, 404) // drafts are invisible to members

  assert.equal((await api.post(`/events/${ev.body.id}/submit`).set(as('gs'))).body.status, 'SUBMITTED')

  // wrong people / wrong order are blocked
  assert.equal((await approve(pid, 'adosa', 'BUDGET_APPROVED')).status, 403) // ADOSA cannot skip faculty president
  assert.equal((await approve(pid, 'dosa', 'CONFIRMED')).status, 403)
  assert.equal((await approve(pid, 'gs', 'FACULTY_APPROVED')).status, 403)
  assert.equal((await approve(pid, 'fp', 'CONFIRMED')).status, 409) // cannot jump levels

  assert.equal((await approve(pid, 'fp', 'FACULTY_APPROVED')).status, 201)
  assert.equal((await approve(pid, 'fp', 'FACULTY_APPROVED')).status, 403) // already moved on
  assert.equal((await approve(pid, 'adosa', 'BUDGET_APPROVED')).status, 201)
  assert.equal((await approve(pid, 'dosa', 'CONFIRMED')).status, 201)

  const done = await api.get(`/events/${ev.body.id}`).set(as('gs'))
  assert.equal(done.body.status, 'CONFIRMED')
  assert.equal(done.body.approvalStatus, 'Approved')
  assert.deepEqual(done.body.timeline.map((t) => t.status), ['completed', 'completed', 'completed', 'completed'])
  // finished permissions are frozen
  assert.equal((await api.patch(`/permissions/${pid}`).set(as('gs')).send({ venue: 'x' })).status, 409)
})

test('flag requires a reason, GS fixes and resubmits, goes back to level 1', async () => {
  const gdg = (await api.get('/societies').set(as('gs'))).body.find((s) => s.name === 'GDG')
  const ev = (await api.post('/events').set(as('gs')).send({ societyId: gdg.id, name: 'Flag Fest', dateFrom: day(50), dateTo: day(50) })).body
  await api.post(`/events/${ev.id}/submit`).set(as('gs'))
  await approve(ev.permissionId, 'fp', 'FACULTY_APPROVED')

  const noReason = await approve(ev.permissionId, 'adosa', 'REVISION_REQUIRED')
  assert.equal(noReason.status, 400)
  assert.equal(noReason.body.code, 'COMMENT_REQUIRED')
  assert.equal((await approve(ev.permissionId, 'adosa', 'REVISION_REQUIRED', '   ')).status, 400)
  assert.equal((await approve(ev.permissionId, 'adosa', 'REVISION_REQUIRED', 'Budget breakup missing')).status, 201)

  // GS sees what is wrong
  const flagged = (await api.get(`/events/${ev.id}`).set(as('gs'))).body
  assert.equal(flagged.status, 'REVISION_REQUIRED')
  assert.equal(flagged.approvalStatus, 'Flagged')
  assert.equal(flagged.feedback, 'Budget breakup missing')
  assert.equal(flagged.timeline.find((t) => t.status === 'flagged').label, 'Flagged by ADOSA')

  // faculty cannot touch it while it's with the society; GS can edit then resubmit
  assert.equal((await approve(ev.permissionId, 'adosa', 'BUDGET_APPROVED')).status, 409)
  assert.equal((await api.patch(`/events/${ev.id}`).set(as('gs')).send({ tentativeBudget: 12000, description: 'with budget' })).status, 200)
  const re = await api.post(`/events/${ev.id}/submit`).set(as('gs'))
  assert.equal(re.body.status, 'SUBMITTED')
  assert.equal(re.body.timeline[1].status, 'current') // fresh cycle: Faculty President pending again
  assert.equal(re.body.timeline[2].status, 'pending')
})

test('reject is final → society creates a NEW permission', async () => {
  const gdg = (await api.get('/societies').set(as('gs'))).body.find((s) => s.name === 'GDG')
  const p = (await api.post('/permissions').set(as('gs')).send({ societyId: gdg.id, type: 'DESK', title: 'PR desk', venue: 'Library lobby', dateFrom: day(3), dateTo: day(4), timeFrom: '09:00', timeTo: '17:00' })).body
  assert.equal(p.status, 'DRAFT')
  await api.post(`/permissions/${p.id}/submit`).set(as('gs'))
  assert.equal((await approve(p.id, 'fp', 'REJECTED')).status, 400) // reason required
  assert.equal((await approve(p.id, 'fp', 'REJECTED', 'Desk space not available')).status, 201)

  assert.equal((await api.post(`/permissions/${p.id}/submit`).set(as('gs'))).status, 409) // cannot reopen
  assert.equal((await api.patch(`/permissions/${p.id}`).set(as('gs')).send({ venue: 'x' })).status, 409)
  assert.equal((await api.post(`/permissions/${p.id}/recreate`).set(as('member'))).status, 403)
  const fresh = await api.post(`/permissions/${p.id}/recreate`).set(as('gs'))
  assert.equal(fresh.status, 201)
  assert.equal(fresh.body.status, 'DRAFT')
  assert.equal(fresh.body.replacesPermissionId, p.id)
  assert.notEqual(fresh.body.id, p.id)
  assert.equal((await api.post(`/permissions/${p.id}/recreate`).set(as('gs'))).status, 409) // only once
})

test('room booking conflicts return 409; rejection frees the room', async () => {
  const gdg = (await api.get('/societies').set(as('gs'))).body.find((s) => s.name === 'GDG')
  const ccs = (await api.get('/societies').set(as('gs'))).body.find((s) => s.name === 'CCS')
  const rooms = (await api.get('/rooms').set(as('gs'))).body
  const room = rooms.find((r) => r.name === 'TAN Hall 2')
  const mk = (society, from, to, tf, tt) => api.post('/permissions').set(as('gs')).send({ societyId: society.id, type: 'ROOM_BOOKING', roomId: room.id, dateFrom: from, dateTo: to, timeFrom: tf, timeTo: tt })

  const a = await mk(gdg, day(60), day(61), '10:00', '14:00')
  assert.equal(a.status, 201)
  assert.equal(a.body.roomBooking.room.name, 'TAN Hall 2')
  assert.equal((await api.post(`/permissions/${a.body.id}/submit`).set(as('gs'))).status, 200)

  assert.equal((await mk(ccs, day(61), day(62), '12:00', '16:00')).status, 409) // overlaps
  assert.equal((await mk(ccs, day(61), day(62), '14:00', '16:00')).status, 201) // touching, not overlapping
  assert.equal((await mk(ccs, day(70), day(71), '10:00', '14:00')).status, 201) // other dates

  const b = await mk(ccs, day(60), day(60), '11:00', '12:00')
  assert.equal(b.status, 409)
  await approve(a.body.id, 'fp', 'REJECTED', 'No')
  assert.equal((await mk(ccs, day(60), day(60), '11:00', '12:00')).status, 201) // freed
  const bk = (await api.get(`/room-bookings?roomId=${room.id}`).set(as('gs'))).body
  assert.ok(bk.data.length >= 1)
})

test('visibility: members only see approved; faculty never see drafts; levels see their queue', async () => {
  const gdg = (await api.get('/societies').set(as('gs'))).body.find((s) => s.name === 'GDG')
  const d = (await api.post('/permissions').set(as('gs')).send({ societyId: gdg.id, type: 'GENERAL', title: 'secret draft', dateFrom: day(5), dateTo: day(5) })).body

  assert.equal((await api.get(`/permissions/${d.id}`).set(as('member'))).status, 404)
  assert.equal((await api.get(`/permissions/${d.id}`).set(as('fp'))).status, 404)
  assert.equal((await api.get(`/permissions/${d.id}`).set(as('adosa'))).status, 404)
  assert.equal((await api.get(`/permissions/${d.id}`).set(as('gs'))).status, 200)

  const memberList = (await api.get('/permissions').set(as('member'))).body.data
  assert.ok(memberList.length > 0 && memberList.every((p) => p.status === 'CONFIRMED'))

  const q = (await api.get('/permissions?queue=true').set(as('fp'))).body.data
  assert.ok(q.length > 0 && q.every((p) => p.status === 'SUBMITTED'))
  const qa = (await api.get('/permissions?queue=true').set(as('adosa'))).body.data
  assert.ok(qa.every((p) => p.status === 'FACULTY_APPROVED'))
  assert.deepEqual((await api.get('/permissions?queue=true').set(as('member'))).body.data, [])
})

test('every permission type works; unknown ones rejected; society overview', async () => {
  const gdg = (await api.get('/societies').set(as('gs'))).body.find((s) => s.name === 'GDG')
  const meta = (await api.get('/permissions/meta').set(as('gs'))).body
  for (const t of meta.types.map((x) => x.value).filter((v) => v !== 'ROOM_BOOKING' && v !== 'EVENT')) {
    const r = await api.post('/permissions').set(as('gs')).send({ societyId: gdg.id, type: t, dateFrom: day(2), dateTo: day(3) })
    assert.equal(r.status, 201, t)
  }
  assert.equal((await api.post('/permissions').set(as('gs')).send({ societyId: gdg.id, type: 'NOPE', dateFrom: day(2), dateTo: day(3) })).status, 400)
  assert.equal((await api.post('/permissions').set(as('gs')).send({ societyId: gdg.id, type: 'DESK', dateFrom: day(3), dateTo: day(2) })).status, 400)

  const ov = (await api.get(`/societies/${gdg.id}`).set(as('member'))).body
  assert.equal(ov.me.membershipRole, 'MEMBER')
  assert.equal(ov.me.nightIntime, 'Yes') // seeded confirmed night-intime extension names this member
  assert.ok(ov.leadership.some((l) => l.role === 'Faculty President'))
  assert.equal(ov.activeRoomBooking, 'C Block - Conference Hall')
})

test('objections, files, admin guards', async () => {
  const q = (await api.get('/permissions?queue=true').set(as('fp'))).body.data[0]
  const o = await api.post(`/permissions/${q.id}/objections`).set(as('fp')).send({ comment: 'Venue unclear' })
  assert.equal(o.status, 201)
  assert.equal((await api.post(`/objections/${o.body.id}/cede`).set(as('member'))).status, 403)
  assert.ok((await api.post(`/objections/${o.body.id}/cede`).set(as('gs'))).body.cededAt)

  const f = await api.post('/files').set(as('gs')).attach('file', Buffer.from('%PDF-1.4 test'), { filename: 'doc.pdf', contentType: 'application/pdf' })
  assert.equal(f.status, 201)
  assert.equal((await api.post('/files').set(as('gs')).attach('file', Buffer.from('x'), { filename: 'a.exe', contentType: 'application/x-msdownload' })).status, 400)
  assert.equal((await api.get(f.body.url).set(as('gs'))).status, 200)
  assert.equal((await api.get(f.body.url).set(as('member'))).status, 404) // unattached file: private to uploader
  assert.equal((await api.get(`${f.body.url}?token=${tok.gs}`)).status, 200) // query-token for new-tab downloads

  assert.equal((await api.get('/admin/users').set(as('gs'))).status, 403)
  assert.equal((await api.get('/admin/users').set(as('admin'))).status, 200)
})

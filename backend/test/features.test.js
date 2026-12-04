// Integration tests for the portal feature updates (provisioning, activation, profile,
// notifications, official societies, official permission document). Needs a scratch Postgres.
process.env.DATABASE_URL ||= 'postgres://postgres:postgres@localhost:5432/society_portal_test'
process.env.SEED_DEMO = 'true'
process.env.NODE_ENV = 'test'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
const { pool, migrate } = await import('../src/db.js')
const { seed } = await import('../src/seed.js')
const { createApp } = await import('../src/app.js')
const { buildFacts, MISSING } = await import('../src/officialDocument.js')
const { OFFICIAL_SOCIETIES } = await import('../src/data/officialSocieties.js')

let api
const tok = {}
const login = async (email, password = 'User@123') => {
  const r = await api.post('/auth/login').send({ email, password })
  assert.equal(r.status, 200, `login ${email}: ${JSON.stringify(r.body)}`)
  return r.body.token
}
const as = (who) => ({ Authorization: `Bearer ${tok[who]}` })
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
const tokenFrom = (url) => new URL(url).searchParams.get('token')
let gdg, official

before(async () => {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  await migrate()
  await seed()
  await migrate() // migrations must be re-runnable
  await seed() // and the society sync idempotent
  api = request(createApp())
  for (const [k, e] of Object.entries({ gs: 'soc', member: 'member', fp: 'faculty', adosa: 'adosa', dosa: 'dosa', admin: 'admin' })) tok[k] = await login(`${e}@thapar.edu`)
  const socs = (await api.get('/societies').set(as('dosa'))).body
  gdg = socs.find((s) => s.name === 'GDG')
  official = socs.find((s) => s.name === 'Thapar Movie Club (TMC)')
})
after(() => pool.end())

test('official societies: every listed society exists once, GDG/CCS kept, ADOSA and DOSA see all', async () => {
  for (const who of ['adosa', 'dosa']) {
    const names = (await api.get('/societies').set(as(who))).body.map((s) => s.name)
    assert.ok(names.includes('GDG') && names.includes('CCS'))
    for (const o of OFFICIAL_SOCIETIES.filter((x) => x.abbreviation !== 'CCS')) assert.ok(names.includes(o.name), o.name)
    assert.equal(names.length, OFFICIAL_SOCIETIES.length + 1) // + GDG; CCS matched the official entry
    assert.equal(new Set(names).size, names.length)
  }
  // official faculty president names are shown when no account is linked
  const d = (await api.get(`/societies/${official.id}`).set(as('adosa'))).body
  assert.deepEqual(d.leadership, [{ role: 'Faculty President', name: 'Dr. Rahul Upadhyay' }])
  assert.equal(d.memberCount, 0)
  // the FP only sees their own societies; a student only theirs
  assert.equal((await api.get('/societies').set(as('fp'))).body.length, 2)
  assert.equal((await api.get(`/societies/${official.id}`).set(as('member'))).status, 404)
})

test('GS add member: @thapar.edu only, provisioned account must activate, own society only', async () => {
  const bad = await api.post(`/societies/${gdg.id}/members`).set(as('gs')).send({ name: 'Out Sider', email: 'x@gmail.com', role: 'MEMBER' })
  assert.equal(bad.status, 400)
  assert.match(bad.body.message, /thapar\.edu/)

  const add = await api.post(`/societies/${gdg.id}/members`).set(as('gs')).send({ name: 'New Person', email: 'New.Person@Thapar.edu', role: 'CORE' })
  assert.equal(add.status, 201, JSON.stringify(add.body))
  assert.equal(add.body.provisioned, true)
  const token = tokenFrom(add.body.activationUrl)

  // cannot sign in before activation, even with a guessed password
  assert.equal((await api.post('/auth/login').send({ email: 'new.person@thapar.edu', password: 'whatever1' })).status, 403)

  const info = await api.get(`/auth/activation/${token}`)
  assert.equal(info.status, 200)
  assert.equal(info.body.name, 'New Person')
  assert.equal(info.body.society, 'GDG')

  assert.equal((await api.post('/auth/activate').send({ token, password: 'short' })).status, 400)
  const act = await api.post('/auth/activate').send({ token, password: 'Welcome@123' })
  assert.equal(act.status, 200)
  assert.equal(act.body.user.name, 'New Person')
  assert.equal((await api.post('/auth/activate').send({ token, password: 'Welcome@123' })).status, 409)
  tok.newbie = await login('new.person@thapar.edu', 'Welcome@123')
  const me = (await api.get('/auth/me').set(as('newbie'))).body.user
  assert.equal(me.memberships[0].role, 'CORE')

  // the GS cannot touch another society, members cannot add anyone
  assert.equal((await api.post(`/societies/${official.id}/members`).set(as('gs')).send({ name: 'A B', email: 'ab@thapar.edu' })).status, 403)
  assert.equal((await api.post(`/societies/${gdg.id}/members`).set(as('member')).send({ name: 'A B', email: 'ab@thapar.edu' })).status, 403)
  // GSs cannot appoint other GSs through Add Members
  assert.equal((await api.post(`/societies/${gdg.id}/members`).set(as('gs')).send({ name: 'A B', email: 'ab@thapar.edu', role: 'GENERAL_SECRETARY' })).status, 400)
  // faculty/admin emails cannot be added as members
  assert.equal((await api.post(`/societies/${gdg.id}/members`).set(as('gs')).send({ name: 'Admin', email: 'admin@thapar.edu' })).status, 403)
  // re-adding a pending person issues a new link and revokes the old one
  const again1 = await api.post(`/societies/${gdg.id}/members`).set(as('gs')).send({ name: 'Pending One', email: 'pending.one@thapar.edu' })
  const again2 = await api.post(`/societies/${gdg.id}/members`).set(as('gs')).send({ name: 'Pending One', email: 'pending.one@thapar.edu' })
  assert.equal((await api.get(`/auth/activation/${tokenFrom(again1.body.activationUrl)}`)).status, 400)
  assert.equal((await api.get(`/auth/activation/${tokenFrom(again2.body.activationUrl)}`)).status, 200)
})

test('Faculty President adds a General Secretary to their own society only', async () => {
  const add = await api.post(`/societies/${gdg.id}/general-secretaries`).set(as('fp')).send({ name: 'Second Gs', email: 'second.gs@thapar.edu' })
  assert.equal(add.status, 201, JSON.stringify(add.body))
  tok.gs2 = (await api.post('/auth/activate').send({ token: tokenFrom(add.body.activationUrl), password: 'Second@123' })).body.token
  const d = (await api.get(`/societies/${gdg.id}`).set(as('gs2'))).body
  assert.equal(d.me.membershipRole, 'GENERAL_SECRETARY')

  assert.equal((await api.post(`/societies/${official.id}/general-secretaries`).set(as('fp')).send({ name: 'X Y', email: 'xy@thapar.edu' })).status, 403)
  assert.equal((await api.post(`/societies/${gdg.id}/general-secretaries`).set(as('gs')).send({ name: 'X Y', email: 'xy@thapar.edu' })).status, 403)
  assert.equal((await api.post(`/societies/${gdg.id}/general-secretaries`).set(as('adosa')).send({ name: 'X Y', email: 'xy@thapar.edu' })).status, 403)
  assert.equal((await api.post(`/societies/${gdg.id}/general-secretaries`).set(as('fp')).send({ name: 'X Y', email: 'xy@yahoo.com' })).status, 400)
  assert.equal((await api.post(`/societies/${gdg.id}/general-secretaries`).set(as('fp')).send({ name: 'Dosa', email: 'dosa@thapar.edu' })).status, 403)
})

test('profile: name/gender/hostel saved and validated, photo upload served publicly', async () => {
  assert.equal((await api.patch('/auth/profile').set(as('member')).send({ gender: 'female', hostel: 'Agira' })).status, 400)
  const ok = await api.patch('/auth/profile').set(as('member')).send({ name: 'Member Renamed', gender: 'male', hostel: 'Agira' })
  assert.equal(ok.status, 200)
  const me = (await api.get('/auth/me').set(as('member'))).body.user
  assert.deepEqual([me.name, me.gender, me.hostel], ['Member Renamed', 'male', 'Agira'])
  // switching gender drops a hostel that no longer fits
  await api.patch('/auth/profile').set(as('member')).send({ gender: 'female' })
  assert.equal((await api.get('/auth/me').set(as('member'))).body.user.hostel, null)
  await api.patch('/auth/profile').set(as('member')).send({ gender: 'male', hostel: 'Vyom' })

  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  assert.equal((await api.post('/profile/avatar').set(as('member')).attach('avatar', Buffer.from('hi'), { filename: 'a.txt', contentType: 'text/plain' })).status, 400)
  const up = await api.post('/profile/avatar').set(as('member')).attach('avatar', png, { filename: 'a.png', contentType: 'image/png' })
  assert.equal(up.status, 201)
  assert.match(up.body.avatar, /^\/public\/avatars\//)
  const img = await api.get(up.body.avatar)
  assert.equal(img.status, 200)
  assert.equal(img.headers['content-type'], 'image/png')
})

test('notifications follow the workflow, are per-user, and can be marked read', async () => {
  const members = (await api.get(`/societies/${gdg.id}`).set(as('gs'))).body.members
  assert.equal(members.find((m) => m.name === 'Member Renamed').hostel, 'Vyom')
  const memberId = members.find((m) => m.name === 'Member Renamed').userId
  const p = (await api.post('/permissions').set(as('gs')).send({
    societyId: gdg.id, type: 'LATE', title: 'Night prep', dateFrom: day(3), dateTo: day(3),
    details: { extendedIntime: '23:00', maleMemberIds: [memberId], femaleMemberIds: [], purpose: 'Event Preparation' },
  })).body
  assert.deepEqual(p.details.memberSnapshot.map((m) => m.hostel), ['Vyom'])

  const before = (await api.get('/notifications').set(as('fp'))).body.unreadCount
  await api.post(`/permissions/${p.id}/submit`).set(as('gs'))
  const fpN = (await api.get('/notifications').set(as('fp'))).body
  assert.equal(fpN.unreadCount, before + 1)
  assert.equal(fpN.data[0].permissionId, p.id)
  assert.equal(fpN.data[0].type, 'PERMISSION_SUBMITTED')

  await api.post(`/permissions/${p.id}/approval`).set(as('fp')).send({ toStatus: 'FACULTY_APPROVED' })
  const adosaN = (await api.get('/notifications').set(as('adosa'))).body.data[0]
  assert.equal(adosaN.type, 'PERMISSION_FORWARDED')
  // DOSA has not been reached yet
  assert.ok(!(await api.get('/notifications').set(as('dosa'))).body.data.some((n) => n.permissionId === p.id))
  await api.post(`/permissions/${p.id}/approval`).set(as('adosa')).send({ toStatus: 'REVISION_REQUIRED', comment: 'Add the hostel wardens list' })
  const gsN = (await api.get('/notifications').set(as('gs'))).body.data[0]
  assert.equal(gsN.type, 'PERMISSION_CORRECTION_REQUESTED')
  assert.match(gsN.body, /wardens/)
  // a member of the society hears nothing about permission workflow
  assert.ok(!(await api.get('/notifications').set(as('member'))).body.data.some((n) => n.permissionId === p.id))

  // mark one, then all; other people's notifications are not reachable
  assert.equal((await api.patch(`/notifications/${gsN.id}/read`).set(as('fp'))).status, 404)
  assert.equal((await api.patch(`/notifications/${gsN.id}/read`).set(as('gs'))).status, 200)
  assert.ok((await api.get('/notifications').set(as('gs'))).body.data.find((n) => n.id === gsN.id).readAt)
  await api.patch('/notifications/read-all').set(as('gs'))
  assert.equal((await api.get('/notifications').set(as('gs'))).body.unreadCount, 0)
})

test('official document: generated only after DOSA approval, only for GS/FP/ADOSA/DOSA', async () => {
  const p = (await api.post('/permissions').set(as('gs')).send({ societyId: gdg.id, type: 'GENERAL', title: 'Guest lecture', dateFrom: day(9), dateTo: day(9), details: { purpose: 'Talk on Android security' } })).body
  await api.post(`/permissions/${p.id}/submit`).set(as('gs'))
  await api.post(`/permissions/${p.id}/approval`).set(as('fp')).send({ toStatus: 'FACULTY_APPROVED' })
  await api.post(`/permissions/${p.id}/approval`).set(as('adosa')).send({ toStatus: 'BUDGET_APPROVED' })
  // before final approval nobody gets a document
  assert.equal((await api.get(`/permissions/${p.id}/official-document`).set(as('dosa'))).status, 404)
  const fin = await api.post(`/permissions/${p.id}/approval`).set(as('dosa')).send({ toStatus: 'CONFIRMED' })
  assert.equal(fin.status, 201)
  assert.equal(fin.body.permission.officialDocument.available, true)

  for (const who of ['gs', 'gs2', 'fp', 'adosa', 'dosa']) {
    const r = await api.get(`/permissions/${p.id}/official-document`).set(as(who)).buffer(true).parse((res, cb) => { const c = []; res.on('data', (d) => c.push(d)); res.on('end', () => cb(null, Buffer.concat(c))) })
    assert.equal(r.status, 200, who)
    assert.equal(r.headers['content-type'], 'application/pdf')
    assert.equal(r.body.subarray(0, 4).toString(), '%PDF')
  }
  for (const who of ['member', 'admin', 'newbie']) assert.equal((await api.get(`/permissions/${p.id}/official-document`).set(as(who))).status, 404, who)
  // the stored file is not reachable through the generic files endpoint, even for admin
  const fileId = (await pool.query('SELECT official_document_file_id f FROM permissions WHERE id=$1', [p.id])).rows[0].f
  assert.equal((await api.get(`/files/${fileId}`).set(as('admin'))).status, 404)
  assert.equal((await api.get(`/files/${fileId}`).set(as('dosa'))).status, 404)

  // facts come from the record; absent facts are marked, not invented
  const f = await buildFacts(p.id)
  assert.deepEqual(f.approvals.map((a) => a.name), ['Dr. Anil', 'Dr. Sumit', 'Dr. Meenakshi'])
  assert.equal(f.society, 'GDG')
  assert.equal(f.venue, null)
  assert.ok(f.details.some((d) => d.value === 'Talk on Android security'))
  const { detailRows } = await import('../src/officialDocument.js')
  assert.equal(detailRows(f).find(([l]) => l === 'Venue')[1], MISSING)

  // detail view only advertises the document to people allowed to open it
  assert.equal((await api.get(`/permissions/${p.id}`).set(as('member'))).body.officialDocument, null)
  assert.equal((await api.get(`/permissions/${p.id}`).set(as('fp'))).body.officialDocument.available, true)

  // GS and FP were told the document is ready
  assert.ok((await api.get('/notifications').set(as('gs'))).body.data.some((n) => n.type === 'OFFICIAL_DOCUMENT_READY' && n.permissionId === p.id))
  // only ADOSA/DOSA may regenerate
  assert.equal((await api.post(`/permissions/${p.id}/official-document/regenerate`).set(as('gs'))).status, 403)
  assert.equal((await api.post(`/permissions/${p.id}/official-document/regenerate`).set(as('dosa'))).status, 200)
})

test('permission list sorts by request date both ways and filters by event', async () => {
  const asc = (await api.get('/permissions').query({ sort: 'requested_asc', limit: 100 }).set(as('dosa'))).body.data
  const desc = (await api.get('/permissions').query({ sort: 'requested_desc', limit: 100 }).set(as('dosa'))).body.data
  const key = (x) => x.submittedAt || x.createdAt
  assert.ok(asc.length > 1)
  for (let i = 1; i < asc.length; i++) assert.ok(key(asc[i - 1]) <= key(asc[i]))
  for (let i = 1; i < desc.length; i++) assert.ok(key(desc[i - 1]) >= key(desc[i]))
  const withEvent = asc.find((x) => x.eventId)
  const byEvent = (await api.get('/permissions').query({ eventId: withEvent.eventId, societyId: withEvent.society.id }).set(as('dosa'))).body.data
  assert.ok(byEvent.length > 0 && byEvent.every((x) => x.eventId === withEvent.eventId))
})

test('society logos: stored from the official list, returned by the API, GDG (no official entry) has none', async () => {
  for (const who of ['adosa', 'dosa', 'gs']) {
    const list = (await api.get('/societies').set(as(who))).body
    for (const s of list) assert.ok('logoUrl' in s, `${who}: logoUrl missing on ${s.name}`)
  }
  const list = (await api.get('/societies').set(as('dosa'))).body
  for (const o of OFFICIAL_SOCIETIES) {
    const s = list.find((x) => x.name === o.name || (o.abbreviation && x.abbreviation === o.abbreviation))
    assert.ok(s, o.name)
    assert.ok(o.logoUrl, `${o.name} has no logo in the official data`)
    assert.equal(s.logoUrl, o.logoUrl, o.name)
    assert.match(s.logoUrl, /^https:\/\//)
  }
  assert.equal(list.find((s) => s.name === 'GDG').logoUrl, null)
  // the society detail response carries it too
  assert.equal((await api.get(`/societies/${official.id}`).set(as('adosa'))).body.logoUrl, OFFICIAL_SOCIETIES.find((o) => o.name === official.name).logoUrl)
  // a logo that is already stored is never overwritten by the boot-time sync
  await pool.query(`UPDATE societies SET logo_url='https://example.test/custom.png' WHERE id=$1`, [official.id])
  await seed()
  assert.equal((await api.get(`/societies/${official.id}`).set(as('adosa'))).body.logoUrl, 'https://example.test/custom.png')
})

test('roll number: students can save and clear it; faculty / admin accounts never get one', async () => {
  // students: society member and General Secretary
  for (const who of ['member', 'gs']) {
    const before = (await api.get('/auth/me').set(as(who))).body.user
    assert.equal(before.rollNumber, null)
    const roll = who === 'member' ? '102203001' : '102203002'
    const saved = await api.patch('/auth/profile').set(as(who)).send({ rollNumber: ` ${roll} ` })
    assert.equal(saved.status, 200)
    assert.equal(saved.body.user.rollNumber, roll)
    const me = (await api.get('/auth/me').set(as(who))).body.user
    assert.equal(me.rollNumber, roll)
    // saving other profile fields leaves it untouched
    await api.patch('/auth/profile').set(as(who)).send({ name: me.name })
    assert.equal((await api.get('/auth/me').set(as(who))).body.user.rollNumber, roll)
  }
  // invalid characters rejected, and one roll number cannot be linked to two accounts
  assert.equal((await api.patch('/auth/profile').set(as('member')).send({ rollNumber: 'abc def!' })).status, 400)
  assert.equal((await api.patch('/auth/profile').set(as('gs')).send({ rollNumber: '102203001' })).status, 409)
  // clearing
  const cleared = await api.patch('/auth/profile').set(as('member')).send({ rollNumber: '' })
  assert.equal(cleared.status, 200)
  assert.equal(cleared.body.user.rollNumber, null)

  // faculty president, ADOSA, DOSA, admin: ignored on write, never returned
  for (const who of ['fp', 'adosa', 'dosa', 'admin']) {
    const r = await api.patch('/auth/profile').set(as(who)).send({ rollNumber: '999999999' })
    assert.equal(r.status, 200, who)
    assert.equal(r.body.user.rollNumber, null, who)
    assert.equal((await api.get('/auth/me').set(as(who))).body.user.rollNumber, null, who)
    const row = (await pool.query(`SELECT roll_number FROM users WHERE email=$1`, [`${{ fp: 'faculty', adosa: 'adosa', dosa: 'dosa', admin: 'admin' }[who]}@thapar.edu`])).rows[0]
    assert.equal(row.roll_number, null, `${who} row`)
  }
  // login payload follows the same rule
  const login = await api.post('/auth/login').send({ email: 'soc@thapar.edu', password: 'User@123' })
  assert.equal(login.body.user.rollNumber, '102203002')
})

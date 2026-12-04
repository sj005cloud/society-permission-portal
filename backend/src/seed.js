import bcrypt from 'bcryptjs'
import { config } from './config.js'
import { pool, query } from './db.js'
import { OFFICIAL_SOCIETIES } from './data/officialSocieties.js'
import { initialiseBudgets } from './budget.js'

const ROOMS = [
  ['B Block', 'B-101', 60, 'Classroom'], ['B Block', 'B-Seminar Hall', 120, 'Seminar Hall'],
  ['C Block', 'Conference Hall', 80, 'Conference Hall'], ['C Block', 'C-Hall', 200, 'Auditorium'],
  ['TAN', 'TAN Auditorium', 300, 'Auditorium'], ['TAN', 'TAN Hall 2', 80, 'Hall'],
  ['F Block', 'F-201', 50, 'Classroom'], ['F Block', 'F-Lab 1', 40, 'Lab'],
  ['E Block', 'Seminar Hall', 150, 'Seminar Hall'], ['E Block', 'E-LT 1', 120, 'Lecture Theatre'],
  ['Learning Centre', 'LT-Hall', 250, 'Lecture Theatre'], ['Learning Centre', 'LC Discussion Room', 20, 'Discussion Room'],
  ['COS', 'COS Studio', 40, 'Studio'], ['COS', 'COS Hall', 100, 'Hall'],
]

async function seedBase() {
  // 1) Room catalogue (always, only fills an empty table)
  const { rows: rc } = await query('SELECT count(*)::int n FROM rooms')
  if (rc[0].n === 0) {
    for (const [building, name, capacity, type] of ROOMS)
      await query('INSERT INTO rooms (building,name,capacity,type) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [building, name, capacity, type])
  }

  // 2) First admin account from env (never overwrites an existing one)
  if (config.adminEmail && config.adminPassword) {
    await query(
      `INSERT INTO users (name,email,password_hash,role,profile_complete) VALUES ('Administrator',$1,$2,'ADMIN',true) ON CONFLICT (email) DO NOTHING`,
      [config.adminEmail, await bcrypt.hash(config.adminPassword, 10)])
  }

  // 3) Demo data (opt-in with SEED_DEMO=true, only on an empty users table)
  if (!config.seedDemo) return
  const { rows: uc } = await query(`SELECT count(*)::int n FROM users WHERE email LIKE '%@thapar.edu'`)
  if (uc[0].n > 0) return
  console.log('Seeding demo data…')
  const hash = await bcrypt.hash(config.seedPassword, 10)
  const mk = async (name, email, role) =>
    (await query(`INSERT INTO users (name,email,password_hash,role,profile_complete) VALUES ($1,$2,$3,$4,true) RETURNING id`, [name, email, hash, role])).rows[0].id

  const admin = await mk('Admin', 'admin@thapar.edu', 'ADMIN')
  const fp = await mk('Dr. Anil', 'faculty@thapar.edu', 'FACULTY_PRESIDENT')
  const adosa = await mk('Dr. Sumit', 'adosa@thapar.edu', 'ADOSA')
  const dosa = await mk('Dr. Meenakshi', 'dosa@thapar.edu', 'DOSA')
  const member = await mk('member', 'member@thapar.edu', 'STUDENT')
  const gs = await mk('Yuvaan Mutreja', 'soc@thapar.edu', 'STUDENT')
  const extra = {}
  for (const [n, role, title] of [
    ['Dr. Ashima', 'FACULTY_VICE_PRESIDENT'], ['Rumani Dadyala', 'GENERAL_SECRETARY'], ['Lavanya Vats', 'GENERAL_SECRETARY'],
    ['Sanket Mehrok', 'HEAD', 'Projects Head'], ['Aarav Gupta', 'HEAD', 'App Dev Head'],
    ['Aakriti Gupta', 'HEAD', 'Externals Head'], ['Samriddhi Bhardwaj', 'HEAD', 'DSA Head'],
  ]) extra[n] = { id: await mk(n, `${n.toLowerCase().replace(/[^a-z]+/g, '.')}@thapar.edu`, 'STUDENT'), role, title }

  const soc = async (name, abbr, color) =>
    (await query(`INSERT INTO societies (name,abbreviation,icon_color,faculty_president_id) VALUES ($1,$2,$3,$4) RETURNING id`, [name, abbr, color, fp])).rows[0].id
  const gdg = await soc('GDG', 'GDG', '#4285F4')
  const ccs = await soc('CCS', 'CCS', '#00bfa5')
  const join = (s, u, role, title) =>
    query(`INSERT INTO memberships (society_id,user_id,role,title) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`, [s, u, role, title || null])
  for (const s of [gdg, ccs]) {
    await join(s, gs, 'GENERAL_SECRETARY')
    await join(s, member, 'MEMBER')
    for (const e of Object.values(extra)) await join(s, e.id, e.role, e.title)
  }

  // ── demo permissions walking through every state ───────────────────────────
  const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
  const ev = async (s, name, category, from, to, budget, people) =>
    (await query(
      `INSERT INTO events (society_id,name,category,description,venue,date_from,date_to,tentative_budget,expected_participation,created_by)
       VALUES ($1,$2,$3,'Annual flagship event organised by the society.','C-Hall',$4,$5,$6,$7,$8) RETURNING id`,
      [s, name, category, from, to, budget, people, gs])).rows[0].id
  const perm = async (s, e, type, title, from, to, details = {}) =>
    (await query(
      `INSERT INTO permissions (society_id,event_id,type,title,date_from,date_to,details,created_by,last_modified_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8) RETURNING id`,
      [s, e, type, title, from, to, JSON.stringify(details), gs])).rows[0].id
  // Walk a permission through a list of [toStatus, actor, comment]
  const walk = async (id, evId, steps) => {
    let cur = 'DRAFT'
    for (const [to, who, comment] of steps) {
      await query(`INSERT INTO approval_steps (permission_id,from_status,to_status,decided_by,comment) VALUES ($1,$2,$3,$4,$5)`, [id, cur, to, who, comment || null])
      cur = to
    }
    await query(`UPDATE permissions SET status=$2, submitted_at=now() WHERE id=$1`, [id, cur])
    if (evId) await query(`UPDATE events SET status=$2 WHERE id=$1`, [evId, cur])
    return cur
  }

  // DevFest — fully approved, ongoing
  const e1 = await ev(gdg, 'DevFest 2026', 'hackathon', day(-2), day(5), 150000, 400)
  const p1 = await perm(gdg, e1, 'EVENT', 'DevFest 2026', day(-2), day(5))
  await walk(p1, e1, [['SUBMITTED', gs], ['FACULTY_APPROVED', fp], ['BUDGET_APPROVED', adosa], ['CONFIRMED', dosa]])
  // Beyond the Code — flagged by ADOSA, waiting for GS to fix
  const e2 = await ev(gdg, 'Beyond the Code', 'speaker', day(20), day(20), 20000, 100)
  const p2 = await perm(gdg, e2, 'EVENT', 'Beyond the Code', day(20), day(20))
  await walk(p2, e2, [['SUBMITTED', gs], ['FACULTY_APPROVED', fp], ['REVISION_REQUIRED', adosa, 'Budget breakup is missing and the guest speaker\'s name is not on the permission form. Please attach both and resubmit.']])
  // HackOverflow — waiting on Faculty President
  const e3 = await ev(ccs, 'HackOverflow 2026', 'hackathon', day(30), day(32), 80000, 500)
  const p3 = await perm(ccs, e3, 'EVENT', 'HackOverflow 2026', day(30), day(32))
  await walk(p3, e3, [['SUBMITTED', gs]])
  // A rejected one (society must create a new permission)
  const e4 = await ev(ccs, 'Cultural Night', 'carnival', day(10), day(10), 500000, 900)
  const p4 = await perm(ccs, e4, 'EVENT', 'Cultural Night', day(10), day(10))
  await walk(p4, e4, [['SUBMITTED', gs], ['REJECTED', fp, 'Clashes with the mid-semester examination schedule.']])

  // Approved room booking + night intime extension for GDG
  const room = (await query(`SELECT id FROM rooms WHERE name='Conference Hall'`)).rows[0]
  const p5 = await perm(gdg, e1, 'ROOM_BOOKING', 'Room Booking', day(-2), day(5), { purpose: 'Event Preparation' })
  await query(`INSERT INTO room_bookings (room_id,permission_id,date_from,date_to,time_from,time_to,status) VALUES ($1,$2,$3,$4,'10:00','18:00','CONFIRMED')`, [room.id, p5, day(-2), day(5)])
  await walk(p5, null, [['SUBMITTED', gs], ['FACULTY_APPROVED', fp], ['BUDGET_APPROVED', adosa], ['CONFIRMED', dosa]])
  const p6 = await perm(gdg, e1, 'LATE', 'Night Intime Extension', day(-2), day(5), { extendedIntime: '23:30', maleMemberIds: [member], femaleMemberIds: [], purpose: 'Event Preparation' })
  await walk(p6, null, [['SUBMITTED', gs], ['FACULTY_APPROVED', fp], ['BUDGET_APPROVED', adosa], ['CONFIRMED', dosa]])
  void admin
  console.log('Demo data ready. Logins use SEED_PASSWORD (default User@123): member@thapar.edu, soc@thapar.edu, faculty@thapar.edu, adosa@thapar.edu, dosa@thapar.edu, admin@thapar.edu')
}

/**
 * Make every society from the official list exist (always runs; idempotent).
 * An existing society with the same name or the same abbreviation (e.g. the existing "CCS")
 * is treated as that society: it keeps its name and data; only the new, empty
 * category/domain/official faculty president/logo columns are filled in.
 */
export async function syncOfficialSocieties() {
  for (const o of OFFICIAL_SOCIETIES) {
    const fps = JSON.stringify(o.facultyPresidents)
    const logo = o.logoUrl || null
    const hit = (await query(
      `SELECT id FROM societies WHERE lower(name)=lower($1) OR ($2::text IS NOT NULL AND lower(abbreviation)=lower($2)) ORDER BY (lower(name)=lower($1)) DESC LIMIT 1`,
      [o.name, o.abbreviation])).rows[0]
    if (hit) {
      await query(
        `UPDATE societies SET category=COALESCE(category,$2), domain=COALESCE(domain,$3), official_faculty_presidents=COALESCE(official_faculty_presidents,$4::jsonb),
            logo_url=COALESCE(logo_url,$5) WHERE id=$1`,
        [hit.id, o.category, o.domain, fps, logo])
    } else {
      await query(
        `INSERT INTO societies (name, abbreviation, category, domain, official_faculty_presidents, logo_url) VALUES ($1,$2,$3,$4,$5::jsonb,$6) ON CONFLICT (name) DO NOTHING`,
        [o.name, o.abbreviation, o.category, o.domain, fps, logo])
    }
  }
}

export async function seed() {
  await seedBase()
  await syncOfficialSocieties()
  await initialiseBudgets() // per-society budget records (+ budgets of events approved before this feature)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await seed()
  await pool.end()
}

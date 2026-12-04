// Official permission document, generated after final DOSA approval.
// Layout follows the reference "[Society-Name]-Date-Permission-Type.pdf":
// letterhead → addressee → approval date → subject → salutation → body → signature → "Approved By".
// Wording is fixed template text filled ONLY with facts from the approved permission record and
// its approval steps. Missing facts are printed as "Not provided in the request", never invented.
// ponytail: template wording for now; an AI-written body can replace composeBody() later, provided
// its output is checked against buildFacts() before use.
import PDFDocument from 'pdfkit'
import { query } from './db.js'
import { LEVELS, PERMISSION_TYPES } from './workflow.js'
import { notifyDocument } from './notify.js'

export const MISSING = 'Not provided in the request'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// DATE columns arrive as 'YYYY-MM-DD' strings, TIMESTAMPTZ as Date objects (shown in IST).
const fmtDay = (d) => {
  if (!d) return null
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [y, m, day] = d.split('-').map(Number)
    return `${day} ${MONTHS[m - 1]} ${y}`
  }
  const dt = d instanceof Date ? d : new Date(d)
  if (Number.isNaN(dt.getTime())) return String(d)
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(dt)
}
const fmtTime = (t) => {
  if (!t) return null
  const [h, m] = String(t).split(':').map(Number)
  if (Number.isNaN(h)) return String(t)
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
const range = (a, b, f) => {
  const x = f(a), y = f(b)
  if (!x && !y) return null
  if (!y || x === y) return x
  if (!x) return y
  return `${x} to ${y}`
}

const DETAIL_LABELS = {
  purpose: 'Purpose',
  extendedIntime: 'Extended in-time',
  location: 'Location',
  deskLocation: 'Desk location',
  size: 'Size',
  quantity: 'Quantity',
  placement: 'Placement',
  description: 'Description',
  remarks: 'Remarks',
  reason: 'Reason',
}
const HIDDEN_DETAIL_KEYS = new Set(['maleMemberIds', 'femaleMemberIds', 'memberIds', 'memberSnapshot'])
const humanise = (k) => DETAIL_LABELS[k] || k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())

/** Load every fact the document may state. Throws if the permission is not CONFIRMED. */
export async function buildFacts(permissionId, client = { query }) {
  const p = (await client.query(
    `SELECT p.*, s.name AS society_name, s.official_faculty_presidents, u.name AS creator_name
     FROM permissions p JOIN societies s ON s.id=p.society_id LEFT JOIN users u ON u.id=p.created_by WHERE p.id=$1`,
    [permissionId])).rows[0]
  if (!p) throw new Error('Permission not found')
  if (p.status !== 'CONFIRMED') throw new Error('The official document is only generated after final DOSA approval')

  const ev = p.event_id ? (await client.query('SELECT * FROM events WHERE id=$1', [p.event_id])).rows[0] : null
  const booking = (await client.query(
    `SELECT r.name, r.building FROM room_bookings b JOIN rooms r ON r.id=b.room_id WHERE b.permission_id=$1`, [p.id])).rows[0]

  // Approvals of the final (current) cycle: everything after the last submission.
  const steps = (await client.query(
    `SELECT a.*, u.name AS decider_name FROM approval_steps a JOIN users u ON u.id=a.decided_by
     WHERE a.permission_id=$1 ORDER BY a.created_at, a.id`, [p.id])).rows
  const lastSubmit = steps.map((s) => s.to_status).lastIndexOf('SUBMITTED')
  const cycle = lastSubmit >= 0 ? steps.slice(lastSubmit) : steps
  const approvals = LEVELS.map((l) => {
    const s = cycle.find((x) => x.from_status === l.status && x.to_status === l.approveTo)
    return { level: l.label, name: s?.decider_name || null, date: s ? fmtDay(s.created_at) : null, comment: s?.comment || null }
  })

  const gs = (await client.query(
    `SELECT u.name FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.society_id=$1 AND m.role='GENERAL_SECRETARY'
     ORDER BY (u.id = $2) DESC, u.name LIMIT 1`, [p.society_id, p.created_by])).rows[0]

  // Members listed on a night in-time extension, with the gender/hostel saved on their profiles.
  const d = p.details || {}
  const memberIds = [...(d.maleMemberIds || []), ...(d.femaleMemberIds || []), ...(d.memberIds || [])]
  let members = []
  if (memberIds.length) {
    const snap = Array.isArray(d.memberSnapshot) ? d.memberSnapshot : []
    const live = (await client.query('SELECT id, name, gender, hostel FROM users WHERE id = ANY($1::uuid[])', [memberIds])).rows
    members = memberIds.map((id) => {
      const s = snap.find((x) => x.userId === id) || live.find((x) => x.id === id) || {}
      return { name: s.name || 'Unknown member', gender: s.gender || null, hostel: s.hostel || null }
    })
  }

  const extra = Object.entries(d)
    .filter(([k, v]) => !HIDDEN_DETAIL_KEYS.has(k) && v !== null && v !== undefined && v !== '' && typeof v !== 'object')
    .map(([k, v]) => ({ label: humanise(k), value: k === 'extendedIntime' ? fmtTime(v) : String(v) }))

  return {
    id: p.id,
    typeLabel: PERMISSION_TYPES[p.type] || p.type,
    title: p.title || null,
    society: p.society_name,
    eventName: ev?.name || null,
    eventDescription: ev?.description || null,
    expectedParticipation: ev?.expected_participation ?? null,
    budget: ev?.tentative_budget ?? null,
    venue: booking ? `${booking.building ? `${booking.building}, ` : ''}${booking.name}` : p.venue || ev?.venue || null,
    dates: range(p.date_from, p.date_to, fmtDay),
    times: range(p.time_from || ev?.time_from, p.time_to || ev?.time_to, fmtTime),
    details: extra,
    members,
    approvals,
    approvalDate: approvals[approvals.length - 1].date,
    studentHead: gs?.name || p.creator_name || null,
    facultyPresident: approvals[0].name,
  }
}

/** Formal body paragraphs, composed only from `facts`. */
export function composeBody(f) {
  const what = f.typeLabel.toLowerCase()
  const forEvent = f.eventName ? ` for the event "${f.eventName}"` : f.title && f.title !== f.typeLabel ? ` titled "${f.title}"` : ''
  const when = f.dates ? ` scheduled on ${f.dates}${f.times ? `, ${f.times}` : ''}` : ''
  const paragraphs = [
    `On behalf of ${f.society}, we write to place on record the ${what}${forEvent}${when}. The request has been reviewed and approved at every level of the institute's approval process, as recorded below.`,
  ]
  if (f.eventDescription) paragraphs.push(`About the event: ${f.eventDescription}`)
  paragraphs.push('The details of the approved request are as follows:')
  return paragraphs
}

export function detailRows(f) {
  const rows = [
    ['Society', f.society],
    ['Permission type', f.typeLabel],
    ['Event', f.eventName || (f.title && f.title !== f.typeLabel ? f.title : null)],
    ['Date(s)', f.dates],
    ['Time', f.times],
    ['Venue', f.venue],
  ]
  if (f.expectedParticipation !== null) rows.push(['Expected participation', String(f.expectedParticipation)])
  if (f.budget !== null) rows.push(['Tentative budget', `Rs. ${Number(f.budget).toLocaleString('en-IN')}`])
  for (const d of f.details) rows.push([d.label, d.value])
  return rows.map(([label, value]) => [label, value ?? MISSING])
}

/** Render the PDF to a Buffer. */
export function renderPdf(f) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: 48, bottom: 40, left: 72, right: 72 }, info: { Title: `${f.society} - ${f.typeLabel}`, Author: 'Society Permission Portal' } })
    const chunks = []
    doc.on('data', (c) => chunks.push(c))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    const left = doc.page.margins.left
    const width = doc.page.width - left - doc.page.margins.right
    const bold = () => doc.font('Helvetica-Bold')
    const regular = () => doc.font('Helvetica')

    // Letterhead: "ti" mark + society name
    doc.rect(left, 44, 40, 40).fill('#e8222b')
    doc.fill('#ffffff').font('Helvetica-Bold').fontSize(20).text('ti', left + 11, 54, { lineBreak: false })
    doc.fill('#111111').font('Helvetica-Bold').fontSize(13).text(f.society, left + 54, 58, { width: width - 54 })
    doc.moveDown(2)
    doc.x = left

    regular().fontSize(10.5).text('To,', left, 102)
    doc.text('Dean of Student Affairs,')
    doc.text('Thapar Institute of Engineering and Technology, Patiala, 147004')
    doc.moveDown()
    bold().text(f.approvalDate || MISSING)
    doc.moveDown()
    bold().text(`Subject : ${f.typeLabel}${f.eventName ? ` - ${f.eventName}` : ''}${f.dates ? ` (${f.dates})` : ''}`, { width })
    doc.moveDown()
    regular().text('Respected Sir/Madam,')
    doc.moveDown()
    for (const p of composeBody(f)) {
      doc.text(p, { width, align: 'justify' })
      doc.moveDown(0.4)
    }

    for (const [label, value] of detailRows(f)) {
      const y = doc.y
      bold().text(`${label}:`, left + 12, y, { width: 150 })
      const h1 = doc.y
      regular().text(value, left + 170, y, { width: width - 170 })
      doc.y = Math.max(h1, doc.y) + 2
    }
    if (f.members.length) {
      doc.moveDown(0.5)
      bold().text('Members covered:', left + 12)
      regular()
      f.members.forEach((m, i) => {
        const parts = [m.gender ? m.gender[0].toUpperCase() + m.gender.slice(1) : 'Gender not on profile', m.hostel || 'Hostel not on profile']
        doc.text(`${i + 1}. ${m.name} - ${parts.join(', ')}`, left + 24, doc.y, { width: width - 24 })
      })
    }
    if (detailRows(f).some(([, v]) => v === MISSING)) {
      doc.moveDown(0.5)
      doc.fontSize(9).fill('#555555').text(`Fields marked "${MISSING}" were not part of the submitted request and have not been filled in.`, left, doc.y, { width })
      doc.fill('#111111').fontSize(10.5)
    }

    doc.moveDown(0.8)
    regular().text('Thanking you,', left)
    doc.text('Best,')
    bold().text(f.studentHead || MISSING)
    doc.text('General Secretary')
    doc.text(f.society)
    doc.moveDown()

    bold().text('Approved By :')
    doc.moveDown(0.6)
    const [fp, adosa, dosa] = f.approvals
    doc.text(`Faculty President : ${fp.name || MISSING} , ${f.society}${fp.date ? ` (${fp.date})` : ''}`, { width })
    for (const a of [adosa, dosa]) {
      doc.moveDown(0.9)
      doc.text('___________________')
      doc.text(`${a.name || MISSING},`)
      doc.text(`${a.level},`)
      doc.text(a.date || MISSING)
    }

    doc.moveDown(1)
    doc.fontSize(8).fill('#777777').font('Helvetica')
      .text(`Permission reference: ${f.id}. Generated by the Society Permission Portal from the approved permission record.`, left, doc.y, { width })
    doc.end()
  })
}

/**
 * Generate and store the document for a CONFIRMED permission. Never throws: on failure the error
 * is stored on the permission so ADOSA/DOSA can see it and regenerate.
 */
export async function generateOfficialDocument(permissionId) {
  try {
    const facts = await buildFacts(permissionId)
    const pdf = await renderPdf(facts)
    const safe = (s) => String(s || '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const filename = `${safe(facts.society)}-${safe(facts.approvalDate || 'approved')}-${safe(facts.typeLabel)}.pdf`
    // uploaded_by stays NULL: the file is reachable only through the official-document endpoint.
    const fileId = (await query(
      `INSERT INTO files (filename, mime, size, data, uploaded_by) VALUES ($1,'application/pdf',$2,$3,NULL) RETURNING id`,
      [filename, pdf.length, pdf])).rows[0].id
    const old = (await query('SELECT official_document_file_id FROM permissions WHERE id=$1', [permissionId])).rows[0]
    const perm = (await query(
      `UPDATE permissions SET official_document_file_id=$2, official_document_generated_at=now(), official_document_error=NULL WHERE id=$1 RETURNING *`,
      [permissionId, fileId])).rows[0]
    if (old?.official_document_file_id) await query('DELETE FROM files WHERE id=$1', [old.official_document_file_id])
    await notifyDocument({ query }, perm, true)
    return { ok: true }
  } catch (e) {
    console.error('Official document generation failed:', e)
    const perm = (await query(`UPDATE permissions SET official_document_error=$2 WHERE id=$1 RETURNING *`,
      [permissionId, String(e?.message || e).slice(0, 500)]).catch(() => ({ rows: [] }))).rows[0]
    if (perm) await notifyDocument({ query }, perm, false).catch(() => {})
    return { ok: false, error: String(e?.message || e) }
  }
}

/** Who may view/download: that society's GS and Faculty President, ADOSA and DOSA. Nobody else. */
export async function canAccessOfficialDocument(user, perm, client = { query }) {
  if (user.role === 'ADOSA' || user.role === 'DOSA') return true
  if (user.role === 'FACULTY_PRESIDENT') {
    return (await client.query('SELECT 1 FROM societies WHERE id=$1 AND faculty_president_id=$2', [perm.society_id, user.id])).rows.length > 0
  }
  if (user.role === 'STUDENT') {
    return (await client.query(`SELECT 1 FROM memberships WHERE society_id=$1 AND user_id=$2 AND role='GENERAL_SECRETARY'`, [perm.society_id, user.id])).rows.length > 0
  }
  return false
}

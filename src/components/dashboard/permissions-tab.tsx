import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import type { PermissionItem, RoomInfo, SocietyDetail } from '../../data/types'
import { errMsg, fetchRooms, fmtDate, permissionApi, toDay, uploadFile } from '../../data/api'
import { PermissionDetailView, statusLabel } from './permission-detail'
import {
  ArrowRightCircleIcon,
  PlusCircleIcon,
  UploadIcon,
  XCircleIcon,
} from '../icons'

const PURPOSES = ['Event Preparation', 'Workshops', 'Study Session', 'Practise', 'Creativity', 'Others']

// 30-minute steps from 8:30 PM to 12:00 AM
const INTIME_OPTIONS = (() => {
  const out: Array<{ value: string; label: string }> = []
  for (let m = 20 * 60 + 30; m <= 24 * 60; m += 30) {
    const h = Math.floor(m / 60)
    const mm = String(m % 60).padStart(2, '0')
    const label = `${h === 24 ? 12 : h - 12}:${mm} ${h === 24 ? 'AM' : 'PM'}`
    out.push({ value: `${String(h % 24).padStart(2, '0')}:${mm}`, label })
  }
  return out
})()

const CATEGORY_TO_TYPE: Record<string, string> = { room: 'ROOM_BOOKING', night: 'LATE', flex: 'FLEX', pr: 'DESK' }
const TYPE_TO_CATEGORY: Record<string, string> = { ROOM_BOOKING: 'room', LATE: 'night', FLEX: 'flex', DESK: 'pr' }

const dateProps = {
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.target.type = 'date' },
  onBlur: (e: React.FocusEvent<HTMLInputElement>) => { if (!e.target.value) e.target.type = 'text' },
}
const timeProps = {
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.target.type = 'time' },
  onBlur: (e: React.FocusEvent<HTMLInputElement>) => { if (!e.target.value) e.target.type = 'text' },
}

const PurposeOptions = () => (
  <>
    <option value="" disabled>Dropdown - Event Preparation, Workshops, Study Session, Practise, Creativity, Others</option>
    {PURPOSES.map((p) => <option key={p} value={p}>{p}</option>)}
  </>
)

export function PermissionsTab({
  data,
  canCreate = false,
  onChanged,
}: {
  data: SocietyDetail
  canCreate?: boolean
  onChanged?: () => void
}) {
  const [isCreatingPermission, setIsCreatingPermission] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [editing, setEditing] = useState<any | null>(null) // permission being edited / resubmitted
  const [viewId, setViewId] = useState<string | null>(null)
  const [rooms, setRooms] = useState<Array<RoomInfo>>([])
  const [building, setBuilding] = useState('')
  const [maleIds, setMaleIds] = useState<Array<string>>([])
  const [femaleIds, setFemaleIds] = useState<Array<string>>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (isCreatingPermission && rooms.length === 0) fetchRooms().then(setRooms).catch(() => {})
  }, [isCreatingPermission])

  const buildings = useMemo(() => Array.from(new Set(rooms.map((r) => r.building).filter(Boolean))) as Array<string>, [rooms])
  const members = data.members ?? []
  const nameOf = (id: string) => members.find((m) => m.userId === id)?.name ?? id
  // members without a recorded gender are offered in both lists
  const maleOptions = members.filter((m) => m.gender !== 'female')
  const femaleOptions = members.filter((m) => m.gender !== 'male')

  const closeForm = () => {
    setIsCreatingPermission(false)
    setSelectedCategory('')
    setEditing(null)
    setBuilding('')
    setMaleIds([])
    setFemaleIds([])
  }

  const startEdit = (p: any) => {
    const cat = TYPE_TO_CATEGORY[p.type]
    if (!cat) {
      toast.error('This permission type cannot be edited here')
      return
    }
    setEditing(p)
    setSelectedCategory(cat)
    setBuilding(p.roomBooking?.room?.building ?? '')
    setMaleIds(p.details?.maleMemberIds ?? [])
    setFemaleIds(p.details?.femaleMemberIds ?? [])
    setViewId(null)
    setIsCreatingPermission(true)
  }

  const submitPermission = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const fd = new FormData(e.currentTarget)
    const val = (k: string) => String(fd.get(k) ?? '').trim()
    const type = CATEGORY_TO_TYPE[selectedCategory]
    if (!val('dateFrom') || !val('dateTo')) {
      toast.error('Please select the start and end date')
      return
    }
    if (selectedCategory === 'room' && !val('roomId')) {
      toast.error('Please select a building and a room')
      return
    }
    if (selectedCategory === 'night' && !val('extendedIntime')) {
      toast.error('Please select the extended intime')
      return
    }
    setBusy(true)
    try {
      const details: Record<string, unknown> = { purpose: val('purpose') || undefined }
      if (selectedCategory === 'night') {
        Object.assign(details, {
          extendedIntime: val('extendedIntime'),
          totalMembers: val('totalMembers') || undefined,
          maleMemberIds: maleIds,
          femaleMemberIds: femaleIds,
          maleMemberNames: maleIds.map(nameOf),
          femaleMemberNames: femaleIds.map(nameOf),
        })
      }
      if (selectedCategory === 'flex') details.entity = val('entity') || undefined
      if (selectedCategory === 'pr') details.location = val('location') || undefined

      const body: Record<string, unknown> = {
        dateFrom: val('dateFrom'),
        dateTo: val('dateTo'),
        timeFrom: val('timeFrom') || null,
        timeTo: val('timeTo') || null,
        details,
      }
      if (selectedCategory === 'pr') body.venue = val('location') || null
      if (selectedCategory === 'room') body.roomId = val('roomId')
      const doc = (fd.get('document') ?? fd.get('design')) as File | null
      if (doc && doc.size > 0) body.documentFileId = await uploadFile(doc)

      let id = editing?.id as string | undefined
      if (editing) {
        await permissionApi.update(editing.id, body)
      } else {
        const created = await permissionApi.create({ societyId: data.societyId, type, ...body })
        id = created.id
      }
      await permissionApi.submit(id!)
      toast.success('Permission Submitted to Faculty President!')
      closeForm()
      onChanged?.()
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  // ─── detail view of one permission ───
  if (viewId && !isCreatingPermission) {
    return (
      <PermissionDetailView
        id={viewId}
        onBack={() => setViewId(null)}
        renderActions={(p, reload) => {
          if (!canCreate) return null
          return (
            <div style={{ display: 'flex', gap: 12 }}>
              {p.status === 'REVISION_REQUIRED' && (
                <button className="sd-submit-btn" onClick={() => startEdit(p)}>Edit &amp; Resubmit</button>
              )}
              {p.status === 'DRAFT' && (
                <>
                  <button className="sd-outline-btn" onClick={() => startEdit(p)}>Edit</button>
                  <button
                    className="sd-submit-btn"
                    onClick={() =>
                      permissionApi.submit(p.id).then(() => { toast.success('Submitted to Faculty President'); reload(); onChanged?.() }).catch((e) => toast.error(errMsg(e)))
                    }
                  >
                    Submit to Faculty President
                  </button>
                </>
              )}
              {p.status === 'REJECTED' && (
                <button
                  className="sd-outline-btn"
                  onClick={() =>
                    permissionApi.recreate(p.id).then((n) => { toast.success('New draft created from the rejected permission'); onChanged?.(); setViewId(n.id) }).catch((e) => toast.error(errMsg(e)))
                  }
                >
                  Create New Permission
                </button>
              )}
            </div>
          )
        }}
      />
    )
  }

  const dv = (k: string, fallback?: string) => (editing ? (editing.details?.[k] ?? fallback) : fallback)

  if (isCreatingPermission) {
    return (
      <div className="sd-tab-content">
        <div className="sd-create-event-header" style={{ marginBottom: selectedCategory ? '32px' : '40px' }}>
          <h2 className="sd-create-event-title">
            {selectedCategory === 'room' ? 'Book a Room' :
             selectedCategory === 'flex' ? 'Flex / Hoarding Approval' :
             selectedCategory === 'night' ? 'Night Intime Extension' :
             selectedCategory === 'pr' ? 'PR Desk Set-up' :
             'Create New Permission'}
          </h2>
          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="sd-outline-btn" onClick={closeForm}>Cancel</button>
            {selectedCategory && (
              <button type="submit" form="sd-permission-form" className="sd-submit-btn" disabled={busy}>
                {busy ? 'Submitting…' : editing?.status === 'REVISION_REQUIRED' ? 'Resubmit to Faculty President' : 'Submit to Faculty President'}
              </button>
            )}
          </div>
        </div>

        {editing?.feedback && (
          <div className="sd-card" style={{ marginBottom: 16 }}>
            <strong>What needs to change: </strong>{editing.feedback}
          </div>
        )}

        <form id="sd-permission-form" className="sd-create-event-form" onSubmit={submitPermission}>
          <div className="sd-form-row">
            <label className="sd-form-label">Permission Category</label>
            {selectedCategory ? (
              <div className="sd-form-input" style={{ background: '#fafafa', color: '#666', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  {selectedCategory === 'room' ? 'Room Booking' :
                   selectedCategory === 'flex' ? 'Flex / Hoarding Approval Booking' :
                   selectedCategory === 'night' ? 'Night Intime Extension' :
                   selectedCategory === 'pr' ? 'PR Desk Permission' :
                   'Permission Category'}
                </span>
                {!editing && (
                  <button
                    type="button"
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#999', display: 'flex', padding: 0 }}
                    onClick={() => setSelectedCategory('')}
                    title="Clear Category"
                  >
                    <XCircleIcon />
                  </button>
                )}
              </div>
            ) : (
              <select className="sd-form-input" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
                <option value="" disabled>Dropdown - Room Booking, Night Permission, Flex / Hoarding Permi, PR Desk Permi</option>
                <option value="room">Room Booking</option>
                <option value="night">Night Permission</option>
                <option value="flex">Flex / Hoarding Permi</option>
                <option value="pr">PR Desk Permi</option>
              </select>
            )}
          </div>

          {selectedCategory === 'room' && (
            <>
              <div className="sd-form-row">
                <label className="sd-form-label">Select Building</label>
                <select className="sd-form-input" value={building} onChange={(e) => setBuilding(e.target.value)}>
                  <option value="" disabled>Dropdown - B Block, C Block, TAN, F Block, E Block, Learning Centre, COS</option>
                  {buildings.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Select Room Number</label>
                <select name="roomId" className="sd-form-input" key={building} defaultValue={editing?.roomBooking?.roomId ?? ''}>
                  <option value="" disabled>Room Number Dropdown</option>
                  {rooms.filter((r) => r.building === building).map((r) => (
                    <option key={r.id} value={r.id}>{r.name}{r.capacity ? ` (${r.capacity})` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Booking Duration</label>
                <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
                  <input type="text" name="dateFrom" defaultValue={editing?.dateFrom} className="sd-form-input" placeholder="Start Date" min={toDay()} {...dateProps} />
                  <input type="text" name="dateTo" defaultValue={editing?.dateTo} className="sd-form-input" placeholder="End Date" min={toDay()} {...dateProps} />
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Time</label>
                <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
                  <input type="text" name="timeFrom" defaultValue={editing?.timeFrom ?? undefined} className="sd-form-input" placeholder="Start Time" {...timeProps} />
                  <input type="text" name="timeTo" defaultValue={editing?.timeTo ?? undefined} className="sd-form-input" placeholder="End Time" {...timeProps} />
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Purpose</label>
                <select name="purpose" className="sd-form-input" defaultValue={dv('purpose', '')}>
                  <PurposeOptions />
                </select>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Additional Document</label>
                <label className="sd-form-upload">
                  <UploadIcon />
                  <span>Upload Document</span>
                  <input type="file" name="document" accept=".pdf,.doc,.docx" />
                </label>
              </div>
            </>
          )}

          {selectedCategory === 'flex' && (
            <>
              <div className="sd-form-row">
                <label className="sd-form-label">Additional Document</label>
                <label className="sd-form-upload">
                  <UploadIcon />
                  <span>Upload Design</span>
                  <input type="file" name="design" accept="image/*" />
                </label>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Entier</label>
                <select name="entity" className="sd-form-input" defaultValue={dv('entity', '')}>
                  <PurposeOptions />
                </select>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Booking Duration</label>
                <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
                  <input type="text" name="dateFrom" defaultValue={editing?.dateFrom} className="sd-form-input" placeholder="Start Date" {...dateProps} />
                  <input type="text" name="dateTo" defaultValue={editing?.dateTo} className="sd-form-input" placeholder="End Date" {...dateProps} />
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Purpose</label>
                <select name="purpose" className="sd-form-input" defaultValue={dv('purpose', '')}>
                  <PurposeOptions />
                </select>
              </div>
            </>
          )}

          {selectedCategory === 'night' && (
            <>
              <div className="sd-form-row">
                <label className="sd-form-label">Select Extended Intime</label>
                <select name="extendedIntime" className="sd-form-input" defaultValue={dv('extendedIntime', '')}>
                  <option value="" disabled>Time dropdown in 30 mins intervals from 8:30 to 12:00</option>
                  {INTIME_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Booking Duration</label>
                <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
                  <input type="text" name="dateFrom" defaultValue={editing?.dateFrom} className="sd-form-input" placeholder="Start Date" {...dateProps} />
                  <input type="text" name="dateTo" defaultValue={editing?.dateTo} className="sd-form-input" placeholder="End Date" {...dateProps} />
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Total Members</label>
                <input type="text" name="totalMembers" defaultValue={dv('totalMembers')} className="sd-form-input" placeholder="Select Total" />
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Add Male Members</label>
                <div style={{ flex: 1 }}>
                  <select className="sd-form-input" value="" onChange={(e) => e.target.value && setMaleIds((l) => (l.includes(e.target.value) ? l : [...l, e.target.value]))}>
                    <option value="" disabled>Add Male Members - Drop Down</option>
                    {maleOptions.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
                  </select>
                  {maleIds.length > 0 && (
                    <p style={{ margin: '6px 4px 0', fontSize: 13, color: '#555' }}>
                      {maleIds.map((id) => (
                        <span key={id} style={{ marginRight: 10 }}>
                          {nameOf(id)} <a role="button" style={{ cursor: 'pointer' }} onClick={() => setMaleIds((l) => l.filter((x) => x !== id))}>×</a>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Add Female Members</label>
                <div style={{ flex: 1 }}>
                  <select className="sd-form-input" value="" onChange={(e) => e.target.value && setFemaleIds((l) => (l.includes(e.target.value) ? l : [...l, e.target.value]))}>
                    <option value="" disabled>Add Female Members - Drop Down</option>
                    {femaleOptions.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
                  </select>
                  {femaleIds.length > 0 && (
                    <p style={{ margin: '6px 4px 0', fontSize: 13, color: '#555' }}>
                      {femaleIds.map((id) => (
                        <span key={id} style={{ marginRight: 10 }}>
                          {nameOf(id)} <a role="button" style={{ cursor: 'pointer' }} onClick={() => setFemaleIds((l) => l.filter((x) => x !== id))}>×</a>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Purpose</label>
                <select name="purpose" className="sd-form-input" defaultValue={dv('purpose', '')}>
                  <PurposeOptions />
                </select>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Additional Document</label>
                <label className="sd-form-upload">
                  <UploadIcon />
                  <span>Upload Document</span>
                  <input type="file" name="document" accept=".pdf,.doc,.docx" />
                </label>
              </div>
            </>
          )}

          {selectedCategory === 'pr' && (
            <>
              <div className="sd-form-row">
                <label className="sd-form-label">Desk Location</label>
                <input type="text" name="location" defaultValue={dv('location', editing?.venue ?? '')} className="sd-form-input" placeholder="Where will the desk be set up?" />
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Booking Duration</label>
                <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
                  <input type="text" name="dateFrom" defaultValue={editing?.dateFrom} className="sd-form-input" placeholder="Start Date" {...dateProps} />
                  <input type="text" name="dateTo" defaultValue={editing?.dateTo} className="sd-form-input" placeholder="End Date" {...dateProps} />
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Time</label>
                <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
                  <input type="text" name="timeFrom" defaultValue={editing?.timeFrom ?? undefined} className="sd-form-input" placeholder="Start Time" {...timeProps} />
                  <input type="text" name="timeTo" defaultValue={editing?.timeTo ?? undefined} className="sd-form-input" placeholder="End Time" {...timeProps} />
                </div>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Purpose</label>
                <select name="purpose" className="sd-form-input" defaultValue={dv('purpose', '')}>
                  <PurposeOptions />
                </select>
              </div>
              <div className="sd-form-row">
                <label className="sd-form-label">Additional Document</label>
                <label className="sd-form-upload">
                  <UploadIcon />
                  <span>Upload Document</span>
                  <input type="file" name="document" accept=".pdf,.doc,.docx" />
                </label>
              </div>
            </>
          )}
        </form>
      </div>
    )
  }

  // ─── list ───
  const list: Array<PermissionItem> = data.permissionList ?? []
  const today = toDay()
  const active = list.filter((p) => p.status === 'CONFIRMED' && p.dateTo >= today)
  const pending = list.filter((p) => ['DRAFT', 'SUBMITTED', 'FACULTY_APPROVED', 'BUDGET_APPROVED', 'REVISION_REQUIRED'].includes(p.status))
  const expired = list.filter((p) => p.status === 'REJECTED' || (p.status === 'CONFIRMED' && p.dateTo < today))

  const pill = (p: PermissionItem, note?: string) => (
    <div className="sd-permission-pill" key={p.id} onClick={() => setViewId(p.id)}>
      <span className="sd-permission-pill-title">
        {p.title}
        {note && <span style={{ marginLeft: 12, fontSize: 12, fontWeight: 400, color: p.status === 'REVISION_REQUIRED' || p.status === 'REJECTED' ? '#d97706' : '#777' }}>{note}</span>}
      </span>
      <ArrowRightCircleIcon />
    </div>
  )

  return (
    <div className="sd-tab-content">
      <div className="sd-permissions-header">
        <h2 className="sd-permissions-section-title">Active Permissions - {active.length}</h2>
        {canCreate && (
          <button className="sd-outline-btn" onClick={() => setIsCreatingPermission(true)}>
            <PlusCircleIcon />
            <span>New Permission</span>
          </button>
        )}
      </div>

      <div className="sd-permission-list">{active.map((p) => pill(p, `until ${fmtDate(p.dateTo)}`))}</div>

      <div className="sd-permissions-header">
        <h2 className="sd-permissions-section-title">Pending Permissions - {pending.length}</h2>
      </div>
      <div className="sd-permission-list">{pending.map((p) => pill(p, statusLabel(p.status)))}</div>

      <div className="sd-permissions-header">
        <h2 className="sd-permissions-section-title">Expired Permissions - {expired.length}</h2>
      </div>
      <div className="sd-permission-list">
        {expired.map((p) => pill(p, p.status === 'REJECTED' ? 'Rejected' : undefined))}
      </div>
    </div>
  )
}

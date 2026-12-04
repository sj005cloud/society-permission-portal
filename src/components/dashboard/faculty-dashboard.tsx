import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { ApiRole, PermissionItem, Tab } from '../../data/types'
import { errMsg, eventApi, fmtDate, permissionApi } from '../../data/api'
import { PermissionDetailView, statusLabel } from './permission-detail'
import { ArrowRightCircleIcon } from '../icons'

// What each approval level is called, and what status it is waiting on
const LEVEL: Record<string, { label: string; waitingOn: string; approveTo: string }> = {
  FACULTY_PRESIDENT: { label: 'Faculty President', waitingOn: 'SUBMITTED', approveTo: 'FACULTY_APPROVED' },
  ADOSA: { label: 'ADOSA', waitingOn: 'FACULTY_APPROVED', approveTo: 'BUDGET_APPROVED' },
  DOSA: { label: 'DOSA', waitingOn: 'BUDGET_APPROVED', approveTo: 'CONFIRMED' },
}

/**
 * Faculty point of view — one screen for all three approval levels (Faculty President → ADOSA → DOSA).
 * Built from the same building blocks as the student / GS screens.
 */
export function FacultyDashboard({
  tab,
  societyId,
  role,
  openPermissionId,
  onOpenPermission,
}: {
  tab: Tab
  societyId: string | null
  role: ApiRole
  openPermissionId?: string | null
  onOpenPermission?: (id: string | null) => void
}) {
  const [items, setItems] = useState<Array<PermissionItem>>([])
  const [loading, setLoading] = useState(true)
  const [localViewId, setLocalViewId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [eventFilter, setEventFilter] = useState('')
  const [sort, setSort] = useState<'requested_desc' | 'requested_asc'>('requested_desc')
  const [events, setEvents] = useState<Array<{ id: string; name: string }>>([])

  // the open permission lives in the URL when the dashboard provides it (deep links from notifications)
  const viewId = onOpenPermission ? openPermissionId ?? null : localViewId
  const setViewId = onOpenPermission ?? setLocalViewId

  const level = LEVEL[role]
  const queueOnly = tab !== 'all'
  const refresh = () => setReloadKey((k) => k + 1)

  // event filter options for the selected society (or all visible societies)
  useEffect(() => {
    setEventFilter('')
    eventApi
      .list({ limit: 100, ...(societyId ? { societyId } : {}) })
      .then((r) => setEvents(r.data.map((e) => ({ id: e.id, name: e.name }))))
      .catch(() => setEvents([]))
  }, [societyId])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    permissionApi
      .list({
        limit: 100,
        sort,
        ...(queueOnly ? { queue: 'true' } : {}),
        ...(societyId ? { societyId } : {}),
        ...(eventFilter ? { eventId: eventFilter } : {}),
      })
      .then((r) => !cancelled && setItems(r.data))
      .catch((e) => !cancelled && toast.error(errMsg(e, 'Could not load permissions')))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [queueOnly, societyId, eventFilter, sort, reloadKey])

  // keep lists current without a browser refresh: poll, and refetch when the window regains focus
  useEffect(() => {
    const id = window.setInterval(refresh, 20_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  if (viewId) {
    return (
      <PermissionDetailView
        id={viewId}
        onBack={() => {
          setViewId(null)
          refresh()
        }}
        renderActions={(p, reload) => (
          <DecisionPanel
            permission={p}
            role={role}
            onDone={() => {
              reload()
              refresh()
            }}
          />
        )}
      />
    )
  }

  const filters = (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
      <label className="sd-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        Event
        <select className="sd-form-input" style={{ width: 'auto', minWidth: 180 }} value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}>
          <option value="">All events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>{ev.name}</option>
          ))}
        </select>
      </label>
      <label className="sd-form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        Request date
        <select className="sd-form-input" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="requested_desc">Most recent first</option>
          <option value="requested_asc">Oldest first</option>
        </select>
      </label>
    </div>
  )

  const pill = (p: PermissionItem) => (
    <div className="sd-permission-pill" key={p.id} onClick={() => setViewId(p.id)}>
      <span className="sd-permission-pill-title">
        {p.title}
        <span style={{ marginLeft: 12, fontSize: 12, fontWeight: 400, color: 'var(--sd-c-777777)' }}>
          {p.society?.name} · {p.typeLabel}{p.event ? ` · ${p.event.name}` : ''} · {fmtDate(p.dateFrom)}
          {p.dateTo !== p.dateFrom ? ` → ${fmtDate(p.dateTo)}` : ''}
          {(p.submittedAt || p.createdAt) ? ` · requested ${fmtDate((p.submittedAt || p.createdAt)!.slice(0, 10))}` : ''}
        </span>
        {!queueOnly && (
          <span style={{ marginLeft: 12, fontSize: 12, fontWeight: 400, color: p.status === 'REVISION_REQUIRED' || p.status === 'REJECTED' ? '#d97706' : 'var(--sd-c-777777)' }}>
            {statusLabel(p.status)}
          </span>
        )}
      </span>
      <ArrowRightCircleIcon />
    </div>
  )

  const waiting = level ? items.filter((p) => p.status === level.waitingOn) : []
  const inProgress = items.filter((p) => ['SUBMITTED', 'FACULTY_APPROVED', 'BUDGET_APPROVED'].includes(p.status) && p.status !== level?.waitingOn)
  const flagged = items.filter((p) => p.status === 'REVISION_REQUIRED')
  const done = items.filter((p) => ['CONFIRMED', 'REJECTED'].includes(p.status))

  return (
    <div className="sd-tab-content">
      {filters}
      {queueOnly ? (
        <>
          <div className="sd-permissions-header">
            <h2 className="sd-permissions-section-title">
              Awaiting {level?.label ?? 'your'} approval - {items.length}
            </h2>
          </div>
          <div className="sd-permission-list">
            {loading ? <p className="sd-empty-text">Loading…</p> : items.length === 0 ? (
              <p className="sd-empty-approvals-text">Nothing is waiting for your approval right now.</p>
            ) : items.map(pill)}
          </div>
        </>
      ) : (
        <>
          {[
            ['Awaiting my approval', waiting],
            ['With the next approver', inProgress],
            ['Flagged – with the society for changes', flagged],
            ['Approved / Rejected', done],
          ].map(([title, list]) => (
            <div key={title as string}>
              <div className="sd-permissions-header">
                <h2 className="sd-permissions-section-title">{title as string} - {(list as Array<PermissionItem>).length}</h2>
              </div>
              <div className="sd-permission-list">{(list as Array<PermissionItem>).map(pill)}</div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

/** Approve / Flag / Reject, shown only when this person is the one the permission is waiting on. */
function DecisionPanel({ permission, role, onDone }: { permission: any; role: ApiRole; onDone: () => void }) {
  const level = LEVEL[role]
  const [mode, setMode] = useState<null | 'flag' | 'reject'>(null)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  if (!level || permission.status !== level.waitingOn) {
    return <p className="sd-empty-approvals-text">This permission is not waiting for your approval.</p>
  }

  const decide = async (toStatus: string, text?: string) => {
    if (busy) return
    setBusy(true)
    try {
      await permissionApi.decide(permission.id, toStatus, text)
      toast.success(
        toStatus === level.approveTo ? 'Approved' : toStatus === 'REJECTED' ? 'Permission rejected' : 'Flagged – sent back to the General Secretary',
      )
      setMode(null)
      setComment('')
      onDone()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {mode && (
        <div style={{ marginBottom: 12 }}>
          <label className="sd-form-label" style={{ display: 'block', marginBottom: 6 }}>
            {mode === 'flag' ? 'What is wrong? The General Secretary will see this and fix it.' : 'Reason for rejection'}
          </label>
          <textarea
            className="sd-form-input sd-form-textarea"
            style={{ width: '100%' }}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write your feedback"
          />
        </div>
      )}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {!mode ? (
          <>
            <button className="sd-submit-btn" disabled={busy} onClick={() => decide(level.approveTo)}>
              Approve{role === 'DOSA' ? ' (Final)' : ''}
            </button>
            <button className="sd-outline-btn" onClick={() => setMode('flag')}>Flag</button>
            <button className="sd-outline-btn" style={{ color: '#dc2626', borderColor: '#dc2626' }} onClick={() => setMode('reject')}>Reject</button>
          </>
        ) : (
          <>
            <button
              className="sd-submit-btn"
              disabled={busy}
              onClick={() => {
                if (!comment.trim()) return toast.error('Please write your feedback first')
                decide(mode === 'flag' ? 'REVISION_REQUIRED' : 'REJECTED', comment.trim())
              }}
            >
              {mode === 'flag' ? 'Send back for changes' : 'Confirm rejection'}
            </button>
            <button className="sd-outline-btn" onClick={() => { setMode(null); setComment('') }}>Cancel</button>
          </>
        )}
      </div>
    </div>
  )
}

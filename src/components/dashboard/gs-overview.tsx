import { useEffect, useState } from 'react'
import type { PermissionItem, SocietyDetail } from '../../data/types'
import { errMsg, fmtDate, permissionApi } from '../../data/api'
import { statusLabel } from './permission-detail'
import { ArrowRightCircleIcon, UserIcon } from '../icons'

// Requests that are with an approver, or flagged and waiting for the General Secretary to fix them
const PENDING_STATUSES = 'SUBMITTED,FACULTY_APPROVED,BUDGET_APPROVED,REVISION_REQUIRED'

export function GSOverviewTab({
  data,
  onOpenPermission,
}: {
  data: SocietyDetail
  onOpenPermission?: (id: string) => void
}) {
  const societyId = data.societyId
  const [pending, setPending] = useState<Array<PermissionItem> | null>(null)
  const [error, setError] = useState<string | null>(null)

  // The society's real permission requests, from the same API the Permissions tab uses (the server applies
  // the role / society visibility rules). Refetched on every change of `data`, on a timer and on window focus,
  // so submissions, approvals, flags, rejections and forwards show up without a manual refresh.
  useEffect(() => {
    if (!societyId) return
    let cancelled = false
    const load = () =>
      permissionApi
        .list({ societyId, status: PENDING_STATUSES, sort: 'requested_desc', limit: 100 })
        .then((r) => {
          if (cancelled) return
          setPending(r.data)
          setError(null)
        })
        .catch((e) => !cancelled && setError(errMsg(e, 'Could not load pending permissions')))
    setPending(null)
    load()
    const id = window.setInterval(load, 20_000)
    window.addEventListener('focus', load)
    return () => {
      cancelled = true
      window.clearInterval(id)
      window.removeEventListener('focus', load)
    }
  }, [societyId, data])

  return (
    <div className="sd-tab-content">
      <h2 className="sd-page-title">Overview</h2>

      {/* Society Overview */}
      <div className="sd-card">
        <div className="sd-section-header">
          <UserIcon />
          <h3 className="sd-section-title">Society Overview</h3>
        </div>
        <div className="sd-profile-grid">
          <div className="sd-profile-row">
            <span className="sd-profile-label">Members</span>
            <span className="sd-profile-value">{data.memberCount}</span>
          </div>
          <div className="sd-profile-row">
            <span className="sd-profile-label">Active Room Booking</span>
            <span className="sd-profile-value">{data.activeRoomBooking}</span>
          </div>
          <div className="sd-profile-row">
            <span className="sd-profile-label">Night Intime Extension</span>
            <span className="sd-profile-value">{data.nightIntimeExtension}</span>
          </div>
        </div>
      </div>

      {/* My Profile */}
      <div className="sd-card">
        <div className="sd-section-header">
          <UserIcon />
          <h3 className="sd-section-title">My Profile</h3>
        </div>
        <div className="sd-profile-grid">
          <div className="sd-profile-row">
            <span className="sd-profile-label">My Role</span>
            <span className="sd-profile-value">{data.gsProfile.role}</span>
          </div>
          <div className="sd-profile-row">
            <span className="sd-profile-label">Joined on</span>
            <span className="sd-profile-value">{data.gsProfile.joinedOn}</span>
          </div>
          <div className="sd-profile-row">
            <span className="sd-profile-label">Night Intime Extension</span>
            <span className="sd-profile-value">{data.gsProfile.nightIntime}</span>
          </div>
        </div>
      </div>

      {/* Pending Approvals */}
      <h2 className="sd-page-title" style={{ marginTop: 8 }}>Pending Approvals</h2>
      {pending && pending.length > 0 ? (
        <div className="sd-permission-list">
          {pending.map((p) => (
            <div
              className="sd-permission-pill"
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => onOpenPermission?.(p.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onOpenPermission?.(p.id)
                }
              }}
            >
              <span className="sd-permission-pill-title">
                {p.title}
                <span style={{ marginLeft: 12, fontSize: 12, fontWeight: 400, color: 'var(--sd-c-777777)' }}>
                  {p.typeLabel}
                  {p.dateFrom ? ` · ${fmtDate(p.dateFrom)}` : ''}
                </span>
                <span
                  style={{
                    marginLeft: 12,
                    fontSize: 12,
                    fontWeight: 400,
                    color: p.status === 'REVISION_REQUIRED' ? '#d97706' : 'var(--sd-c-777777)',
                  }}
                >
                  {statusLabel(p.status)}
                </span>
              </span>
              <ArrowRightCircleIcon />
            </div>
          ))}
        </div>
      ) : (
        <div className="sd-empty-approvals">
          <p className="sd-empty-approvals-text">
            {error ?? (pending === null ? 'Loading…' : 'No pending approvals')}
          </p>
        </div>
      )}
    </div>
  )
}

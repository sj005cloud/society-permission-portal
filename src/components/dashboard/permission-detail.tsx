import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { errMsg, fmtDate, fmtTime, openDocument, openOfficialDocument, permissionApi, regenerateOfficialDocument } from '../../data/api'
import { getStoredAuth } from '../../data/auth'
import type { TimelineStep } from '../../data/types'
import { CheckCircleIcon, WarningIcon } from '../icons'

const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Draft – not submitted yet',
  SUBMITTED: 'Waiting for Faculty President',
  FACULTY_APPROVED: 'Waiting for ADOSA',
  BUDGET_APPROVED: 'Waiting for DOSA',
  CONFIRMED: 'Approved',
  REJECTED: 'Rejected',
  REVISION_REQUIRED: 'Flagged – changes needed',
}

export const statusLabel = (s: string) => STATUS_LABEL[s] ?? s

export function Timeline({ steps }: { steps: Array<TimelineStep> }) {
  return (
    <div className="sd-timeline-container">
      {steps.map((step, idx) => {
        const isCompleted = step.status === 'completed'
        const isNextFlagged = steps[idx + 1]?.status === 'flagged'
        return (
          <div key={idx} className={`sd-timeline-step ${step.status}`}>
            <div className="sd-timeline-indicator">
              <div className={`sd-timeline-dot ${step.status}`} />
              {idx < steps.length - 1 && (
                <div className={`sd-timeline-line ${isNextFlagged ? 'flagged' : isCompleted ? 'completed' : ''}`} />
              )}
            </div>
            <div className="sd-timeline-content">
              <div className="sd-timeline-label">{step.label}</div>
              <div className="sd-timeline-date">{step.date}</div>
              <div className="sd-timeline-subtext">{step.subtext}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const DETAIL_LABELS: Record<string, string> = {
  purpose: 'Purpose',
  extendedIntime: 'Extended Intime',
  totalMembers: 'Total Members',
  entity: 'Entity',
  location: 'Desk Location',
}

/**
 * Read-only view of one permission: details, feedback from the approvers and the approval timeline.
 * `renderActions` lets each role add its own buttons (edit/resubmit for GS, approve/flag/reject for faculty).
 */
export function PermissionDetailView({
  id,
  onBack,
  renderActions,
  reloadToken = 0,
}: {
  id: string
  onBack: () => void
  renderActions?: (detail: any, reload: () => void) => React.ReactNode
  reloadToken?: number
}) {
  const [detail, setDetail] = useState<any>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    permissionApi
      .detail(id)
      .then((d) => !cancelled && setDetail(d))
      .catch((e) => {
        toast.error(errMsg(e))
        onBack()
      })
    return () => {
      cancelled = true
    }
  }, [id, tick, reloadToken])

  if (!detail) {
    return (
      <div className="sd-tab-content">
        <p className="sd-empty-text">Loading…</p>
      </div>
    )
  }

  const d = detail.details || {}
  const room = detail.roomBooking?.room
  const flagged = detail.status === 'REVISION_REQUIRED'
  const rejected = detail.status === 'REJECTED'

  return (
    <div className="sd-tab-content">
      <div className="sd-create-event-header">
        <h2 className="sd-create-event-title">{detail.title}</h2>
        <button className="sd-outline-btn" onClick={onBack}>Back</button>
      </div>

      <div className="sd-card">
        <div className="sd-event-info-grid" style={{ width: '100%' }}>
          {detail.society && (
            <div className="sd-detail-row">
              <span className="sd-detail-label">Society</span>
              <span className="sd-detail-value">{detail.society.name}</span>
            </div>
          )}
          <div className="sd-detail-row">
            <span className="sd-detail-label">Permission Type</span>
            <span className="sd-detail-value">{detail.typeLabel}</span>
          </div>
          {detail.event && (
            <div className="sd-detail-row">
              <span className="sd-detail-label">Event</span>
              <span className="sd-detail-value">{detail.event.name}</span>
            </div>
          )}
          {room && (
            <div className="sd-detail-row">
              <span className="sd-detail-label">Room</span>
              <span className="sd-detail-value">{room.building} - {room.name}</span>
            </div>
          )}
          {!room && detail.venue && (
            <div className="sd-detail-row">
              <span className="sd-detail-label">Venue</span>
              <span className="sd-detail-value">{detail.venue}</span>
            </div>
          )}
          <div className="sd-detail-row">
            <span className="sd-detail-label">From</span>
            <span className="sd-detail-value">{fmtDate(detail.dateFrom)} {fmtTime(detail.timeFrom)}</span>
          </div>
          <div className="sd-detail-row">
            <span className="sd-detail-label">To</span>
            <span className="sd-detail-value">{fmtDate(detail.dateTo)} {fmtTime(detail.timeTo)}</span>
          </div>
          {Object.entries(DETAIL_LABELS).map(([k, label]) =>
            d[k] ? (
              <div className="sd-detail-row" key={k}>
                <span className="sd-detail-label">{label}</span>
                <span className="sd-detail-value">{String(d[k])}</span>
              </div>
            ) : null,
          )}
          {d.maleMemberNames?.length > 0 && (
            <div className="sd-detail-row sd-detail-row-wide">
              <span className="sd-detail-label">Male Members</span>
              <span className="sd-detail-value">{d.maleMemberNames.join(', ')}</span>
            </div>
          )}
          {d.femaleMemberNames?.length > 0 && (
            <div className="sd-detail-row sd-detail-row-wide">
              <span className="sd-detail-label">Female Members</span>
              <span className="sd-detail-value">{d.femaleMemberNames.join(', ')}</span>
            </div>
          )}
          {detail.documentUrl && (
            <div className="sd-detail-row">
              <span className="sd-detail-label">Document</span>
              <span className="sd-detail-value">
                <button
                  className="sd-outline-btn"
                  style={{ padding: '4px 12px' }}
                  onClick={() => openDocument(detail.documentUrl).catch((e) => toast.error(errMsg(e)))}
                >
                  View
                </button>
              </span>
            </div>
          )}
          {detail.feedback && (flagged || rejected) && (
            <div className="sd-detail-row sd-detail-row-wide">
              <span className="sd-detail-label">{rejected ? 'Reason for Rejection' : 'What needs to change'}</span>
              <span className="sd-detail-value">{detail.feedback}</span>
            </div>
          )}
          <div className="sd-detail-row">
            <span className="sd-detail-label">Approval Status</span>
            <span className="sd-detail-value sd-approval-status">
              {detail.status === 'CONFIRMED' ? (
                <><CheckCircleIcon /> Approved</>
              ) : flagged || rejected ? (
                <><WarningIcon /> <span style={{ color: rejected ? '#ef4444' : '#fbbf24' }}>{statusLabel(detail.status)}</span></>
              ) : (
                statusLabel(detail.status)
              )}
            </span>
          </div>
        </div>

        {detail.status === 'CONFIRMED' && <OfficialDocumentRow detail={detail} onChanged={() => setTick((n) => n + 1)} />}

        <Timeline steps={(detail.timeline || []).map((t: any) => ({ ...t, date: t.date === 'TBD' ? 'TBD' : fmtDate(t.date) }))} />

        {renderActions && (
          <div style={{ marginTop: 20 }}>{renderActions(detail, () => setTick((n) => n + 1))}</div>
        )}
      </div>
    </div>
  )
}

/**
 * Official permission PDF, generated by the backend after final DOSA approval.
 * The backend decides who may open it (the society's GS and Faculty President, ADOSA, DOSA);
 * `officialDocument` is only sent to those people, so this row only renders for them.
 */
function OfficialDocumentRow({ detail, onChanged }: { detail: any; onChanged: () => void }) {
  const doc = detail.officialDocument
  const [busy, setBusy] = useState(false)
  if (!doc) return null
  const apiRole = getStoredAuth()?.apiRole
  const canRegenerate = apiRole === 'ADOSA' || apiRole === 'DOSA'
  const open = (download: boolean) => openOfficialDocument(detail.id, download).catch((e) => toast.error(errMsg(e)))
  const regenerate = async () => {
    setBusy(true)
    try {
      await regenerateOfficialDocument(detail.id)
      toast.success('Official document regenerated')
      onChanged()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="sd-detail-row sd-detail-row-wide" style={{ marginTop: 12 }}>
      <span className="sd-detail-label">Official Permission Document</span>
      <span className="sd-detail-value" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {doc.available ? (
          <>
            <button type="button" className="sd-outline-btn" style={{ padding: '4px 12px' }} onClick={() => open(false)}>View PDF</button>
            <button type="button" className="sd-outline-btn" style={{ padding: '4px 12px' }} onClick={() => open(true)}>Download</button>
          </>
        ) : (
          <span style={{ color: '#d97706' }}>{doc.error ? `Could not be generated: ${doc.error}` : 'Being prepared…'}</span>
        )}
        {canRegenerate && (!doc.available || doc.error) && (
          <button type="button" className="sd-outline-btn" style={{ padding: '4px 12px' }} disabled={busy} onClick={regenerate}>
            {busy ? 'Regenerating…' : 'Regenerate'}
          </button>
        )}
      </span>
    </div>
  )
}

import { useState } from 'react'
import { toast } from 'sonner'
import { errMsg, eventApi, uploadFile } from '../../data/api'
import type { SocietyDetail, GSEventInfo } from '../../data/types'
import {
  PlusCircleIcon,
  RadioIcon,
  WarningIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CheckCircleIcon,
  UploadIcon,
} from '../icons'

export function GSEventsTab({ data, onChanged }: { data: SocietyDetail; onChanged?: () => void }) {
  const [expandedCategory, setExpandedCategory] = useState<string | null>('ongoing')
  const [isCreatingEvent, setIsCreatingEvent] = useState(false)
  // set while editing a draft / flagged event (the same form is reused)
  const [editing, setEditing] = useState<GSEventInfo | null>(null)
  const [busy, setBusy] = useState(false)

  const closeForm = () => {
    setIsCreatingEvent(false)
    setEditing(null)
  }

  const submitEventForm = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const fd = new FormData(e.currentTarget)
    const val = (k: string) => String(fd.get(k) ?? '').trim()
    if (!val('name') || !val('dateFrom') || !val('dateTo')) {
      toast.error('Event name, start date and end date are required')
      return
    }
    setBusy(true)
    try {
      const logo = fd.get('logo') as File | null
      const doc = fd.get('document') as File | null
      const body: Record<string, unknown> = {
        name: val('name'),
        category: val('category') || null,
        dateFrom: val('dateFrom'),
        dateTo: val('dateTo'),
        timeTo: val('timeTo') || null,
        description: val('description') || null,
        tentativeBudget: val('budget') || null,
        expectedParticipation: val('participation') || null,
      }
      if (logo && logo.size > 0) body.logoFileId = await uploadFile(logo)
      if (doc && doc.size > 0) body.documentFileId = await uploadFile(doc)

      let eventId = editing?.id
      if (editing) {
        await eventApi.update(editing.id, body)
      } else {
        const created = await eventApi.create({ societyId: data.societyId, ...body })
        eventId = created.id
      }
      await eventApi.submit(eventId!)
      toast.success('Event Submitted to Faculty President!')
      closeForm()
      onChanged?.()
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const sendDraft = async (event: GSEventInfo) => {
    try {
      await eventApi.submit(event.id)
      toast.success('Event Submitted to Faculty President!')
      onChanged?.()
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  const recreate = async (event: GSEventInfo) => {
    try {
      await eventApi.recreate(event.id)
      toast.success('A new draft was created from the rejected event')
      onChanged?.()
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  const ongoingEvents = data.gsEvents.filter((e) => e.category === 'ongoing')
  const futureEvents = data.gsEvents.filter((e) => e.category === 'future')
  const pastEvents = data.gsEvents.filter((e) => e.category === 'past')

  const toggleCategory = (cat: string) => {
    setExpandedCategory(expandedCategory === cat ? null : cat)
  }

  // Find if there's a flagged future event to show in header
  const flaggedFutureEvent = futureEvents.find((e) => e.approvalStatus === 'Flagged')

  const renderEventDetails = (event: GSEventInfo) => (
    <div key={event.id} className="sd-accordion-body">
      <div className="sd-event-detail-header">
        <h4 className="sd-event-detail-title">{event.name.toUpperCase()}</h4>
      </div>
      <div className="sd-event-detail-content">
        {/* Left side logo (placeholder) */}
        <div className="sd-event-logo-col">
          {event.logoUrl ? (
             <div className="sd-event-logo-placeholder" style={{ backgroundImage: `url(${event.logoUrl})` }}>
               {/* Use background image or img tag, here we use a stylized block for now */}
               <span style={{ fontSize: 24, fontWeight: 800, color: '#ef4444' }}>{'{'}{event.name.split(' ')[0]}{'}'}</span>
             </div>
          ) : (
            <div className="sd-event-logo-placeholder">NO LOGO</div>
          )}
        </div>
        
        {/* Right side details */}
        <div className="sd-event-info-grid">
          <div className="sd-detail-row">
            <span className="sd-detail-label">Start Date</span>
            <span className="sd-detail-value">{event.startDate}</span>
          </div>
          <div className="sd-detail-row">
            <span className="sd-detail-label">End Date</span>
            <span className="sd-detail-value">{event.endDate}</span>
          </div>
          <div className="sd-detail-row">
            <span className="sd-detail-label">Expected Participation</span>
            <span className="sd-detail-value">{event.expectedParticipation}</span>
          </div>
          <div className="sd-detail-row sd-detail-row-wide">
            <span className="sd-detail-label">Description</span>
            <span className="sd-detail-value">{event.description}</span>
          </div>
          {event.feedback && (event.approvalStatus === 'Flagged' || event.approvalStatus === 'Rejected') && (
            <div className="sd-detail-row sd-detail-row-wide">
              <span className="sd-detail-label">{event.approvalStatus === 'Rejected' ? 'Reason for Rejection' : 'What needs to change'}</span>
              <span className="sd-detail-value">{event.feedback}</span>
            </div>
          )}
          <div className="sd-detail-row">
            <span className="sd-detail-label">Approval Status</span>
            <span className="sd-detail-value sd-approval-status">
              {event.approvalStatus === 'Approved' ? (
                <><CheckCircleIcon /> {event.approvalStatus}</>
              ) : event.approvalStatus === 'Flagged' ? (
                <><WarningIcon /> <span style={{ color: '#fbbf24' }}>Flagged - Discussion Required</span></>
              ) : event.approvalStatus === 'Rejected' ? (
                <><WarningIcon /> <span style={{ color: '#ef4444' }}>Rejected</span></>
              ) : (
                <>{event.approvalStatus}</>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="sd-timeline-container">
        {event.timeline.map((step, idx) => {
          const isCompleted = step.status === 'completed'
          const nextStep = event.timeline[idx + 1]
          const isNextFlagged = nextStep?.status === 'flagged'

          return (
            <div key={idx} className={`sd-timeline-step ${step.status}`}>
              <div className="sd-timeline-indicator">
                <div className={`sd-timeline-dot ${step.status}`} />
                {idx < event.timeline.length - 1 && (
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

      {(event.status === 'REVISION_REQUIRED' || event.status === 'DRAFT' || event.status === 'REJECTED') && (
        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          {event.status === 'DRAFT' && (
            <button className="sd-submit-btn" onClick={() => sendDraft(event)}>Submit to Faculty President</button>
          )}
          {(event.status === 'REVISION_REQUIRED' || event.status === 'DRAFT') && (
            <button className="sd-outline-btn" onClick={() => { setEditing(event); setIsCreatingEvent(true) }}>
              {event.status === 'REVISION_REQUIRED' ? 'Edit & Resubmit' : 'Edit'}
            </button>
          )}
          {event.status === 'REJECTED' && (
            <button className="sd-outline-btn" onClick={() => recreate(event)}>Create New Request</button>
          )}
        </div>
      )}
    </div>
  )

  if (isCreatingEvent) {
    return (
      <div className="sd-tab-content">
        <div className="sd-create-event-header">
          <h2 className="sd-create-event-title">{editing ? 'Edit Event' : 'Create Event'}</h2>
          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="sd-outline-btn" onClick={closeForm}>Cancel</button>
            <button type="submit" form="sd-event-form" className="sd-submit-btn" disabled={busy}>
              {busy ? 'Submitting…' : editing?.status === 'REVISION_REQUIRED' ? 'Resubmit to Faculty President' : 'Submit to Faculty President'}
            </button>
          </div>
        </div>

        {editing?.feedback && (
          <div className="sd-card" style={{ marginBottom: 16 }}>
            <strong>What needs to change: </strong>{editing.feedback}
          </div>
        )}

        <form id="sd-event-form" className="sd-create-event-form" onSubmit={submitEventForm}>
          <div className="sd-form-row">
            <label className="sd-form-label">Event Name</label>
            <input type="text" name="name" defaultValue={editing?.name} className="sd-form-input" placeholder="Text Box" />
          </div>
          
          <div className="sd-form-row">
            <label className="sd-form-label">Event Category</label>
            <select name="category" className="sd-form-input" defaultValue={editing?.eventCategory ?? ''}>
              <option value="" disabled>Dropdown - Speaker Session, Workshop, Carnival, Hackathon, Case Competition, Others</option>
              <option value="speaker">Speaker Session</option>
              <option value="workshop">Workshop</option>
              <option value="carnival">Carnival</option>
              <option value="hackathon">Hackathon</option>
              <option value="case_competition">Case Competition</option>
              <option value="others">Others</option>
            </select>
          </div>

          <div className="sd-form-row">
            <label className="sd-form-label">Event Logo</label>
            <label className="sd-form-upload">
              <UploadIcon />
              <span>Upload Event Logo</span>
              <input type="file" name="logo" accept="image/*" />
            </label>
          </div>

          <div className="sd-form-row">
            <label className="sd-form-label">Event Start Date</label>
            <input type="text" name="dateFrom" defaultValue={editing?.rawStartDate} className="sd-form-input" placeholder="Select from Calendar" onFocus={(e) => e.target.type = 'date'} onBlur={(e) => { if (!e.target.value) e.target.type = 'text' }} />
          </div>

          <div className="sd-form-row">
            <label className="sd-form-label">Event End Date</label>
            <input type="text" name="dateTo" defaultValue={editing?.rawEndDate} className="sd-form-input" placeholder="Select from Calendar" onFocus={(e) => e.target.type = 'date'} onBlur={(e) => { if (!e.target.value) e.target.type = 'text' }} />
          </div>
          
          <div className="sd-form-row">
            <label className="sd-form-label">Event End Time</label>
            <input type="text" name="timeTo" defaultValue={editing?.rawEndTime ?? undefined} className="sd-form-input" placeholder="Select from Calendar" onFocus={(e) => e.target.type = 'time'} onBlur={(e) => { if (!e.target.value) e.target.type = 'text' }} />
          </div>

          <div className="sd-form-row textarea-row">
            <label className="sd-form-label" style={{ marginTop: '12px' }}>Event Description</label>
            <textarea name="description" defaultValue={editing?.description} className="sd-form-input sd-form-textarea" placeholder="Paragraph" />
          </div>

          <div className="sd-form-row">
            <label className="sd-form-label">Budget Requirement</label>
            <input type="number" min="0" name="budget" defaultValue={editing?.budget ?? undefined} className="sd-form-input" placeholder="Add Amount" />
          </div>

          <div className="sd-form-row">
            <label className="sd-form-label">Expected Participation</label>
            <input type="number" min="0" name="participation" defaultValue={editing?.expectedParticipation || undefined} className="sd-form-input" placeholder="No. of Participants" />
          </div>

          <div className="sd-form-row">
            <label className="sd-form-label">Documents</label>
            <label className="sd-form-upload">
              <UploadIcon />
              <span>Upload Document</span>
              <input type="file" name="document" accept=".pdf,.doc,.docx" />
            </label>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="sd-tab-content">
      <div className="sd-tab-header">
        <h2 className="sd-page-title">Events</h2>
        <button className="sd-action-btn" onClick={() => setIsCreatingEvent(true)}>
          <PlusCircleIcon />
          <span>Create Event</span>
        </button>
      </div>

      <div className="sd-accordion-container">
        {/* Ongoing Events */}
        <div className={`sd-accordion-item ${expandedCategory === 'ongoing' ? 'expanded' : ''}`}>
          <div className="sd-accordion-header" onClick={() => toggleCategory('ongoing')}>
            <div className="sd-accordion-title">
              <RadioIcon color="#ef4444" />
              <span>Ongoing Events</span>
              <span className="sd-accordion-count">({ongoingEvents.length})</span>
            </div>
            {expandedCategory === 'ongoing' ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </div>
          {expandedCategory === 'ongoing' && ongoingEvents.map(renderEventDetails)}
        </div>

        {/* Future Events */}
        <div className={`sd-accordion-item ${expandedCategory === 'future' ? 'expanded' : ''}`}>
          <div className="sd-accordion-header" onClick={() => toggleCategory('future')}>
            <div className="sd-accordion-title">
              <span>Future Events</span>
              {expandedCategory !== 'future' && flaggedFutureEvent ? (
                <div className="sd-accordion-flag">
                  <WarningIcon />
                  <span>{flaggedFutureEvent.flagReason}</span>
                </div>
              ) : (
                <span className="sd-accordion-count">{futureEvents.length}</span>
              )}
            </div>
            {expandedCategory === 'future' ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </div>
          {expandedCategory === 'future' && futureEvents.map(renderEventDetails)}
        </div>

        {/* Past Events */}
        <div className={`sd-accordion-item ${expandedCategory === 'past' ? 'expanded' : ''}`}>
          <div className="sd-accordion-header" onClick={() => toggleCategory('past')}>
            <div className="sd-accordion-title">
              <span>Past Events</span>
              <span className="sd-accordion-count">{pastEvents.length}</span>
            </div>
            {expandedCategory === 'past' ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </div>
          {expandedCategory === 'past' && pastEvents.map(renderEventDetails)}
        </div>
      </div>
    </div>
  )
}

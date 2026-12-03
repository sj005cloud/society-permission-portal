import type { SocietyDetail } from '../../data/types'
import { CalendarIcon } from '../icons'

export function MemberEventsTab({ data }: { data: SocietyDetail }) {
  return (
    <div className="sd-tab-content">
      <h2 className="sd-page-title">All Upcoming Events</h2>
      {data.events.map((evt) => (
        <div key={evt.id} className="sd-card">
          <div className="sd-section-header">
            <CalendarIcon />
            <h3 className="sd-section-title">{evt.name}</h3>
          </div>
          <div className="sd-detail-grid">
            <div className="sd-detail-row">
              <span className="sd-detail-label">Start Date</span>
              <span className="sd-detail-value">{evt.startDate}</span>
            </div>
            <div className="sd-detail-row">
              <span className="sd-detail-label">End Date</span>
              <span className="sd-detail-value">{evt.endDate}</span>
            </div>
            <div className="sd-detail-row">
              <span className="sd-detail-label">Venue</span>
              <span className="sd-detail-value">{evt.venue}</span>
            </div>
            <div className="sd-detail-row sd-detail-row-wide">
              <span className="sd-detail-label">Description</span>
              <span className="sd-detail-value">{evt.description}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

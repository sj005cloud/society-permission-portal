import type { SocietyDetail } from '../../data/types'
import { UsersIcon, PlusCircleIcon } from '../icons'

export function TeamInfoTab({ data, onAddMember }: { data: SocietyDetail; onAddMember?: () => void }) {
  const faculty = data.leadership.filter((l) => l.role.startsWith('Faculty'))
  const generalSecs = data.leadership.filter((l) => l.role === 'General Secretary')
  const heads = data.leadership.filter(
    (l) => !l.role.startsWith('Faculty') && l.role !== 'General Secretary',
  )

  return (
    <div className="sd-tab-content">
      <div className="sd-tab-header">
        <h2 className="sd-page-title">Society Overview</h2>
        <button className="sd-action-btn" onClick={onAddMember}>
          <PlusCircleIcon />
          <span>Add Member</span>
        </button>
      </div>

      <div className="sd-card">
        <p className="sd-member-count">
          <strong>Total Member Count</strong>
          <span className="sd-count-badge">{data.memberCount}</span>
        </p>

        {/* Executive Board */}
        <div className="sd-team-section">
          <div className="sd-team-section-header">
            <UsersIcon />
            <h3 className="sd-section-title">Executive Board</h3>
          </div>

          <div className="sd-leader-row sd-leader-row-2">
            {faculty.map((f, i) => (
              <div key={i} className="sd-leader-card">
                <div className="sd-leader-avatar" />
                <div className="sd-leader-info">
                  <span className="sd-leader-role">{f.role}</span>
                  <span className="sd-leader-name">{f.name}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="sd-leader-row sd-leader-row-3">
            {generalSecs.map((g, i) => (
              <div key={i} className="sd-leader-card">
                <div className="sd-leader-avatar" />
                <div className="sd-leader-info">
                  <span className="sd-leader-role">{g.role}</span>
                  <span className="sd-leader-name">{g.name}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="sd-leader-row sd-leader-row-4">
            {heads.map((h, i) => (
              <div key={i} className="sd-leader-card">
                <div className="sd-leader-avatar" />
                <div className="sd-leader-info">
                  <span className="sd-leader-role">{h.role}</span>
                  <span className="sd-leader-name">{h.name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Executive Committee */}
        <div className="sd-team-section">
          <div className="sd-team-section-header">
            <UsersIcon />
            <h3 className="sd-section-title">Executive Committee</h3>
          </div>
          <p className="sd-team-none">None</p>
        </div>

        {/* Core */}
        <div className="sd-team-section">
          <div className="sd-team-section-header">
            <UsersIcon />
            <h3 className="sd-section-title">Core</h3>
          </div>
          <div className="sd-leader-row sd-leader-row-4">
            {data.coreMembers.map((m, i) => (
              <div key={i} className="sd-leader-card">
                <div className="sd-leader-avatar" />
                <div className="sd-leader-info">
                  <span className="sd-leader-role">{m.role}</span>
                  <span className="sd-leader-name">{m.name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Members */}
        <div className="sd-team-section">
          <div className="sd-team-section-header">
            <UsersIcon />
            <h3 className="sd-section-title">Members</h3>
          </div>
          <div className="sd-leader-row sd-leader-row-4">
            {data.regularMembers.map((m, i) => (
              <div key={i} className="sd-leader-card">
                <div className="sd-leader-avatar" />
                <div className="sd-leader-info">
                  <span className="sd-leader-role">{m.role}</span>
                  <span className="sd-leader-name">{m.name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

import type { SocietyDetail } from '../../data/types'
import { UserIcon, UsersIcon, XCircleIcon } from '../icons'

export function MemberOverviewTab({
  data,
  onLeave,
}: {
  data: SocietyDetail
  onLeave?: () => void
}) {
  const faculty = data.leadership.filter((l) => l.role.startsWith('Faculty'))
  const generalSecs = data.leadership.filter((l) => l.role === 'General Secretary')
  const heads = data.leadership.filter(
    (l) => !l.role.startsWith('Faculty') && l.role !== 'General Secretary',
  )

  return (
    <div className="sd-tab-content">
      <div className="sd-tab-header">
        <h2 className="sd-page-title">Society Overview</h2>
        <button className="sd-leave-btn" onClick={onLeave}>
          <XCircleIcon />
          <span>Leave Society</span>
        </button>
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
            <span className="sd-profile-value">{data.memberProfile.role}</span>
          </div>
          <div className="sd-profile-row">
            <span className="sd-profile-label">Joined on</span>
            <span className="sd-profile-value">{data.memberProfile.joinedOn}</span>
          </div>
          <div className="sd-profile-row">
            <span className="sd-profile-label">Night Intime Extension</span>
            <span className="sd-profile-value">{data.memberProfile.nightIntime}</span>
          </div>
        </div>
      </div>

      {/* Leadership */}
      <div className="sd-card">
        <div className="sd-section-header">
          <UsersIcon />
          <h3 className="sd-section-title">Leadership</h3>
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
    </div>
  )
}

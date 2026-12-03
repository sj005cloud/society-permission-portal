import type { SocietyDetail } from '../../data/types'
import { UserIcon } from '../icons'

export function GSOverviewTab({ data }: { data: SocietyDetail }) {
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
      <div className="sd-empty-approvals">
        <p className="sd-empty-approvals-text">No pending approvals</p>
      </div>
    </div>
  )
}

import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState, useEffect } from 'react'

import { toast } from 'sonner'
import type { AuthUser, GSEventInfo, SocietyDetail, SocietyInfo, Tab } from '../data/types'
import { getStoredAuth, clearStoredAuth } from '../data/auth'
import { MEMBER_TABS, GS_TABS, FACULTY_TABS } from '../data/mock-data'
import { eventApi, errMsg, fetchSocieties, fetchSocietyDetail, adaptEvent, societyApi } from '../data/api'
import { BellIcon, RefreshIcon, GDGIcon, CCSIcon, PlusCircleIcon, ChevronLeftIcon, ChevronRightIcon } from '../components/icons'

// ─── Tab components ───
import { GSOverviewTab } from '../components/dashboard/gs-overview'
import { TeamInfoTab } from '../components/dashboard/gs-team-info'
import { GSEventsTab } from '../components/dashboard/gs-events'
import { MemberOverviewTab } from '../components/dashboard/member-overview'
import { MemberEventsTab } from '../components/dashboard/member-events'
import { PermissionsTab } from '../components/dashboard/permissions-tab'
import { FacultyDashboard } from '../components/dashboard/faculty-dashboard'

import '../styles/dashboard.css'

export const Route = createFileRoute('/')({ 
  validateSearch: (search: Record<string, unknown>): { tab: Tab; society: string | null } => {
    return {
      tab: (search.tab as Tab) || 'overview',
      society: (search.society as string) || null,
    }
  },
  component: StudentDashboard 
})

function StudentDashboard() {
  const router = useRouter()
  const navigate = useNavigate({ from: Route.fullPath })
  const { tab: activeTab, society: selectedSociety } = Route.useSearch()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [societies, setSocieties] = useState<Array<SocietyInfo>>([])
  const [societyData, setSocietyData] = useState<SocietyDetail | null>(null)
  const [miniEvents, setMiniEvents] = useState<Array<{ ev: GSEventInfo; abbr: string }>>([])
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((k) => k + 1)

  const isFaculty = user?.role === 'faculty'

  // Load the societies this user belongs to / oversees
  useEffect(() => {
    if (!user) return
    fetchSocieties()
      .then(setSocieties)
      .catch((e) => toast.error(errMsg(e, 'Could not load societies')))
  }, [user, reloadKey])

  // Students / GSs always have a society selected (first one by default); faculty default to "all"
  useEffect(() => {
    if (user && !isFaculty && !selectedSociety && societies.length > 0) {
      navigate({ search: { tab: activeTab, society: societies[0].id }, replace: true })
    }
  }, [user, isFaculty, selectedSociety, societies, navigate, activeTab])

  // Keep the tab valid for the kind of user
  useEffect(() => {
    if (!user) return
    const valid = (isFaculty ? FACULTY_TABS : user.role === 'gen_sec' ? GS_TABS : MEMBER_TABS).map((t) => t.id)
    if (!valid.includes(activeTab)) {
      navigate({ search: (prev) => ({ ...prev, tab: valid[0] }), replace: true })
    }
  }, [user, isFaculty, activeTab, navigate])

  // Selected society's data
  useEffect(() => {
    if (!user || isFaculty || !selectedSociety) return
    let cancelled = false
    fetchSocietyDetail(selectedSociety)
      .then((d) => !cancelled && setSocietyData(d))
      .catch((e) => {
        if (!cancelled) {
          setSocietyData(null)
          toast.error(errMsg(e, 'Could not load society'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [user, isFaculty, selectedSociety, reloadKey])

  // Sidebar "Permissions" mini timelines: latest events across my societies
  useEffect(() => {
    if (!user || isFaculty || societies.length === 0) return
    eventApi
      .list({ limit: 20 })
      .then((r) => {
        const today = new Date().toISOString().slice(0, 10)
        setMiniEvents(
          r.data
            .filter((e) => e.status !== 'CONFIRMED' || e.dateTo >= today)
            .slice(0, 4)
            .map((e) => ({
              ev: adaptEvent(e),
              abbr: societies.find((x) => x.id === e.societyId)?.abbreviation ?? '',
            })),
        )
      })
      .catch(() => {})
  }, [user, isFaculty, societies, reloadKey])

  useEffect(() => {
    const auth = getStoredAuth()
    if (!auth) {
      navigate({ to: '/login' })
      return
    }
    setUser(auth)
  }, [])

  const handleLogout = () => {
    clearStoredAuth()
    navigate({ to: '/login' })
  }

  if (!user) return null

  // Being a General Secretary is per society: a GS of one society is a plain member of another
  const isGS = !isFaculty && (societyData?.myMembershipRole ? societyData.myMembershipRole === 'GENERAL_SECRETARY' : user.role === 'gen_sec')
  const tabs = isFaculty ? FACULTY_TABS : isGS ? GS_TABS : MEMBER_TABS

  const handleLeave = async () => {
    if (!selectedSociety || !window.confirm('Leave this society?')) return
    try {
      await societyApi.leave(selectedSociety)
      toast.success('You have left the society')
      navigate({ search: { tab: 'overview', society: null } })
      setSocietyData(null)
      reload()
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  const handleAddMember = async () => {
    const email = window.prompt('Email of the student to add to your society')
    if (!email || !selectedSociety) return
    try {
      await societyApi.addMember(selectedSociety, email.trim())
      toast.success('Member added')
      reload()
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  return (
    <div className="sd-root">
      {/* ─── Navbar ─── */}
      <nav className="sd-navbar">
        <div className="sd-navbar-left">
          <div className="sd-ti-logo"><span>ti</span></div>
        </div>

        <div className="sd-navbar-center">
          <div className="sd-nav-arrows">
            <button className="sd-nav-arrow-btn" onClick={() => router.history.back()}><ChevronLeftIcon /></button>
            <button className="sd-nav-arrow-btn" onClick={() => router.history.forward()}><ChevronRightIcon /></button>
          </div>
          <div className="sd-tab-bar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={`sd-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => navigate({ search: (prev) => ({ ...prev, tab: tab.id }) })}
              >
                {activeTab === tab.id && <span className="sd-tab-dot">●</span>}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sd-navbar-right">
          <button className="sd-icon-btn sd-bell-btn">
            <BellIcon />
            <span className="sd-bell-badge" />
          </button>
          <button className="sd-icon-btn" onClick={handleLogout} title="Logout">
            <RefreshIcon />
          </button>
          <div className="sd-user-section">
            <img src={user.avatar} alt="Avatar" className="sd-user-avatar" />
            <div className="sd-user-info">
              <span className="sd-user-name">Hi, {user.shortName}</span>
              <span className="sd-user-email">{user.email}</span>
            </div>
          </div>
        </div>
      </nav>

      {/* ─── Content ─── */}
      <div className="sd-content">
        <aside className="sd-sidebar-area">
          <div className="sd-sidebar">
            <h3 className="sd-sidebar-title">My Societies</h3>
            <div className="sd-society-list">
              {societies.map((soc) => (
                <button
                  key={soc.id}
                  className={`sd-society-item ${selectedSociety === soc.id ? 'selected' : ''}`}
                  onClick={() => {
                    // faculty: clicking the selected society again clears the filter (back to "all")
                    if (isFaculty && selectedSociety === soc.id) navigate({ search: (p) => ({ ...p, society: null }) })
                    else navigate({ search: { tab: isFaculty ? activeTab : 'overview', society: soc.id } })
                  }}
                >
                  <span className="sd-society-icon">
                    {soc.abbreviation === 'GDG' ? <GDGIcon size={18} /> : <CCSIcon size={18} />}
                  </span>
                  <span className="sd-society-name">{soc.name}</span>
                </button>
              ))}
            </div>
            {!isFaculty && (
              <button className="sd-join-btn">
                <span className="sd-join-icon"><PlusCircleIcon /></span>
                <span>Join Society</span>
              </button>
            )}
          </div>

          {!isFaculty && (
            <div className="sd-sidebar sd-permissions-sidebar">
              <h3 className="sd-sidebar-title">Permissions</h3>
              <div className="sd-mini-perms-list">
                {miniEvents.map(({ ev, abbr }) => {
                  const done = ev.timeline.filter((t) => t.status === 'completed').length
                  return (
                    <div className="sd-mini-perm" key={ev.id}>
                      <div className="sd-mini-perm-header">
                        <span className="sd-mini-perm-icon">
                          {abbr === 'GDG' ? <GDGIcon size={16} /> : <CCSIcon size={16} />}
                        </span>
                        <span className="sd-mini-perm-name">{ev.name}</span>
                        <span className="sd-mini-perm-count">{done}/{ev.timeline.length}</span>
                      </div>
                      <div className="sd-mini-timeline">
                        {ev.timeline.map((step, i) => {
                          const cls = step.status === 'completed' || step.status === 'flagged' ? step.status : ''
                          return (
                            <span key={i} style={{ display: 'contents' }}>
                              {i > 0 && <div className={`sd-mini-timeline-line ${cls}`} />}
                              <div className={`sd-mini-timeline-dot ${cls}`} />
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </aside>

        <main className="sd-main">
          {isFaculty ? (
            <FacultyDashboard tab={activeTab} societyId={selectedSociety} role={user.apiRole!} />
          ) : !selectedSociety || !societyData ? (
            <div className="sd-empty-state">
              <p className="sd-empty-text">
                {societies.length === 0 ? 'You are not part of any society yet' : selectedSociety ? 'Loading…' : 'Select Society to view'}
              </p>
            </div>
          ) : isGS ? (
            // ─── GS Views ───
            activeTab === 'overview' ? (
              <GSOverviewTab data={societyData} />
            ) : activeTab === 'team-info' ? (
              <TeamInfoTab data={societyData} onAddMember={handleAddMember} />
            ) : activeTab === 'events' ? (
              <GSEventsTab data={societyData} onChanged={reload} />
            ) : (
              <PermissionsTab data={societyData} canCreate onChanged={reload} />
            )
          ) : (
            // ─── Member Views ───
            activeTab === 'overview' ? (
              <MemberOverviewTab data={societyData} onLeave={handleLeave} />
            ) : activeTab === 'upcoming-events' ? (
              <MemberEventsTab data={societyData} />
            ) : (
              <PermissionsTab data={societyData} onChanged={reload} />
            )
          )}
        </main>
      </div>
    </div>
  )
}

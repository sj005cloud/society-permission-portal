import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import type { AuthUser, GSEventInfo, SocietyDetail, SocietyInfo, Tab } from '../data/types'
import { clearStoredAuth, getStoredAuth } from '../data/auth'
import { FACULTY_TABS, GS_TABS, MEMBER_TABS } from '../data/mock-data'
import {
  adaptEvent,
  assetSrc,
  errMsg,
  eventApi,
  fetchSocieties,
  fetchSocietyDetail,
  fetchSocietyTeam,
  notificationApi,
  societyApi,
} from '../data/api'
import {
  BellIcon,
  CCSIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GDGIcon,
  LogoutIcon,
  PlusCircleIcon,
} from '../components/icons'

// ─── Tab components ───
import { GSOverviewTab } from '../components/dashboard/gs-overview'
import { SocietyInfoTab } from '../components/dashboard/society-info'
import { GSEventsTab } from '../components/dashboard/gs-events'
import { MemberOverviewTab } from '../components/dashboard/member-overview'
import { MemberEventsTab } from '../components/dashboard/member-events'
import { PermissionsTab } from '../components/dashboard/permissions-tab'
import { FacultyDashboard } from '../components/dashboard/faculty-dashboard'
import { PermissionDetailView } from '../components/dashboard/permission-detail'
import { AddPersonDialog } from '../components/dashboard/add-person-dialog'
import { DashboardThemeToggle } from '../components/my/mode-toggle'

import '../styles/dashboard.css'

type Search = { tab?: Tab; society?: string | null; permission?: string }

// Only keys present in the URL are returned: if the validated search differed from the URL,
// the router would redirect to a canonical URL on every server render.
export const Route = createFileRoute('/dashboard')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search.tab === 'string' && search.tab ? { tab: search.tab as Tab } : {}),
    ...(typeof search.society === 'string' && search.society ? { society: search.society } : 'society' in search ? { society: null } : {}),
    ...(typeof search.permission === 'string' && search.permission ? { permission: search.permission } : {}),
  }),
  component: StudentDashboard,
})

// Logo files shipped with the app, for societies whose logo we already bundle
const BUNDLED_LOGOS: Record<string, string> = { CCS: '/CCS_Bulb1.png' }

function SocietyIcon({ soc, size }: { soc: SocietyInfo; size: number }) {
  // Real logo first (bundled file, then the logo stored with the society). If an image cannot be loaded
  // the next source is tried, and the original vector / initials placeholder is the last resort.
  const sources = [BUNDLED_LOGOS[soc.abbreviation], soc.logoUrl].filter((s): s is string => !!s)
  const [failed, setFailed] = useState(0)
  const src = sources[failed]
  if (src) {
    return (
      <img
        className="sd-society-logo"
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed((n) => n + 1)}
      />
    )
  }
  if (soc.abbreviation === 'GDG') return <GDGIcon size={size} />
  if (soc.abbreviation === 'CCS') return <CCSIcon size={size} />
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: 4,
        background: soc.iconColor,
        color: '#fff',
        fontSize: size * 0.5,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {soc.abbreviation.slice(0, 2).toUpperCase()}
    </span>
  )
}

function StudentDashboard() {
  const router = useRouter()
  const navigate = useNavigate({ from: Route.fullPath })
  const routeSearch = Route.useSearch()
  const activeTab: Tab = routeSearch.tab ?? 'overview'
  const selectedSociety = routeSearch.society ?? null
  const openPermission = routeSearch.permission
  const [user, setUser] = useState<AuthUser | null>(null)
  const [societies, setSocieties] = useState<Array<SocietyInfo>>([])
  const [societyData, setSocietyData] = useState<SocietyDetail | null>(null)
  const [miniEvents, setMiniEvents] = useState<Array<{ ev: GSEventInfo; abbr: string }>>([])
  const [unread, setUnread] = useState(0)
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey((k) => k + 1)

  const isFaculty = user?.role === 'faculty'
  const seesAllSocieties = user?.apiRole === 'ADOSA' || user?.apiRole === 'DOSA'

  useEffect(() => {
    const auth = getStoredAuth()
    if (!auth) {
      navigate({ to: '/signin' })
      return
    }
    setUser(auth)
  }, [])

  // Societies this user belongs to / oversees (ADOSA and DOSA: every society)
  useEffect(() => {
    if (!user) return
    fetchSocieties()
      .then(setSocieties)
      .catch((e) => toast.error(errMsg(e, 'Could not load societies')))
  }, [user, reloadKey])

  // Unread notification count for the bell (polled so new approvals show up without a refresh)
  useEffect(() => {
    if (!user) return
    const load = () =>
      notificationApi
        .list()
        .then((r) => setUnread(r.unreadCount))
        .catch(() => {})
    load()
    const id = window.setInterval(load, 30_000)
    window.addEventListener('focus', load)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', load)
    }
  }, [user])

  // Students / GSs always have a society selected (first one by default); faculty default to "all"
  useEffect(() => {
    if (user && !isFaculty && !selectedSociety && societies.length > 0) {
      navigate({ search: (p) => ({ ...p, society: societies[0].id }), replace: true })
    }
  }, [user, isFaculty, selectedSociety, societies, navigate])

  // Keep the tab valid for the kind of user
  useEffect(() => {
    if (!user) return
    const valid = (isFaculty ? FACULTY_TABS : user.role === 'gen_sec' ? GS_TABS : MEMBER_TABS).map((t) => t.id)
    if (!valid.includes(activeTab)) {
      navigate({ search: (prev) => ({ ...prev, tab: valid[0] }), replace: true })
    }
  }, [user, isFaculty, activeTab, navigate])

  // Selected society's data (faculty only need the team for the Team Info tab)
  useEffect(() => {
    if (!user || !selectedSociety) {
      setSocietyData(null)
      return
    }
    if (isFaculty && activeTab !== 'team-info') return
    let cancelled = false
    ;(isFaculty ? fetchSocietyTeam : fetchSocietyDetail)(selectedSociety)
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
  }, [user, isFaculty, selectedSociety, activeTab, reloadKey])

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

  const visibleSocieties = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? societies.filter((s) => `${s.name} ${s.abbreviation}`.toLowerCase().includes(q)) : societies
  }, [societies, search])

  if (!user) return null

  const handleLogout = () => {
    clearStoredAuth()
    navigate({ to: '/signin' })
  }

  // Being a General Secretary is per society: a GS of one society is a plain member of another
  const isGS =
    !isFaculty &&
    (societyData?.myMembershipRole ? societyData.myMembershipRole === 'GENERAL_SECRETARY' : user.role === 'gen_sec')
  const tabs = isFaculty ? FACULTY_TABS : isGS ? GS_TABS : MEMBER_TABS
  const isFP = user.apiRole === 'FACULTY_PRESIDENT'
  const setOpenPermission = (id: string | null) =>
    navigate({ search: (p) => ({ tab: p.tab, society: p.society, ...(id ? { permission: id } : {}) }) })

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

  const teamTab = (canAdd: boolean, label: string) =>
    !selectedSociety ? (
      <div className="sd-empty-state">
        <p className="sd-empty-text">Select a society to see its team</p>
      </div>
    ) : !societyData ? (
      <div className="sd-empty-state">
        <p className="sd-empty-text">Loading…</p>
      </div>
    ) : (
      <SocietyInfoTab data={societyData} onAdd={canAdd ? () => setAdding(true) : undefined} addLabel={label} />
    )

  const selected = societies.find((s) => s.id === selectedSociety)

  return (
    <div className="sd-root">
      {/* ─── Navbar ─── */}
      <nav className="sd-navbar">
        <div className="sd-navbar-left">
          <div className="sd-ti-logo">
            <span>ti</span>
          </div>
        </div>

        <nav className="sd-navbar-center" aria-label="Dashboard sections">
          <div className="sd-nav-arrows" aria-label="Browser history">
            <button type="button" className="sd-nav-arrow-btn" onClick={() => router.history.back()} aria-label="Go back">
              <ChevronLeftIcon />
            </button>
            <button type="button" className="sd-nav-arrow-btn" onClick={() => router.history.forward()} aria-label="Go forward">
              <ChevronRightIcon />
            </button>
          </div>
          <div className="sd-tab-bar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`sd-tab ${activeTab === tab.id ? 'active' : ''}`}
                aria-current={activeTab === tab.id ? 'page' : undefined}
                onClick={() => navigate({ search: (prev) => ({ tab: tab.id, society: prev.society }) })}
              >
                {activeTab === tab.id && <span className="sd-tab-dot">●</span>}
                {tab.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="sd-navbar-right">
          <DashboardThemeToggle />
          <button
            type="button"
            className="sd-icon-btn sd-bell-btn"
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            title="Notifications"
            onClick={() => navigate({ to: '/notifications' })}
          >
            <BellIcon />
            {unread > 0 && (
              <span className="sd-bell-badge" aria-hidden="true">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </button>
          <button type="button" className="sd-icon-btn" onClick={handleLogout} title="Logout" aria-label="Log out">
            <LogoutIcon />
          </button>
          <button
            type="button"
            className="sd-user-section"
            style={{ background: 'none', border: 0, cursor: 'pointer', textAlign: 'left', font: 'inherit', color: 'inherit' }}
            onClick={() => navigate({ to: '/profile' })}
            title="Edit profile"
          >
            <img src={assetSrc(user.avatar)} alt={`${user.shortName}'s avatar`} className="sd-user-avatar" />
            <div className="sd-user-info">
              <span className="sd-user-name">Hi, {user.shortName}</span>
              <span className="sd-user-email">{user.email}</span>
            </div>
          </button>
        </div>
      </nav>

      {/* ─── Content ─── */}
      <div className="sd-content">
        <aside className="sd-sidebar-area">
          <div className="sd-sidebar">
            <h3 className="sd-sidebar-title">{seesAllSocieties ? `All Societies (${societies.length})` : 'My Societies'}</h3>
            {seesAllSocieties && (
              <input
                className="sd-form-input"
                style={{ marginBottom: 12 }}
                type="search"
                placeholder="Search societies"
                aria-label="Search societies"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            )}
            {isFaculty && selectedSociety && (
              <button
                type="button"
                className="sd-outline-btn"
                style={{ marginBottom: 12, width: '100%' }}
                onClick={() => navigate({ search: (p) => ({ tab: p.tab === 'team-info' ? 'pending' : p.tab, society: null }) })}
              >
                Show all societies
              </button>
            )}
            <div className="sd-society-list">
              {visibleSocieties.map((soc) => (
                <button
                  type="button"
                  key={soc.id}
                  className={`sd-society-item ${selectedSociety === soc.id ? 'selected' : ''}`}
                  aria-pressed={selectedSociety === soc.id}
                  onClick={() => navigate({ search: { tab: isFaculty ? activeTab : 'overview', society: soc.id } })}
                >
                  <span className="sd-society-icon">
                    <SocietyIcon soc={soc} size={18} />
                  </span>
                  <span className="sd-society-name">{soc.name}</span>
                </button>
              ))}
            </div>
            {!isFaculty && (
              <button type="button" className="sd-join-btn">
                <span className="sd-join-icon">
                  <PlusCircleIcon />
                </span>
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
                  const soc = societies.find((s) => s.abbreviation === abbr)
                  return (
                    <div className="sd-mini-perm" key={ev.id}>
                      <div className="sd-mini-perm-header">
                        <span className="sd-mini-perm-icon">{soc && <SocietyIcon soc={soc} size={16} />}</span>
                        <span className="sd-mini-perm-name">{ev.name}</span>
                        <span className="sd-mini-perm-count">
                          {done}/{ev.timeline.length}
                        </span>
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
            activeTab === 'team-info' ? (
              teamTab(isFP, 'Add General Secretary')
            ) : (
              <>
                {selected && !openPermission && (
                  <p className="sd-empty-text" style={{ margin: '16px 24px 0', textAlign: 'left' }}>
                    Showing permissions of <strong>{selected.name}</strong> only
                  </p>
                )}
                <FacultyDashboard
                  tab={activeTab}
                  societyId={selectedSociety}
                  role={user.apiRole!}
                  openPermissionId={openPermission ?? null}
                  onOpenPermission={setOpenPermission}
                />
              </>
            )
          ) : openPermission ? (
            <PermissionDetailView id={openPermission} onBack={() => setOpenPermission(null)} />
          ) : !selectedSociety || !societyData ? (
            <div className="sd-empty-state">
              <p className="sd-empty-text">
                {societies.length === 0 ? 'You are not part of any society yet' : selectedSociety ? 'Loading…' : 'Select Society to view'}
              </p>
            </div>
          ) : isGS ? (
            // ─── GS Views ───
            activeTab === 'overview' ? (
              <GSOverviewTab data={societyData} onOpenPermission={setOpenPermission} />
            ) : activeTab === 'team-info' ? (
              teamTab(true, 'Add Member')
            ) : activeTab === 'events' ? (
              <GSEventsTab data={societyData} onChanged={reload} />
            ) : (
              <PermissionsTab data={societyData} canCreate onChanged={reload} />
            )
          ) : // ─── Member Views ───
          activeTab === 'overview' ? (
            <MemberOverviewTab data={societyData} onLeave={handleLeave} />
          ) : activeTab === 'upcoming-events' ? (
            <MemberEventsTab data={societyData} />
          ) : (
            <PermissionsTab data={societyData} onChanged={reload} />
          )}
        </main>
      </div>

      {selectedSociety && (isGS || isFP) && (
        <AddPersonDialog
          mode={isGS ? 'member' : 'general-secretary'}
          societyId={selectedSociety}
          open={adding}
          onOpenChange={setAdding}
          onAdded={reload}
        />
      )}
    </div>
  )
}

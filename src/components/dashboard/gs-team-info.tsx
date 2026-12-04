import type { LeaderMember, SocietyDetail } from '../../data/types'
import { UsersIcon, PlusCircleIcon } from '../icons'

// Same designation structure as GDG. Where a society has nobody in a slot yet, the slot is shown
// with a clearly marked placeholder name (User 1, User 2, …) instead of invented people.
const SLOTS = { faculty: 1, gs: 1, heads: 4, executive: 2, core: 4, members: 4 }

export function TeamInfoTab({
  data,
  onAdd,
  addLabel = 'Add Member',
  onSelectPerson,
}: {
  data: SocietyDetail
  onAdd?: () => void
  addLabel?: string
  /** When given, names that belong to a real account become clickable (Society Info profile pop-up). */
  onSelectPerson?: (userId: string) => void
}) {
  let n = 0
  const fill = (people: Array<LeaderMember>, role: string, slots: number) =>
    people.length > 0
      ? people.map((p) => ({ ...p, placeholder: false }))
      : Array.from({ length: slots }, () => ({ role, name: `User ${++n}`, placeholder: true, userId: undefined as string | undefined }))

  const isFaculty = (l: LeaderMember) => l.role.startsWith('Faculty') || l.role.toLowerCase().includes('advisor')
  const faculty = data.leadership.filter((l) => isFaculty(l) && l.role !== 'Faculty Vice President')
  const fvp = data.leadership.filter((l) => l.role === 'Faculty Vice President')
  const generalSecs = data.leadership.filter((l) => l.role === 'General Secretary')
  const heads = data.leadership.filter((l) => !isFaculty(l) && l.role !== 'General Secretary')

  const sections: Array<{ title: string; rows: Array<{ cls: string; people: ReturnType<typeof fill> }> }> = [
    {
      title: 'Executive Board',
      rows: [
        { cls: 'sd-leader-row-2', people: [...fill(faculty, 'Faculty President', SLOTS.faculty), ...fill(fvp, 'Faculty Vice President', 1)] },
        { cls: 'sd-leader-row-3', people: fill(generalSecs, 'General Secretary', SLOTS.gs) },
        { cls: 'sd-leader-row-4', people: fill(heads, 'Head', SLOTS.heads) },
      ],
    },
    { title: 'Executive Committee', rows: [{ cls: 'sd-leader-row-4', people: fill(data.executiveCommittee ?? [], 'Executive', SLOTS.executive) }] },
    { title: 'Core', rows: [{ cls: 'sd-leader-row-4', people: fill(data.coreMembers, 'Core', SLOTS.core) }] },
    { title: 'Members', rows: [{ cls: 'sd-leader-row-4', people: fill(data.regularMembers, 'Member', SLOTS.members) }] },
  ]
  const pending = (data.members ?? []).filter((m) => m.pendingActivation)

  return (
    <div className="sd-tab-content">
      <div className="sd-tab-header">
        <h2 className="sd-page-title">Society Overview</h2>
        {onAdd && (
          <button type="button" className="sd-action-btn" onClick={onAdd}>
            <PlusCircleIcon />
            <span>{addLabel}</span>
          </button>
        )}
      </div>

      <div className="sd-card">
        <p className="sd-member-count">
          <strong>Total Member Count</strong>
          <span className="sd-count-badge">{data.memberCount}</span>
        </p>

        {sections.map((s) => (
          <div className="sd-team-section" key={s.title}>
            <div className="sd-team-section-header">
              <UsersIcon />
              <h3 className="sd-section-title">{s.title}</h3>
            </div>
            {s.rows.map((row, i) => (
              <div key={i} className={`sd-leader-row ${row.cls}`}>
                {row.people.map((p, j) => (
                  <div
                    key={j}
                    className="sd-leader-card"
                    style={p.placeholder ? { opacity: 0.55 } : undefined}
                    title={p.placeholder ? 'Placeholder – nobody has been added to this position yet' : undefined}
                  >
                    <div className="sd-leader-avatar" />
                    <div className="sd-leader-info">
                      <span className="sd-leader-role">{p.role}</span>
                      <span className="sd-leader-name">
                        {onSelectPerson && p.userId && !p.placeholder ? (
                          <button type="button" className="sd-si-name-btn" onClick={() => onSelectPerson(p.userId!)} aria-label={`View profile of ${p.name}`}>
                            {p.name}
                          </button>
                        ) : (
                          <>{p.name}{p.placeholder ? ' (placeholder)' : ''}</>
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}

        {pending.length > 0 && (
          <div className="sd-team-section">
            <div className="sd-team-section-header">
              <UsersIcon />
              <h3 className="sd-section-title">Waiting for account activation</h3>
            </div>
            <p className="sd-team-none" style={{ textAlign: 'left' }}>
              {pending.map((m) => m.name).join(', ')}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

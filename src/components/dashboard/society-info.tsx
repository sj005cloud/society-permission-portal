import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { errMsg, societyApi } from '../../data/api'
import type { PersonProfile, SocietyBudget } from '../../data/api'
import type { SocietyDetail } from '../../data/types'
import { TeamInfoTab } from './gs-team-info'

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

/** Society Info = the existing Team Info (unchanged) plus a Budget Info sub-section. */
export function SocietyInfoTab({
  data,
  onAdd,
  addLabel,
}: {
  data: SocietyDetail
  onAdd?: () => void
  addLabel?: string
}) {
  const [section, setSection] = useState<'team' | 'budget'>('team')
  const [profile, setProfile] = useState<PersonProfile | 'loading' | null>(null)
  const societyId = data.societyId

  const openProfile = async (userId: string) => {
    if (!societyId) return
    setProfile('loading')
    try {
      setProfile(await societyApi.person(societyId, userId))
    } catch (e) {
      setProfile(null)
      toast.error(errMsg(e, 'Could not load this profile'))
    }
  }

  return (
    <div>
      <div className="sd-si-subnav" role="tablist" aria-label="Society info sections">
        {(
          [
            ['team', 'Team Info'],
            ['budget', 'Budget Info'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={section === id}
            className={`sd-si-subtab ${section === id ? 'active' : ''}`}
            onClick={() => setSection(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'team' ? (
        <TeamInfoTab data={data} onAdd={onAdd} addLabel={addLabel} onSelectPerson={societyId ? openProfile : undefined} />
      ) : (
        <BudgetInfo societyId={societyId} />
      )}

      <Dialog open={profile !== null} onOpenChange={(o) => !o && setProfile(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{profile && profile !== 'loading' ? profile.name : 'Profile'}</DialogTitle>
            <DialogDescription>Student profile</DialogDescription>
          </DialogHeader>
          {profile === 'loading' ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : profile ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
              <dt className="text-muted-foreground">Full name</dt>
              <dd className="font-medium break-words">{profile.name}</dd>
              <dt className="text-muted-foreground">Roll number</dt>
              <dd className="font-medium break-words">{profile.rollNumber || '—'}</dd>
              <dt className="text-muted-foreground">Hostel</dt>
              <dd className="font-medium break-words">{profile.hostel || '—'}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-medium break-all">
                <a href={`mailto:${profile.email}`} className="underline underline-offset-2">
                  {profile.email}
                </a>
              </dd>
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function BudgetInfo({ societyId }: { societyId?: string }) {
  const [b, setB] = useState<SocietyBudget | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!societyId) return
    let cancelled = false
    setB(null)
    setFailed(false)
    societyApi
      .budget(societyId)
      .then((r) => !cancelled && setB(r))
      .catch((e) => {
        if (!cancelled) {
          setFailed(true)
          toast.error(errMsg(e, 'Could not load the budget'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [societyId])

  if (failed) return <p className="sd-empty-text">Budget could not be loaded</p>
  if (!b) return <p className="sd-empty-text">Loading…</p>

  return (
    <div className="sd-tab-content">
      <div className="sd-tab-header">
        <h2 className="sd-page-title">Budget Info</h2>
      </div>
      {b.warnings.map((w) => (
        <p key={w.code} role="alert" className={`sd-si-warning ${w.code === 'OVER_BUDGET' ? '' : 'info'}`}>
          {w.message}
        </p>
      ))}
      <div className="sd-si-budget-grid">
        <div className="sd-si-budget-card">
          <p className="sd-si-budget-label">Sanctioned Budget</p>
          <p className="sd-si-budget-value">{inr(b.sanctioned)}</p>
        </div>
        <div className="sd-si-budget-card">
          <p className="sd-si-budget-label">Utilised Budget</p>
          <p className="sd-si-budget-value">{inr(b.utilised)}</p>
          <p className="sd-si-budget-note">Counted only after final DOSA approval</p>
        </div>
        <div className="sd-si-budget-card">
          <p className="sd-si-budget-label">Remaining Budget</p>
          <p className="sd-si-budget-value">{inr(b.remaining)}</p>
          {b.overBudgetBy > 0 && <p className="sd-si-budget-note">Over budget by {inr(b.overBudgetBy)}</p>}
        </div>
      </div>
    </div>
  )
}

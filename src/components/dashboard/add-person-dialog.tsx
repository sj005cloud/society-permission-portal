import { useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { errMsg, societyApi } from '../../data/api'
import type { ProvisionResult } from '../../data/api'

// Designations a General Secretary can give (same structure as GDG). Values are the backend roles.
const DESIGNATIONS = [
  { value: 'MEMBER', label: 'Member' },
  { value: 'CORE', label: 'Core' },
  { value: 'EXECUTIVE', label: 'Executive Committee' },
  { value: 'HEAD', label: 'Executive Board (Head)' },
]

/**
 * "Add Member" (General Secretary) or "Add General Secretary" (Faculty President).
 * The backend only accepts @thapar.edu emails and only for the caller's own society.
 * New people get a single-use activation link to share; the website does not send email.
 */
export function AddPersonDialog({
  mode,
  societyId,
  open,
  onOpenChange,
  onAdded,
}: {
  mode: 'member' | 'general-secretary'
  societyId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdded: () => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('MEMBER')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ProvisionResult | null>(null)

  const reset = () => {
    setName('')
    setEmail('')
    setRole('MEMBER')
    setTitle('')
    setResult(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail.endsWith('@thapar.edu')) return toast.error('Use an official @thapar.edu email')
    setBusy(true)
    try {
      const out =
        mode === 'member'
          ? await societyApi.addMember(societyId, { name: name.trim(), email: cleanEmail, role, title: title.trim() || undefined })
          : await societyApi.addGeneralSecretary(societyId, { name: name.trim(), email: cleanEmail })
      toast.success(out.message)
      setResult(out)
      onAdded()
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const heading = mode === 'member' ? 'Add Member' : 'Add General Secretary'

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset()
        onOpenChange(o)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>
            Only official @thapar.edu emails. New people get an activation link to set their password.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {result.activationUrl ? (
              <>
                <p className="sd-form-label">Share this activation link with {name || 'them'}:</p>
                <input className="sd-form-input" readOnly value={result.activationUrl} onFocus={(e) => e.currentTarget.select()} />
                <p style={{ fontSize: 12, color: 'var(--sd-c-777777)' }}>
                  Single use; expires {result.expiresAt ? new Date(result.expiresAt).toLocaleDateString() : 'in 7 days'}.
                </p>
                <button
                  type="button"
                  className="sd-submit-btn"
                  onClick={() => navigator.clipboard.writeText(result.activationUrl!).then(() => toast.success('Link copied'))}
                >
                  Copy link
                </button>
              </>
            ) : (
              <p>{result.message}. They can sign in with their existing account.</p>
            )}
            <button type="button" className="sd-outline-btn" onClick={reset}>Add another</button>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label className="sd-form-label" htmlFor="ap-name">Full name</label>
            <input id="ap-name" className="sd-form-input" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
            <label className="sd-form-label" htmlFor="ap-email">Official email</label>
            <input
              id="ap-email"
              className="sd-form-input"
              type="email"
              required
              placeholder="name@thapar.edu"
              pattern=".+@thapar\.edu"
              title="Must be an @thapar.edu email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {mode === 'member' && (
              <>
                <label className="sd-form-label" htmlFor="ap-role">Designation</label>
                <select id="ap-role" className="sd-form-input" value={role} onChange={(e) => setRole(e.target.value)}>
                  {DESIGNATIONS.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
                <label className="sd-form-label" htmlFor="ap-title">Title (optional, e.g. "App Dev Head")</label>
                <input id="ap-title" className="sd-form-input" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
              </>
            )}
            <button type="submit" className="sd-submit-btn" disabled={busy}>
              {busy ? 'Adding…' : heading}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

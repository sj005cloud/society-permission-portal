import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { activationApi, errMsg } from '../data/api'
import { setStoredAuth, setToken, toAuthUser } from '../data/auth'
import { LockIcon, ArrowRightIcon } from '../components/icons'
import '../styles/login.css'

// Account activation for people added by a General Secretary / Faculty President.
// The link carries a single-use token; the person sets their password here.
export const Route = createFileRoute('/activate')({
  validateSearch: (s: Record<string, unknown>): { token?: string } =>
    typeof s.token === 'string' && s.token ? { token: s.token } : {},
  component: ActivatePage,
})

function ActivatePage() {
  const navigate = useNavigate()
  const { token } = Route.useSearch()
  const [invite, setInvite] = useState<{ name: string; email: string; society?: string } | null>(null)
  const [error, setError] = useState<string | null>(token ? null : 'This activation link is incomplete.')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!token) return
    activationApi
      .check(token)
      .then(setInvite)
      .catch((e) => setError(errMsg(e, 'This activation link is invalid or has expired.')))
  }, [token])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!token || busy) return
    if (password.length < 8) return toast.error('Password must be at least 8 characters')
    if (password !== confirm) return toast.error('Passwords do not match')
    setBusy(true)
    try {
      const res = await activationApi.activate(token, password)
      setToken(res.token)
      setStoredAuth(toAuthUser(res.user))
      toast.success('Account activated')
      navigate({ to: '/dashboard', search: { tab: 'overview', society: null } })
    } catch (err) {
      toast.error(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lp-root">
      <div className="lp-form-panel" style={{ flex: 1 }}>
        <div className="lp-card">
          <div className="lp-logo-wrapper">
            <img src="/tietlogo.png" alt="Thapar Institute of Engineering & Technology" className="lp-tiet-badge" width={96} height={96} />
          </div>
          <h2 className="lp-card-title">Activate your account</h2>
          {error ? (
            <p className="lp-card-subtitle" role="alert">
              {error} Ask your General Secretary or Faculty President for a new link.
            </p>
          ) : !invite ? (
            <p className="lp-card-subtitle">Checking your link…</p>
          ) : (
            <>
              <p className="lp-card-subtitle">
                {invite.name} ({invite.email}){invite.society ? ` · ${invite.society}` : ''}. Choose a password to finish.
              </p>
              <form onSubmit={submit} className="lp-form">
                <div className="lp-input-group">
                  <span className="lp-input-icon"><LockIcon /></span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="New password (8+ characters)"
                    aria-label="New password"
                    minLength={8}
                    required
                    className="lp-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="lp-input-group">
                  <span className="lp-input-icon"><LockIcon /></span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm password"
                    aria-label="Confirm password"
                    required
                    className="lp-input"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
                <button type="submit" className="lp-submit" disabled={busy}>
                  {busy ? <span className="lp-spinner" /> : <>Activate <ArrowRightIcon /></>}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
